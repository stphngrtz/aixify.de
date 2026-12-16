output "aws_region" {
  description = "AWS region for the site stack and CLI commands."
  value       = var.aws_region
}

output "terraform_state_bucket" {
  description = "S3 bucket for the remote Terraform state of the site stack."
  value       = aws_s3_bucket.terraform_state.bucket
}

output "site_bucket_name" {
  description = "Name of the S3 bucket the site stack will create."
  value       = local.site_bucket_name
}

output "github_oidc_provider_arn" {
  description = "ARN of the GitHub Actions OIDC provider."
  value       = local.oidc_provider_arn
}

output "infra_plan_role_arn" {
  description = "Role ARN for Terraform plan jobs."
  value       = aws_iam_role.infra_plan.arn
}

output "infra_apply_role_arn" {
  description = "Role ARN for Terraform apply jobs."
  value       = aws_iam_role.infra_apply.arn
}

output "site_deploy_role_arn" {
  description = "Role ARN for site deployment jobs."
  value       = aws_iam_role.site_deploy.arn
}
