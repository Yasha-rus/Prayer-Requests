# ☦ Prayer requests

GitHub Pages serves index.html at https://prayers.yashaz.org. A Cloudflare Worker handles only /api/requests on that hostname. It reads and updates requests.txt in a private R2 bucket. Visitors can read the list publicly. No prayer data or passwords belong in Git.

## GitHub Pages

1. In repository Settings → Pages, select Deploy from a branch, main, / (root). Confirm the custom domain is prayers.yashaz.org.
2. In Cloudflare DNS for yashaz.org, set a CNAME named prayers targeting Yasha-rus.github.io. For initial GitHub verification use DNS only. Wait for GitHub's certificate and enable Enforce HTTPS.
3. Enable the Cloudflare proxy on this record for the Worker route. Use Full (strict) with the valid GitHub origin certificate. Do not cache /api/requests.

## Cloudflare Worker

1. Create a private R2 bucket named prayer-requests. The first post creates requests.txt. To migrate an existing file, upload it at the bucket root before opening submissions.
2. Connect this repository to Cloudflare Workers Builds, name the Worker prayer-requests and use main. Leave the build command empty. Set the deploy command to `npx wrangler deploy --config wrangler.worker.jsonc`. The configuration includes the route and PRAYERS bucket binding. No Cloudflare Pages project is needed.
3. In Worker settings add ADMIN_PASSWORD as a secret and deploy the change. Use a unique password. Only enter it on the HTTPS custom domain.
4. Open https://prayers.yashaz.org/api/requests. An empty list returns []. If GitHub returns a 404, check the proxied DNS record and Worker route. Post a temporary request on the home page, refresh and remove it through Moderate.

The app reads the full list every 15 seconds while the tab is visible outside moderation mode. Rate limiting is per Worker instance. Run `node --test` for a simulated bucket test.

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
