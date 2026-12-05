# School Library

A mobile-first school library with a public catalog, audio books, student
accounts, personal orders, and a role-protected librarian dashboard.

## Run locally

1. Install Node.js 20 or newer.
2. Copy the environment template and set a private admin password:

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

   Set `ADMIN_USER` and a unique `ADMIN_PASS` with at least 12 characters.
   Never commit `.env`.
3. Install dependencies, import any old JSON data, and start the server:

   ```powershell
   npm install
   npm run migrate
   npm start
   ```

4. Open <http://localhost:3000>. `npm test` runs the API, authorization,
   inventory, and legacy migration integration test.

The web app uses the server's origin by default. Change
`public/config.js` only when the Android WebView must call a separately
deployed HTTPS API. `npm start` builds the small Vercel Blob upload client
bundle before starting the local server.

## Database, migration, and backups

The SQLite database is `data/library.sqlite` by default. On its first open,
the idempotent migration imports `data/db.json` (if present), including books,
users, orders, and unexpired hashed sessions. The JSON file is left in place
as a migration source; back it up before removing it. Existing orders without
a student account remain visible to the admin but are not assigned to a
student.

Create a consistent SQLite backup with:

```powershell
npm run backup
# Or choose a destination:
npm run backup -- data/backups/library-copy.sqlite
```

Back up the `uploads/` directory alongside the SQLite database. In production,
set `DATA_DIR`, `DB_FILE`, and `UPLOAD_DIR` to persistent storage paths. Avoid
copying a live SQLite file with ordinary file-copy tools; use the backup
command. Back up `private/pdfs/` and `private/pdf-pages/` alongside it. PDF
downloads are not public: uploaded originals stay private and the reader is
served only as protected JPEG page images. On Vercel, use
Neon's database backup/export tools for PostgreSQL and the Vercel Blob store
for media.

## What is included

- Students register and sign in with a +998 phone number. Passwords use
  salted scrypt hashes; HttpOnly sessions are persisted as token hashes.
- Students can order only available copies and see only their own orders.
  Admins can update order states, return stock, search/export orders, manage
  books and media, and list registered students.
- Helmet security headers, origin allow-listing, credentialed CORS for native
  WebViews, bounded uploads, MIME allow-listing, rate limits, and input checks.
- Multi-language Uzbek, Russian, and English interface, light/dark theme,
  responsive book search/category filtering, and paginated catalog loading.
- PWA manifest, generated 192/512 SVG icons, service-worker shell/book-list
  caching, and an Android Capacitor project scaffold.
- Vercel-ready Express API with Neon/PostgreSQL persistence and authenticated
  direct-to-Blob uploads, while local development continues to use SQLite and
  disk uploads.
- Order-count dashboard, overdue and active-order totals, and a weekly chart.

The API requires a strong `ADMIN_PASS` environment variable for administrator
login; there is no shipped default admin password.

## Deploy to Vercel

The project is configured for Vercel's Express runtime. Vercel Functions do
not persist local SQLite files or uploaded files, so production uses
PostgreSQL and Vercel Blob instead. The local SQLite/JSON migration remains
available for development.

1. Import `icebeg4-hue/school-library` from the Vercel dashboard and keep the
   project root as the root directory. Use `npm run build` as the build
   command; Vercel serves `public/` assets through its CDN and runs `server.js`
   as the Express function.
2. From the Vercel Marketplace, connect a Neon PostgreSQL database to the
   project. Ensure `SUPABASE_DB_URL`, `POSTGRES_URL`, or `DATABASE_URL` is present in the
   Production environment. Tables and indexes are initialized automatically
   on the first API request.
3. Create a **public** Vercel Blob store and connect it to the project. Enable
   the `BLOB_READ_WRITE_TOKEN` environment variable. Covers and audio are
   uploaded directly from the browser; the server issues tokens only to
   authenticated administrators and limits file types and size.
4. Add `ADMIN_USER` and a unique `ADMIN_PASS` (at least 12 characters) under
   Project Settings → Environment Variables. Do not put either secret in
   source control. Use only free-tier resources unless you explicitly choose
   to upgrade; check the provider dashboards for current quotas and billing.
5. Redeploy after connecting the database, Blob store, and environment
   variables. Open the production URL from Vercel's Deployments page. The
   catalog starts empty until an administrator adds books.

Vercel's static frontend and API share one origin, so the default API base
setting works without a domain or CORS override. Keep student data in the
connected database, not in the repository.

