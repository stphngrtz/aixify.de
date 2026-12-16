locals {
  certificate_domains = [local.apex_domain, local.www_domain]
}

resource "aws_acm_certificate" "site" {
  provider = aws.us_east_1

  domain_name               = local.apex_domain
  subject_alternative_names = [local.www_domain]
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "acm_validation" {
  for_each = toset(local.certificate_domains)

  allow_overwrite = true
  zone_id         = data.aws_route53_zone.site.zone_id
  name = one([
    for dvo in aws_acm_certificate.site.domain_validation_options : dvo.resource_record_name
    if dvo.domain_name == each.value
  ])
  type = one([
    for dvo in aws_acm_certificate.site.domain_validation_options : dvo.resource_record_type
    if dvo.domain_name == each.value
  ])
  records = [
    one([
      for dvo in aws_acm_certificate.site.domain_validation_options : dvo.resource_record_value
      if dvo.domain_name == each.value
    ]),
  ]
  ttl = 60
}

resource "aws_acm_certificate_validation" "site" {
  provider = aws.us_east_1

  certificate_arn         = aws_acm_certificate.site.arn
  validation_record_fqdns = [for record in aws_route53_record.acm_validation : record.fqdn]
}
