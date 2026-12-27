resource "aws_db_subnet_group" "main" {
  name       = var.name
  subnet_ids = aws_subnet.private[*].id
}

# No special characters, so it can go into a connection URL unescaped
resource "random_password" "db" {
  length  = 32
  special = false
}

resource "aws_db_instance" "main" {
  identifier     = "${var.name}-prod"
  engine         = "postgres"
  engine_version = "17"
  instance_class = "db.t4g.micro"

  allocated_storage = 20
  storage_type      = "gp3"
  storage_encrypted = true

  db_name  = "threadflank"
  username = "threadflank"
  password = random_password.db.result

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.db.id]
  publicly_accessible    = false
  multi_az               = false

  backup_retention_period   = 7
  deletion_protection       = var.keep_data_on_destroy
  skip_final_snapshot       = !var.keep_data_on_destroy
  final_snapshot_identifier = var.keep_data_on_destroy ? "${var.name}-final" : null
}

resource "aws_elasticache_subnet_group" "main" {
  name       = var.name
  subnet_ids = aws_subnet.private[*].id
}

# BullMQ loses jobs if Redis evicts keys, and the default group evicts
resource "aws_elasticache_parameter_group" "main" {
  name   = "${var.name}-redis7"
  family = "redis7"

  parameter {
    name  = "maxmemory-policy"
    value = "noeviction"
  }
}

resource "aws_elasticache_cluster" "main" {
  cluster_id           = var.name
  engine               = "redis"
  engine_version       = "7.1"
  node_type            = "cache.t4g.micro"
  num_cache_nodes      = 1
  port                 = 6379
  parameter_group_name = aws_elasticache_parameter_group.main.name
  subnet_group_name    = aws_elasticache_subnet_group.main.name
  security_group_ids   = [aws_security_group.redis.id]
}

locals {
  db_url = "postgresql://threadflank:${random_password.db.result}@${aws_db_instance.main.endpoint}/threadflank"

  # The app's driver would reject the RDS certificate authority it doesn't know, so it encrypts
  # without verifying; the traffic never leaves the VPC. The Prisma CLI reads DIRECT_URL.
  db_parameters = var.use_rds_url ? {
    DATABASE_URL = "${local.db_url}?sslmode=no-verify"
    DIRECT_URL   = "${local.db_url}?sslmode=require"
  } : {}
}

resource "aws_ssm_parameter" "database" {
  for_each = toset(var.use_rds_url ? ["DATABASE_URL", "DIRECT_URL"] : [])

  name  = "/${var.name}/prod/${each.value}"
  type  = "SecureString"
  value = local.db_parameters[each.value]
}
