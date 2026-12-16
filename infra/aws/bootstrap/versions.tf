terraform {
  required_version = "~> 1.17"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
    tls = {
      source  = "hashicorp/tls"
      version = "~> 4.4"
    }
  }

  # Bootstrap intentionally uses local state: it creates the remote state bucket,
  # the GitHub OIDC provider, and the IAM roles used by the CI workflows.
}
