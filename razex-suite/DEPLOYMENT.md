# Razex Suite Deployment

This app is set up for:

- Frontend on `tools.razexsolutions.com` via Vercel
- Backend on `api.razexsolutions.com` via EC2 + Nginx + Uvicorn

## Frontend

Set the Vercel project root to:

```text
razex-suite/frontend
```

Add this environment variable in Vercel:

```text
VITE_API_BASE_URL=https://api.razexsolutions.com/tools
```

The included [vercel.json](frontend/vercel.json) rewrites SPA routes to `index.html`, so paths like `/background-remover` keep working after refresh.

## Backend

Recommended pattern on the shared API domain:

- Public path: `https://api.razexsolutions.com/tools/`
- Uvicorn listens on its own private port, for example `127.0.0.1:5060`
- Nginx strips `/tools/` and proxies the remaining path to this backend

This avoids interfering with older apps already using `api.razexsolutions.com`.

### Example backend `.env`

Copy `backend/.env.example` to `backend/.env` and set at least:

```text
CORS_ALLOW_ORIGINS=https://tools.razexsolutions.com
SMTP_HOST=...
SMTP_PORT=465
SMTP_USERNAME=...
SMTP_PASSWORD=...
SMTP_FROM_EMAIL=...
SMTP_TO_EMAIL=...
SMTP_USE_TLS=false
SMTP_USE_SSL=true
```

### Example systemd service

```ini
[Unit]
Description=Razex Tools Suite API
After=network.target

[Service]
User=ubuntu
WorkingDirectory=/home/ubuntu/razex-tools/razex-suite/backend
Environment=PYTHONUNBUFFERED=1
ExecStart=/home/ubuntu/razex-tools/.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 5060
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

### Example Nginx location

```nginx
location /tools/ {
    proxy_pass http://127.0.0.1:5060/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 300s;
    client_max_body_size 100M;
}
```

With this setup:

- Frontend calls `https://api.razexsolutions.com/tools/...`
- Nginx forwards to the Razex backend only for `/tools/`
- Existing apps on other paths remain untouched
