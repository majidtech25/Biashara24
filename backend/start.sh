#!/bin/sh
# Start the API. Hosts such as Render give the port in $PORT; Docker Compose uses 8000.
# bootstrap upgrades the database, loads the menu when it is empty and creates the first
# director from DIRECTOR_EMAIL / DIRECTOR_PASSWORD (see DEPLOY_RENDER_SUPABASE.md).
set -e
python -m app.ops bootstrap
# One process: the login limiter keeps its counts in memory, and start-up runs the
# database upgrade, which must not run twice at the same time.
# Proxy headers are trusted because only the host's proxy (Caddy or Render) can reach this port.
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" --proxy-headers --forwarded-allow-ips "*"
