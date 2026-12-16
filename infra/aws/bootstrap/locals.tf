data "aws_caller_identity" "current" {}

locals {
  account_id        = data.aws_caller_identity.current.account_id
  state_bucket_name = "aixify-terraform-state-${local.account_id}"
  site_bucket_name  = "aixify-de-site-${local.account_id}"

  tags = {
    Project   = "aixify.de"
    ManagedBy = "terraform"
  }

  create_github_oidc_provider = var.github_oidc_provider_arn == ""
  oidc_provider_arn           = local.create_github_oidc_provider ? aws_iam_openid_connect_provider.github[0].arn : var.github_oidc_provider_arn

  repo_parts = split("/", var.github_repository)
  repo_owner = local.repo_parts[0]
  repo_name  = local.repo_parts[1]

  # Match classic subjects and GitHub's immutable-ID subject format.
  repo_subject_prefixes = [
    "repo:${local.repo_owner}/${local.repo_name}",
    "repo:${local.repo_owner}@*/${local.repo_name}@*",
  ]

  role_subjects = {
    infra_plan = flatten([
      for prefix in local.repo_subject_prefixes : [
        "${prefix}:pull_request",
        "${prefix}:ref:refs/heads/main",
      ]
    ])
    infra_apply = [for prefix in local.repo_subject_prefixes : "${prefix}:environment:production"]
    site_deploy = [for prefix in local.repo_subject_prefixes : "${prefix}:environment:production"]
  }
}
