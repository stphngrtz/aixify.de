variable "aws_region" {
  description = "AWS region for the Terraform state bucket."
  type        = string
  default     = "eu-central-1"
}

variable "github_repository" {
  description = "GitHub repository allowed to assume the deployment roles, in owner/name form."
  type        = string
  default     = "stphngrtz/aixify.de"
}

variable "github_oidc_provider_arn" {
  description = "ARN of an existing GitHub OIDC provider. Leave empty to create one."
  type        = string
  default     = ""
}
