output "site_url" {
  description = "Public site URL."
  value       = "https://${var.domain_name}"
}

output "s3_bucket" {
  description = "S3 bucket that receives the built site artifact."
  value       = aws_s3_bucket.site.bucket
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID for cache invalidations."
  value       = aws_cloudfront_distribution.site.id
}

output "cloudfront_distribution_domain_name" {
  description = "CloudFront distribution hostname."
  value       = aws_cloudfront_distribution.site.domain_name
}

output "aws_region" {
  description = "AWS region for the S3 bucket and Terraform state backend."
  value       = var.aws_region
}
