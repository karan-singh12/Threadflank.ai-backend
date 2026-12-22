# Deploy and rollback runbook

Production runs on one VM: `deploy/docker-compose.prod.yml` starts the API, Redis and Caddy (TLS for `api.threadflank.com`). Postgres is the managed database, not on the VM. Every image in GHCR is tagged with the full git SHA it was built from.

## What is live?

```bash
ssh <deploy-user>@<host> cat /opt/threadflank/IMAGE_TAG          # SHA live now
ssh <deploy-user>@<host> tail /opt/threadflank/deploy-history.log # earlier deploys, newest last
curl -s https://api.threadflank.com/readyz                        # 200 = taking traffic
```

## Normal deploy

Merge to `main`. CI runs; when it passes, the **CD** workflow builds `ghcr.io/karan-singh12/threadflank-backend:<sha>`, pushes it, and waits for approval on the `production` environment. Approve it in the Actions tab. `deploy.sh` then pulls the image, runs `prisma migrate deploy`, starts the new container and waits up to 60 s for `/readyz`.

If `/readyz` never answers, the script prints the last 80 log lines and the exact rollback command, and the old `IMAGE_TAG` stays recorded.

## Roll back from GitHub (preferred)

1. Find the SHA to go back to: `deploy-history.log` on the VM, or the commit list on `main`.
2. Actions → **Rollback** → Run workflow → paste the **full 40-character SHA** → Run.
3. Approve the `production` environment.
4. The run summary prints how long it took. Check `https://api.threadflank.com/readyz`.

Rollback never runs migrations. That is safe only because every migration follows expand/contract ([database-migrations.md](../database-migrations.md)).

## Roll back by hand over SSH

When GitHub Actions is down:

```bash
ssh <deploy-user>@<host>
cat /opt/threadflank/deploy-history.log
bash /opt/threadflank/deploy/deploy.sh <full-sha> --skip-migrations
```

## One-time VM setup

1. Ubuntu 24.04 with Docker and the Compose plugin; ports 80 and 443 open; DNS `A` record for `api.threadflank.com` pointing at the VM.
2. A `deploy` user in the `docker` group, with the CD public key in `~/.ssh/authorized_keys`.
3. `sudo mkdir -p /opt/threadflank && sudo chown deploy: /opt/threadflank`.
4. The production `.env` at `/opt/threadflank/.env` (never in Git). It must have the JWT secrets, `CORS_ORIGINS` and the email link URLs on the production domains: the compose file sets `ENV_STRICT=true`, so the API refuses to start otherwise and logs what is missing.
5. GHCR access, one of:
   - make the `threadflank-backend` package public (simplest; the image holds no secrets), or
   - on the VM, once: `echo <PAT with read:packages> | docker login ghcr.io -u karan-singh12 --password-stdin`.
6. GitHub → repo Settings → Secrets and variables → Actions: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY` (private key), `DEPLOY_KNOWN_HOSTS` (output of `ssh-keyscan -t ed25519 <host>`).
7. GitHub → Settings → Environments → `production`: add yourself as a required reviewer (free plan: public repos only).

## Rollback drill

Do this once before launch and write the result here.

1. Deploy commit A, then commit B.
2. Roll back to A with the Rollback workflow. Note the time printed in the run summary.
3. Roll forward to B the same way (or re-run CD).

| Date | From → to | Time to ready | Notes |
|---|---|---|---|
| _not run yet_ | | | |
