# AWS Bootstrap (one-time runbook)

This runbook provisions the prerequisites for the deployment workflows. It is only needed once per AWS account or when rebuilding the bootstrap; regular deployments are documented in [`docs/deployment.md`](../../../docs/deployment.md).

For `aixify.de` this bootstrap has already been applied. Do not rerun it for routine site changes.

## What it creates

- Private, versioned, encrypted Terraform state bucket with S3-native locking.
- GitHub OIDC provider for `token.actions.githubusercontent.com` (or reuses an existing one).
- Three least-privilege IAM roles:
  - `aixify-github-infra-plan` (read-only plus state lock)
  - `aixify-github-infra-apply` (manages the site stack and Terraform state)
  - `aixify-github-site-deploy` (syncs the site bucket and invalidates CloudFront)

The bootstrap uses local Terraform state in `infra/aws/bootstrap/terraform.tfstate`. The file is gitignored and must not be committed or deleted; keep a secure backup. `terraform output` can be rerun from this directory at any time.

## Prerequisites

- Terraform `1.17.3` (`terraform version`).
- AWS CLI v2 with `aws login` support, tested with `2.44.1` (`aws --version`).
- An AWS identity with admin permissions (root or an admin IAM user/role).
- The public Route 53 hosted zone for `aixify.de` in that AWS account.

## 1. Sign in to AWS locally

```bash
aws login --region eu-central-1
```

A browser window opens. Sign in with the admin identity, select the session, and return to the terminal. The AWS CLI caches short-lived console credentials; rerun the command when the session expires.

Verify the identity, region, and hosted zone:

```bash
aws sts get-caller-identity
aws configure get region
aws route53 list-hosted-zones --query "HostedZones[?Name=='aixify.de.'].Id" --output text
```

Expected:

- JSON containing the expected AWS account ID and an admin ARN.
- Region `eu-central-1`. If it is empty, run `aws configure set region eu-central-1`.
- A hosted zone ID such as `/hostedzone/Z...`. If the output is empty, stop: the hosted zone is not in this account.

## 2. Apply the bootstrap

```bash
cd infra/aws/bootstrap
terraform init
terraform plan -out=bootstrap.tfplan
terraform apply bootstrap.tfplan
terraform output
```

The plan must show resources to add with `0 to change, 0 to destroy`. If any step fails, stop and inspect the error before retrying.

### If the GitHub OIDC provider already exists

If apply fails with `EntityAlreadyExists` for `token.actions.githubusercontent.com`, find the existing provider ARN:

```bash
aws iam list-open-id-connect-providers --output table
```

Create a new plan that reuses it and apply that plan:

```bash
terraform plan -out=bootstrap.tfplan \
  -var="github_oidc_provider_arn=arn:aws:iam::<account-id>:oidc-provider/token.actions.githubusercontent.com"
terraform apply bootstrap.tfplan
```

## 3. Configure GitHub (one-time)

These settings are not managed by Terraform or a repository script. Configure them once in the GitHub repository settings after the bootstrap outputs are known.

Create the Environment `production` with:

- Deployment branches: `main` only.
- Required reviewers: repository maintainers.

Add these repository variables under **Settings → Secrets and variables → Actions → Variables**:

| Variable | Bootstrap output |
| --- | --- |
| `AWS_REGION` | `aws_region` (`eu-central-1`) |
| `TF_STATE_BUCKET` | `terraform_state_bucket` |
| `AWS_INFRA_PLAN_ROLE_ARN` | `infra_plan_role_arn` |

Add these environment variables to `production`:

| Variable | Value |
| --- | --- |
| `AWS_INFRA_APPLY_ROLE_ARN` | bootstrap output `infra_apply_role_arn` |
| `AWS_DEPLOY_ROLE_ARN` | bootstrap output `site_deploy_role_arn` |
| `S3_BUCKET` | bootstrap output `site_bucket_name` |
| `SITE_URL` | `https://aixify.de` |
| `CLOUDFRONT_DISTRIBUTION_ID` | leave empty until the first site-stack apply prints `cloudfront_distribution_id` |

No AWS credentials belong in GitHub Secrets.

## Troubleshooting

- **`NoCredentials` or expired session:** run `aws login --region eu-central-1` again.
- **Bootstrap fails with `AccessDenied`:** the current AWS identity lacks admin permissions; sign in with an admin IAM user/role or root session.
- **Bootstrap fails with `EntityAlreadyExists` for the OIDC provider:** follow "If the GitHub OIDC provider already exists" above.
- **`AssumeRoleWithWebIdentity` denied in workflows:** check the repository name, the `production` environment on apply/deploy jobs, and the role variables.
- **Certificate validation or CloudFront 403 during the first deploy:** see the troubleshooting section in [`docs/deployment.md`](../../../docs/deployment.md).
