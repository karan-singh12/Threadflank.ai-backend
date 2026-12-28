output "public_ip" {
  description = "Point the api.threadflank.com A record here; also the DEPLOY_HOST secret"
  value       = aws_eip.app.public_ip
}

output "database_endpoint" {
  value = aws_db_instance.main.endpoint
}

output "redis_endpoint" {
  value = aws_elasticache_cluster.main.cache_nodes[0].address
}

output "ci_plan_role_arn" {
  description = "Set as the AWS_PLAN_ROLE_ARN repository variable"
  value       = aws_iam_role.ci_plan.arn
}
