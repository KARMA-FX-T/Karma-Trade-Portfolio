bot-server (minimal scaffold)

This is a minimal, dependency-free Node.js HTTP scaffold for securely storing exchange API keys
and providing a small set of admin endpoints. It uses the built-in `crypto` module to encrypt
API keys before writing to disk. This is a development scaffold — for production, you MUST:

- Run behind HTTPS (TLS)
- Use a secure secret management system / hardware security module (HSM)
- Protect endpoints with proper authentication & authorization
- Rotate `BOT_MASTER_KEY` regularly and protect it in environment variables or secrets store

Environment variables (example):

- `PORT` – port to listen on (default: 3001)
- `BOT_MASTER_KEY` – master key used to derive encryption key (set to a strong random value!)
- `BOT_ADMIN_TOKEN` – simple admin token used to protect admin endpoints (replace in prod)

Run locally (development):

In PowerShell:

$env:PORT='3001'; $env:BOT_MASTER_KEY='dev_demo_key_please_change'; $env:BOT_ADMIN_TOKEN='devtoken'; node bot-server/app.js

Endpoints (development testing):

- GET /health
- POST /keys  (headers: x-admin-token: devtoken) body: { userId, apiKey, apiSecret }
- GET /keys/:userId (headers: x-admin-token: devtoken)
- POST /start (headers: x-admin-token: devtoken)

Example: store keys using PowerShell

$body = @{ userId='demo'; apiKey='AK'; apiSecret='AS' } | ConvertTo-Json
Invoke-RestMethod -Uri 'http://localhost:3001/keys' -Method Post -Body $body -ContentType 'application/json' -Headers @{ 'x-admin-token'='devtoken' }

Security note:
This scaffold is intentionally lightweight so you can iterate locally without installing
dependencies. Use it only as a starting point — production deployments need hardened
key management, authentication, monitoring, encrypted-at-rest storage, and audit logs.