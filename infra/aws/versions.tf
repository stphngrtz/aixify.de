terraform {
  required_version = "~> 1.17"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
  }

  # Bucket and region are supplied at init time:
  # terraform init -backend-config="bucket=..." -backend-config="region=eu-central-1"
  backend "s3" {
    key          = "aws/site/terraform.tfstate"
    encrypt      = true
    use_lockfile = true
  }
}
