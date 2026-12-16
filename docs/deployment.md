# Deployment (AWS)

The site is served through Route 53 and CloudFront from a private S3 bucket:

```text
Browser -> Route 53 (aixify.de, www.aixify.de)
        -> CloudFront (ACM certificate, OAC, security headers)
        -> private S3 bucket (dist/)
```

Terraform manages the AWS resources. GitHub Actions authenticates through OIDC; no long-lived AWS access keys are stored in GitHub. Initial account setup is documented separately in [`infra/aws/bootstrap/README.md`](../infra/aws/bootstrap/README.md).

## Components

| Path | Purpose |
| --- | --- |
| `infra/aws/` | Site stack: private S3 bucket, CloudFront distribution and OAC, ACM certificate in `us-east-1`, Route 53 alias records, `www` redirect, security headers. |
| `infra/aws/bootstrap/` | One-time bootstrap: Terraform state bucket, GitHub OIDC provider, IAM roles. Normally not touched during regular development. |
| `.github/workflows/ci.yml` | Runs `npm run verify` on pull requests. |
| `.github/workflows/infra-aws.yml` | Runs Terraform format/validate/plan on infrastructure changes; applies a saved plan on `main` after `production` approval. |
| `.github/workflows/deploy-aws.yml` | Builds the site once, deploys the artifact to S3, invalidates CloudFront, and smoke-tests the domain on `main`. |

## How a deployment works

1. A pull request runs `CI`. Infrastructure changes also run Terraform format, validate, and plan.
2. A push to `main` starts the deployment flow:
   - `Infrastructure AWS` runs when files under `infra/aws/` change. It creates a plan, waits for approval of the `production` environment, applies the saved plan, and prints the Terraform outputs.
   - `Deploy AWS` runs `npm run verify`, builds `dist/` once, uploads it as an artifact, and waits for approval of the `production` environment.
3. The deploy job downloads the same artifact (no rebuild) and assumes the site deploy role through OIDC.
4. Hashed files under `assets/` are synced with long-lived immutable caching. Remaining files are synced with revalidation required, and stale objects are deleted.
5. CloudFront is invalidated and the workflow waits for completion.
6. A smoke test checks that `https://aixify.de` returns the expected page.

The `www.aixify.de` host redirects with `301` to `https://aixify.de`. `http://` redirects to HTTPS.

## Configuration

Deployment configuration lives in GitHub variables, not in code or Secrets.

Repository variables:

| Variable | Value |
| --- | --- |
| `AWS_REGION` | `eu-central-1` |
| `TF_STATE_BUCKET` | Terraform state bucket created by the bootstrap |
| `AWS_INFRA_PLAN_ROLE_ARN` | Plan role ARN from the bootstrap |

Environment `production` variables:

| Variable | Value |
| --- | --- |
| `AWS_INFRA_APPLY_ROLE_ARN` | Apply role ARN from the bootstrap |
| `AWS_DEPLOY_ROLE_ARN` | Site deploy role ARN from the bootstrap |
| `S3_BUCKET` | Site bucket created by the bootstrap/site stack |
| `SITE_URL` | `https://aixify.de` |
| `CLOUDFRONT_DISTRIBUTION_ID` | Site stack output `cloudfront_distribution_id` |

The `production` environment is restricted to the `main` branch and requires review before apply or deploy jobs run. After the first infrastructure apply, copy `cloudfront_distribution_id` from the apply log into the environment variable.

OIDC role trust is limited to `stphngrtz/aixify.de`; apply and deploy roles additionally require the `production` environment. No AWS credentials are stored in GitHub Secrets.

## Local checks

```bash
npm ci
npm run verify

cd infra/aws
terraform fmt -check -recursive
terraform init -backend=false
terraform validate
```

For a local plan against the remote state, initialize the backend with `-backend-config="bucket=$TF_STATE_BUCKET" -backend-config="region=eu-central-1"` and use an authorized AWS session (`aws login --region eu-central-1`).

## Rollback

- **Site:** re-run a previous successful `Deploy AWS` workflow run, or revert the bad commit on `main` and let the pipeline deploy again.
- **Infrastructure:** revert the Terraform change on `main`, review the plan, and apply through `Infrastructure AWS`.
- Do not repair Terraform state manually; use `terraform state` commands only with explicit approval.

## Troubleshooting

- **`AssumeRoleWithWebIdentity` denied:** check the GitHub repository name, the `production` environment on apply/deploy jobs, the role variables, and that the job runs on `main` (or a same-repository pull request for the plan role).
- **`CLOUDFRONT_DISTRIBUTION_ID` is empty:** copy it from the first infrastructure apply output into the `production` environment variables.
- **Certificate validation stalls:** confirm the hosted zone is in the same AWS account and the ACM validation CNAME records exist in Route 53.
- **CloudFront returns 403:** confirm the bucket policy allows `cloudfront.amazonaws.com` for this distribution ARN and that the distribution has finished deploying.
