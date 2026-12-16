data "aws_caller_identity" "current" {}

data "aws_route53_zone" "site" {
  name         = "${var.domain_name}."
  private_zone = false
}

data "aws_cloudfront_cache_policy" "optimized" {
  name = "Managed-CachingOptimized"
}
