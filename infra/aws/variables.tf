variable "aws_region" {
  description = "AWS region for the site bucket and the Terraform state backend."
  type        = string
  default     = "eu-central-1"
}

variable "domain_name" {
  description = "Apex domain served by CloudFront."
  type        = string
  default     = "aixify.de"
}
