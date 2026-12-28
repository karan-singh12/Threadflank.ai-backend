data "aws_ssm_parameter" "ubuntu" {
  name = "/aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id"
}

resource "aws_instance" "app" {
  ami                    = data.aws_ssm_parameter.ubuntu.value
  instance_type          = var.instance_type
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.app.id]
  iam_instance_profile   = aws_iam_instance_profile.app.name

  root_block_device {
    volume_type = "gp3"
    volume_size = 30
    encrypted   = true
  }

  # Hop limit 1 keeps containers away from the instance role
  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  user_data = templatefile("${path.module}/user_data.sh.tftpl", {
    region            = var.region
    parameter_path    = "/${var.name}/prod/"
    deploy_public_key = var.deploy_public_key
    redis_host        = aws_elasticache_cluster.main.cache_nodes[0].address
  })

  tags = { Name = "${var.name}-app" }

  # A newer AMI must not replace the running server on the next apply
  lifecycle {
    ignore_changes = [ami]
  }

  depends_on = [aws_ssm_parameter.database, aws_route_table_association.public]
}

# Survives a stop or replacement, so DNS stays right
resource "aws_eip" "app" {
  instance = aws_instance.app.id
  domain   = "vpc"
}
