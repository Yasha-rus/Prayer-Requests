# ☦ Prayer requests

Run from this folder with Node.js 22 or newer. No packages or database required.

In Windows PowerShell, set a unique password locally and start the server.

```powershell
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Admin password' -AsSecureString)).Password
node server.js
```

Open http://127.0.0.1:3000. Anyone can post and read. Click Moderate, choose Delete or Clear entire list, then enter the password. Without ADMIN_PASSWORD, moderation is disabled.

The server creates data/requests.txt automatically. Each line is a request, oldest first on disk and newest first on screen. The page refreshes after posting and every 15 seconds outside moderation mode. Stop the server before editing the file by hand. Keep the file and password out of Git.

## Hosting

Run one Node process with npm start behind HTTPS. Set ADMIN_PASSWORD in the host's secret settings. Set DATA_DIR to a persistent writable directory outside public, HOST to 0.0.0.0 if required by the host, and PORT to the assigned port (default 3000). A static host or temporary filesystem won't preserve edits. Only expose the Node service, never the project directory.

The server limits submissions to five per minute per socket IP. Visitors behind a reverse proxy may share that limit. This is designed for a small community. Requests are public immediately. Clearing the file cannot remove copies that visitors or backups have saved.
