# AWS with Terraform

Builds the production environment: a VPC without a NAT gateway, one EC2 instance running `deploy/docker-compose.prod.yml`, RDS Postgres 17 and ElastiCache Redis 7 in private subnets, an instance role that reads the app's settings from SSM, a read-only role for CI to plan with, and a budget alert.

**Cost.** Left running, expect roughly $50 a month in `ap-south-1` (instance, database, cache, public IPv4 and disks). That is an estimate, not a quote: check the AWS pricing calculator, and `terraform destroy` after a demo.

## Apply (you run this)

Needs Terraform 1.10 or later, AWS credentials with admin rights, and an SSH key pair for CD (`ssh-keygen -t ed25519 -f threadflank-deploy -C deploy@threadflank`).

```bash
# 1. Once: the state bucket
cd infra/bootstrap
terraform init
terraform apply -var state_bucket=<unique-name>

# 2. The environment
cd ..
cp terraform.tfvars.example terraform.tfvars      # fill it in
terraform init -backend-config="bucket=<unique-name>" -backend-config="region=ap-south-1"
terraform plan -out tfplan
terraform apply tfplan
```

## Then

1. Add the app's secrets (the database URLs are already there):
   ```bash
   aws ssm put-parameter --type SecureString --name /threadflank/prod/JWT_SECRET --value '<value>'
   ```
   Repeat for every setting production needs (see `.env.example`; the API logs what is missing).
2. On the server: `sudo threadflank-env` to rebuild `/opt/threadflank/.env`.
3. Point the `api.threadflank.com` A record at the `public_ip` output.
4. In GitHub, change the `DEPLOY_HOST`, `DEPLOY_USER` (`deploy`), `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS` secrets. `cd.yml` and `rollback.yml` need no change.
5. Run CD, check `/readyz`, then repeat the rollback drill in `docs/runbooks/rollback.md`.

For plans on pull requests, set the repository variables `AWS_PLAN_ROLE_ARN` (output), `TF_STATE_BUCKET` and `TF_DEPLOY_PUBLIC_KEY`, and the secret `TF_ALERT_EMAIL`.

## Moving data

With `use_rds_url = true` the app starts on an empty RDS database. Moving the current data is a separate step (`pg_dump` and `pg_restore` during a maintenance window). To keep the current database instead, set `use_rds_url = false` and store `DATABASE_URL` and `DIRECT_URL` in SSM yourself.

## Remove it

```bash
terraform destroy
```

The state bucket stays (it is protected). With `keep_data_on_destroy = true` the database refuses to be deleted until you turn that off and apply.
