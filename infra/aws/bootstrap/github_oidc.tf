data "tls_certificate" "github" {
  count = local.create_github_oidc_provider ? 1 : 0
  url   = "https://token.actions.githubusercontent.com"
}

resource "aws_iam_openid_connect_provider" "github" {
  count = local.create_github_oidc_provider ? 1 : 0

  url             = "https://token.actions.githubusercontent.com"
  client_id_list  = ["sts.amazonaws.com"]
  thumbprint_list = [for cert in data.tls_certificate.github[0].certificates : cert.sha1_fingerprint]
}

data "aws_iam_policy_document" "github_assume_role" {
  for_each = local.role_subjects

  statement {
    sid     = "GitHubActionsOIDC"
    effect  = "Allow"
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [local.oidc_provider_arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringLike"
      variable = "token.actions.githubusercontent.com:sub"
      values   = each.value
    }
  }
}

resource "aws_iam_role" "infra_plan" {
  name                 = "aixify-github-infra-plan"
  description          = "Read-only Terraform plan role for GitHub Actions"
  assume_role_policy   = data.aws_iam_policy_document.github_assume_role["infra_plan"].json
  max_session_duration = 3600
}

resource "aws_iam_role" "infra_apply" {
  name                 = "aixify-github-infra-apply"
  description          = "Terraform apply role for GitHub Actions"
  assume_role_policy   = data.aws_iam_policy_document.github_assume_role["infra_apply"].json
  max_session_duration = 3600
}

resource "aws_iam_role" "site_deploy" {
  name                 = "aixify-github-site-deploy"
  description          = "Static site deployment role for GitHub Actions"
  assume_role_policy   = data.aws_iam_policy_document.github_assume_role["site_deploy"].json
  max_session_duration = 3600
}

resource "aws_iam_role_policy" "infra_plan" {
  name   = "aixify-infra-plan"
  role   = aws_iam_role.infra_plan.id
  policy = data.aws_iam_policy_document.infra_plan.json
}

resource "aws_iam_role_policy" "infra_apply" {
  name   = "aixify-infra-apply"
  role   = aws_iam_role.infra_apply.id
  policy = data.aws_iam_policy_document.infra_apply.json
}

resource "aws_iam_role_policy" "site_deploy" {
  name   = "aixify-site-deploy"
  role   = aws_iam_role.site_deploy.id
  policy = data.aws_iam_policy_document.site_deploy.json
}
