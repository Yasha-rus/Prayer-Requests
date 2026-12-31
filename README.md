# ☦ Prayer requests

## Cloudflare

Create a private R2 bucket named `prayer-requests`. The first submission creates `requests.txt` automatically. To migrate existing requests, upload the UTF-8 file with that name to the bucket root before accepting submissions. Use a separate bucket for previews.

Choose one deployment method. Both serve the same form and API. Only the public folder should be served as static files.

### Pages

1. Connect this GitHub repository to Pages. Use the main branch, no framework, no build command and `public` as the output directory. Leave the root at the repository root so Pages discovers `functions/api/requests.js`.
2. In the Pages project settings, add an R2 bucket binding named `PRAYERS` pointing to the bucket.
3. Under Variables and Secrets, add `ADMIN_PASSWORD` as an encrypted production secret with a unique password. Redeploy after changing bindings or secrets.

### Workers

1. Connect the repo to Workers Builds with the Worker name `prayer-requests`. Leave the build command empty. Set the deploy command to `npx wrangler deploy --config wrangler.worker.jsonc`. If using a different Worker or bucket name, update the config to match.
2. Set `ADMIN_PASSWORD` as a secret in the Worker settings and deploy the change. The R2 binding is defined in the config.

### Verify

Post a temporary request, refresh and remove it through Moderate. The list is publicly readable through the site even though the bucket is private. The password belongs only in Cloudflare. The built-in rate limit is per runtime instance. For a busy site configure rate limiting on POST /api/requests. This small community list reads the whole file on each refresh.

## Local Node.js version

Local mode writes to disk independently of Cloudflare. Cloudflare deployments use R2 instead.

Run from this folder with Node.js 22 or newer. No packages or database required.

In Windows PowerShell, set a unique password locally and start the server.

```powershell
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Admin password' -AsSecureString)).Password
node server.js
```

Open http://127.0.0.1:3000. Anyone can post and read. Click Moderate, choose Delete or Clear entire list, then enter the password. Without ADMIN_PASSWORD, moderation is disabled.

The server creates data/requests.txt automatically. Each line is a request, oldest first on disk and newest first on screen. The page refreshes after posting and every 15 seconds outside moderation mode. Stop the server before editing the file by hand. Keep the file and password out of Git.
