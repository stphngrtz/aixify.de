# AGENTS.md

Applies to the whole repository. Direct user instructions and a closer nested `AGENTS.md` take precedence.

## Project & stack
Static website for aixify.de. The build outputs a pure client-side artifact to `dist/`; no server, database, or secrets in the bundle.
Stack: Node.js 26 LTS (`.nvmrc`), npm (`package.json#packageManager`), lockfile committed.
Infrastructure: Terraform (`infra/aws/` as the first root module), version pinned, `.terraform.lock.hcl` committed, remote state with locking.

## Commands
- Setup: `npm ci`
- Dev server: `npm run dev`
- Single test: `npm run test -- <path>`
- Full check: `npm run verify` (lint, typecheck, tests, build)
- Preview production build: `npm run preview`
- Terraform format (`infra/aws/`): `terraform fmt -check -recursive`
- Terraform validate (`infra/aws/`): `terraform init -backend=false && terraform validate`

`npm run verify` is the merge gate. Fix failures; never suppress errors or skip tests.

## Workflow
1. Read the relevant files, `package.json`, `infra/aws/`, and any deployment docs before changing behavior.
2. Make the smallest coherent change; reuse existing components, tokens, and conventions.
3. For UI changes, check desktop and mobile in the preview. For content or URL changes, check links, redirects, `SITE_URL`, and `BASE_PATH`.
4. If behavior changes, add or update tests. If commands, configuration, infrastructure, or deployment change, update the docs.
5. Run the relevant checks (`npm run verify`; for Terraform, fmt and validate), fix all failures, and report what changed, what was checked, and remaining risks.
6. Never commit, push, open a PR, or deploy automatically — do these only when explicitly asked.

## Commits
- Use Conventional Commits: `<type>(<scope>): <summary>`, e.g. `feat(legal): add Impressum page` or `fix(hero): prevent layout shift`.
- Allowed types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `style`, `perf`, `ci`, `build`.
- Write the summary in the imperative, lowercase, without a trailing period; keep it concise. Omit the scope when it adds no clarity.
- Never commit secrets, credentials, or populated `.env*`/`.tfvars` files.

## Done when
`npm run verify` passes, relevant UI was checked in the preview, and the diff contains no secrets, provider coupling, or unrelated changes. For Terraform changes, fmt and validate pass and the CI plan shows only the intended changes.

## Boundaries
- **Always:** use semantic, accessible HTML; give images alt text and dimensions; keep URLs stable or add redirects; configure via environment variables; keep Terraform state remote, encrypted, and locked.
- **Ask first:** new dependencies, route or URL changes, deleting content, changes to build, workflows, IAM, or infrastructure.
- **Never:** commit, push, open a PR, or deploy without an explicit request; hand-edit `dist/`, `node_modules/`, or generated files; commit secrets, tokens, credentials, populated `.env*`/`.tfvars` files, Terraform state, or plan files; disable tests, lint, types, or hooks; deploy from PRs, feature branches, or a local machine — production deploys only via the protected workflow on `main`; apply or destroy infrastructure locally; run `terraform state rm|mv|import` or `force-unlock` without explicit approval; force-push `main`.

## Provider neutrality
- The website and build stay provider-neutral: no cloud SDKs, provider URLs, or provider config in `src/` or `public/`.
- `SITE_URL` and `BASE_PATH` come from build-time env vars, not hardcoded hostnames.
- Provider-specific infrastructure lives only under `infra/` (`infra/aws/` today); AWS delivery logic lives in the provider workflows (`infra-aws.yml`, `deploy-aws.yml`).
- Keep deployment logic in the workflow. Add a `deploy/<provider>/` directory only when an adapter needs real code that cannot live cleanly in the workflow; do not create it preemptively.
- Terraform makes infrastructure reproducible, not portable. AWS resources stay in `infra/aws/`; a second provider gets its own root module and state.
- Do not build a generic multi-cloud framework or shared Terraform modules up front. Share modules only when two real consumers need them.

## CI/CD (GitHub Actions, AWS as reference adapter)
- `.github/workflows/ci.yml` (PRs): lint, typecheck, tests, build — no cloud permissions.
- `.github/workflows/infra-aws.yml`: PRs run fmt, init, validate, and—when credentials are available—plan only (fork PRs get no cloud credentials). Apply runs only on `main` or manually, after `production` environment approval, from a saved plan. Never run applies in parallel.
- `.github/workflows/deploy-aws.yml` (`main` or manual, `production` environment): verify → build `dist/` once and upload as artifact → deploy job downloads that same artifact (no rebuild) → assume role via OIDC → sync private S3 bucket (`--delete`) → invalidate CloudFront → smoke test.
- Terraform owns the AWS resources; the app deploy workflow only ships artifacts and never runs Terraform. Use separate least-privilege OIDC roles for infrastructure and site deployment.
- No long-lived cloud keys. Non-sensitive deployment values (`SITE_URL`, role ARN, region, bucket, distribution ID) come from Terraform outputs and are passed as GitHub Environment vars. `id-token: write` only in jobs that need it; `contents: read` otherwise. Pin actions to commit SHAs; serialize workflows; never cancel an in-progress deploy or apply.
- AWS reference: private S3 + CloudFront with OAC, IAM scoped to the managed resources. Cache hashed assets long-term, HTML short or `no-cache`. Roll back by redeploying a known-good artifact or commit.
