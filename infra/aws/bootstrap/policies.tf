data "aws_iam_policy_document" "infra_plan" {
  statement {
    sid    = "ReadTerraformState"
    effect = "Allow"
    actions = [
      "s3:GetBucketLocation",
      "s3:GetBucketVersioning",
      "s3:GetObject",
      "s3:ListBucket",
    ]
    resources = [
      aws_s3_bucket.terraform_state.arn,
      "${aws_s3_bucket.terraform_state.arn}/*",
    ]
  }

  statement {
    sid    = "LockTerraformState"
    effect = "Allow"
    actions = [
      "s3:DeleteObject",
      "s3:GetObject",
      "s3:PutObject",
    ]
    resources = [
      "${aws_s3_bucket.terraform_state.arn}/aws/site/terraform.tfstate.tflock",
    ]
  }

  statement {
    sid       = "ListAllBuckets"
    effect    = "Allow"
    actions   = ["s3:ListAllMyBuckets"]
    resources = ["*"]
  }

  statement {
    sid    = "ReadSiteBucket"
    effect = "Allow"
    actions = [
      "s3:GetBucket*",
      "s3:GetObject",
      "s3:ListBucket*",
    ]
    resources = [
      "arn:aws:s3:::${local.site_bucket_name}",
      "arn:aws:s3:::${local.site_bucket_name}/*",
    ]
  }

  statement {
    sid    = "ReadCloudFront"
    effect = "Allow"
    actions = [
      "cloudfront:Describe*",
      "cloudfront:Get*",
      "cloudfront:List*",
    ]
    resources = ["*"]
  }

  statement {
    sid    = "ReadAcm"
    effect = "Allow"
    actions = [
      "acm:Describe*",
      "acm:Get*",
      "acm:List*",
    ]
    resources = ["*"]
  }

  statement {
    sid    = "ReadRoute53"
    effect = "Allow"
    actions = [
      "route53:Get*",
      "route53:List*",
    ]
    resources = ["*"]
  }
}

data "aws_iam_policy_document" "infra_apply" {
  statement {
    sid    = "ManageTerraformState"
    effect = "Allow"
    actions = [
      "s3:DeleteObject",
      "s3:GetBucketLocation",
      "s3:GetBucketVersioning",
      "s3:GetObject",
      "s3:ListBucket",
      "s3:PutObject",
    ]
    resources = [
      aws_s3_bucket.terraform_state.arn,
      "${aws_s3_bucket.terraform_state.arn}/*",
    ]
  }

  statement {
    sid    = "ManageSiteBucket"
    effect = "Allow"
    actions = [
      "s3:CreateBucket",
      "s3:DeleteBucket",
      "s3:DeleteBucketPolicy",
      "s3:GetBucket*",
      "s3:GetObject",
      "s3:ListBucket*",
      "s3:PutBucket*",
    ]
    resources = [
      "arn:aws:s3:::${local.site_bucket_name}",
      "arn:aws:s3:::${local.site_bucket_name}/*",
    ]
  }

  statement {
    sid    = "ManageAcmCertificate"
    effect = "Allow"
    actions = [
      "acm:AddTagsToCertificate",
      "acm:DeleteCertificate",
      "acm:DescribeCertificate",
      "acm:GetCertificate",
      "acm:ListCertificates",
      "acm:ListTagsForCertificate",
      "acm:RemoveTagsFromCertificate",
      "acm:RequestCertificate",
      "acm:UpdateCertificateOptions",
    ]
    resources = ["*"]
  }

  statement {
    sid    = "ManageCloudFront"
    effect = "Allow"
    actions = [
      "cloudfront:CreateDistribution",
      "cloudfront:CreateFunction",
      "cloudfront:CreateOriginAccessControl",
      "cloudfront:CreateResponseHeadersPolicy",
      "cloudfront:DeleteDistribution",
      "cloudfront:DeleteFunction",
      "cloudfront:DeleteOriginAccessControl",
      "cloudfront:DeleteResponseHeadersPolicy",
      "cloudfront:DescribeFunction",
      "cloudfront:Get*",
      "cloudfront:List*",
      "cloudfront:PublishFunction",
      "cloudfront:TagResource",
      "cloudfront:UntagResource",
      "cloudfront:UpdateDistribution",
      "cloudfront:UpdateFunction",
      "cloudfront:UpdateOriginAccessControl",
      "cloudfront:UpdateResponseHeadersPolicy",
    ]
    resources = ["*"]
  }

  statement {
    sid    = "ManageRoute53Records"
    effect = "Allow"
    actions = [
      "route53:ChangeResourceRecordSets",
      "route53:Get*",
      "route53:List*",
    ]
    resources = ["*"]
  }
}

data "aws_iam_policy_document" "site_deploy" {
  statement {
    sid    = "SyncSiteBucket"
    effect = "Allow"
    actions = [
      "s3:DeleteObject",
      "s3:GetBucketLocation",
      "s3:GetObject",
      "s3:ListBucket",
      "s3:PutObject",
    ]
    resources = [
      "arn:aws:s3:::${local.site_bucket_name}",
      "arn:aws:s3:::${local.site_bucket_name}/*",
    ]
  }

  statement {
    sid    = "InvalidateCloudFrontCache"
    effect = "Allow"
    actions = [
      "cloudfront:CreateInvalidation",
      "cloudfront:GetInvalidation",
      "cloudfront:ListInvalidations",
    ]
    # The distribution ID is created by the site stack after bootstrap;
    # this allows invalidations for distributions in this account only.
    resources = [
      "arn:aws:cloudfront::${local.account_id}:distribution/*",
    ]
  }
}