## PWA install and offline behavior

Serve the site over HTTPS (or localhost during development), then use the
browser's install action or the app's download/install button. The service
worker caches the app shell and previously requested book-list pages for
offline browsing. Sign-in, new orders, uploads, and other writes still require
a connection.

## Deploy with Docker, Render, or Railway

Build and run the included Docker image:

```powershell
docker build -t school-library .
docker run --name school-library `
  -p 3000:3000 `
  -e NODE_ENV=production `
  -e ADMIN_USER=admin `
  -e ADMIN_PASS="replace-with-a-private-password" `
  -e DATA_DIR=/app/data `
  -e DB_FILE=/app/data/library.sqlite `
  -e UPLOAD_DIR=/app/uploads `
  -e PDF_DIR=/app/private/pdfs `
  -e PDF_PAGE_DIR=/app/private/pdf-pages `
  -v school-library-data:/app/data `
  -v school-library-uploads:/app/uploads `
  -v school-library-private:/app/private `
  school-library
```

For **Render**, create a Docker web service and attach a persistent disk at
`/var/data`. Set `NODE_ENV=production`, `ADMIN_USER`, `ADMIN_PASS`,
`DATA_DIR=/var/data`, `DB_FILE=/var/data/library.sqlite`,
`UPLOAD_DIR=/var/data/uploads`, and any additional allowed browser origins in
`CORS_ORIGINS`. Render terminates HTTPS at its edge; set `TRUST_PROXY=true`
when the deployment's proxy setup requires Express to trust forwarded headers.

For **Railway**, deploy from the Dockerfile and mount a persistent volume at
`/data`; use `DATA_DIR=/data`, `DB_FILE=/data/library.sqlite`, and
`UPLOAD_DIR=/data/uploads`. Add the same admin environment variables. Keep
platform-provided HTTPS enabled and retain the volume when redeploying.

SQLite and uploads must both use persistent storage. Do not use an ephemeral
container filesystem for library data.

## Build the Android app

### Install first

- JDK 17 and a matching `JAVA_HOME`
- Current Android Studio
- Android SDK Platform 37, Android SDK Build-Tools, and Platform-Tools
- Node.js 20 or newer

The Capacitor Android project is in `android/` with app ID
`com.school.library` and app name `School Library`. Before syncing, edit
`public/config.js` and set the deployed HTTPS API URL:

```js
window.SCHOOL_LIBRARY_API_BASE_URL = "https://your-library.example.com";
```

Allow the Android WebView origin (`https://localhost`) in the server's
`CORS_ORIGINS`; the app sends credentials. Keep the API on HTTPS so its
cross-origin HttpOnly cookie can be marked Secure.

From the project root in PowerShell, sync and build a debug APK:

```powershell
npm install
npm run build
npx cap sync android
Set-Location android
.\gradlew.bat assembleDebug
Set-Location ..
Copy-Item android\app\build\outputs\apk\debug\app-debug.apk `
  public\downloads\school-library.apk -Force
```

The copied APK is served as
`/downloads/school-library.apk` with the Android package MIME type. Redeploy
the server after copying it so the public download button can find it.

### Signed release APK or AAB

Generate and safely store a release keystore (do not commit it):

```powershell
keytool -genkeypair -v `
  -keystore school-library-release.jks `
  -alias school-library `
  -keyalg RSA -keysize 2048 -validity 10000
```

Create `android/keystore.properties` locally with these values (use the actual
passwords you set; the file and keystore are ignored by Git):

```properties
storeFile=../school-library-release.jks
storePassword=YOUR_KEYSTORE_PASSWORD
keyAlias=school-library
keyPassword=YOUR_KEY_PASSWORD
```

Then build:

```powershell
npx cap sync android
Set-Location android
.\gradlew.bat assembleRelease
# Or make a Play Store bundle:
.\gradlew.bat bundleRelease
Set-Location ..
```

The release APK is in
`android\app\build\outputs\apk\release\app-release.apk`; the AAB is in
`android\app\build\outputs\bundle\release\app-release.aab`. Keep a secure
backup of the keystore and its passwords: a lost signing key prevents
publishing updates under the same app identity.

### Android WebView behavior

The generated project includes internet and media-picker permissions, a
school-library launcher icon and splash treatment, safe-area-aware layout,
status-bar styling, native back navigation, and Capacitor App/Status Bar
plugins. Book audio streams through the HTTPS API; image/audio upload uses the
Android file picker and the server's bounded upload endpoint.
