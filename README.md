# ☦ Prayer requests

[prayers.yashaz.org](https://prayers.yashaz.org) runs on GitHub Pages. Firebase Realtime Database stores requests under /requests. Firebase Authentication verifies the moderator. No Worker, R2 bucket, build command or DNS change is needed.

## One-time setup

1. Open the [Firebase console](https://console.firebase.google.com/). Create a dedicated project on Spark. Analytics is optional.
2. Open Build → Realtime Database → Create Database. Choose a location and start in locked mode. Use Realtime Database, not Firestore.
3. In Authentication → Sign-in method, enable Email/Password and save. In Authentication → Users, click Add user. Create your moderator account with an email and a unique password. Copy its User UID.
4. Open [database.rules.json](database.rules.json) and copy the entire JSON into Realtime Database → Rules. In the console editor, replace BOTH occurrences of REPLACE_WITH_ADMIN_UID with that UID, keeping the quotes. Click Publish. This replaces the rules for the whole database. Use a dedicated project. The file in GitHub is a template and is not deployed automatically.
5. In Project overview, click the web icon (</>) or use Project settings → General → Your apps → Add app → Web. Register the app without Firebase Hosting. Choose Config and copy the public firebaseConfig object, including databaseURL. If databaseURL is missing, copy the exact URL above the Realtime Database data tree.
6. [Edit firebase-config.js](https://github.com/Yasha-rus/Prayer-Requests/edit/main/firebase-config.js) and replace the empty values with the matching web app settings. Keep the export and the name firebaseConfig. Commit to main. This public file must never contain passwords, service account keys or private keys.
7. Leave GitHub Pages on main, / (root), with prayers.yashaz.org as the custom domain. Once the Pages build finishes, reload the site.

## Check the setup

Open two tabs. Submit a temporary request in one and watch it appear in the other. Click Moderate → Delete and enter the moderator email and password. The site uses an in-memory login for that action and signs out afterward. Clear entire list deletes all entries, including those added while the confirmation window is open.

If the page says the list is not connected, check the published firebase-config.js for apiKey and databaseURL. If reads or writes fail, check the Rules tab in the same database. If deletion fails, verify that both UID values match Authentication → Users.

## Privacy and limits

All requests are immediately public. Visitors may create text entries of up to 500 characters. The rules prevent editing existing requests and reserve deletion for the configured UID. They do not rate-limit submissions. Monitor Firebase usage for spam. The site subscribes to the full list. Deleted requests may remain in copies saved by visitors.

[Firebase web setup](https://firebase.google.com/docs/database/web/start) · [Password authentication](https://firebase.google.com/docs/auth/web/password-auth) · [Database rules](https://firebase.google.com/docs/database/security)
