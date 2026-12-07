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
command. Back up `private/pdfs/`, `private/pdf-pages/`, and `private/pdf-text/`
alongside it. Uploaded PDFs, extracted text, and fallback page images stay
private; the reader serves them only to a student with an active reading
window. On Vercel, use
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
   authenticated administrators and limits file types and size. Without Blob,
   administrators can still add books without media files.
4. To enable PDF uploads and the protected reader, create a second **private**
   Blob store and connect it to the same project. Set its custom environment
   variable prefix to `PRIVATE_BLOB`, and enable its read-write token. The app
   uses `PRIVATE_BLOB_STORE_ID` and `PRIVATE_BLOB_READ_WRITE_TOKEN` for this
   store. Keep the existing public store connected for covers and audio.
   PDFs up to 100 MB are uploaded directly to the private store. The server
   extracts selectable text into a private sidecar for the continuous text
   reader; pages without extractable text use the protected image reader.
   Scanned pages are not OCR-processed. The API serves book text and page
   images only to a student with an active reading window.
5. Add `ADMIN_USER` and a unique `ADMIN_PASS` (at least 12 characters) under
   Project Settings → Environment Variables. Do not put either secret in
   source control. Use only free-tier resources unless you explicitly choose
   to upgrade; check the provider dashboards for current quotas and billing.
6. Redeploy after connecting the database, both Blob stores, and environment
   variables. Open the production URL from Vercel's Deployments page. The
   catalog starts empty until an administrator adds books.

Vercel's static frontend and API share one origin, so the default API base
setting works without a domain or CORS override. Keep student data in the
connected database, not in the repository.

On Vercel, PDFs, extracted text, and fallback reader pages are stored in the
separate private Blob store. The server function is configured for up to 300
seconds to process large PDFs. A private store connection is required to
enable PDF uploads.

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

## PWA installation

The app does not require an APK. Mobile users can install it from a supported
browser using the PWA install button and the browser's PWA prompt. The
Capacitor Android project may remain for optional future native builds, but no
APK is published or downloaded by this app.

### Android WebView behavior

The generated project includes internet and media-picker permissions, a
school-library launcher icon and splash treatment, safe-area-aware layout,
status-bar styling, native back navigation, and Capacitor App/Status Bar
plugins. Book audio streams through the HTTPS API; image/audio upload uses the
Android file picker and the server's bounded upload endpoint.
