locals {
  apex_domain      = var.domain_name
  www_domain       = "www.${var.domain_name}"
  site_bucket_name = "aixify-de-site-${data.aws_caller_identity.current.account_id}"

  tags = {
    Project   = "aixify.de"
    ManagedBy = "terraform"
  }
}
