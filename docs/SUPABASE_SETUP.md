# Supabase setup - HIMPANA Bandung

Branch `feat/supabase-database` uses the Supabase JavaScript client from server-side Next.js routes. Database requests use the Supabase Data API over HTTPS; the application does **not** use a raw PostgreSQL `DATABASE_URL` connection.

## Create the Supabase project

1. Create a project at https://supabase.com/dashboard.
2. Choose a Southeast Asia region if available.
3. Save the database password securely.
4. Open **SQL Editor**, paste the contents of `database/supabase-schema.sql`, and run it.
5. Confirm the tables and the private `payment-proofs` Storage bucket were created.

## Server environment variables

Open **Project Settings → API** (or **API Keys** in the current dashboard) and copy the Project URL and a server-side secret/service-role key.

Set these variables in local `.env.local` and in the deployment environment:

- `SUPABASE_URL`: Project URL, for example `https://PROJECT_REF.supabase.co`.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only secret/service-role key. Never prefix it with `NEXT_PUBLIC_` and never expose it to browser code.
- `JWT_SECRET`: a long, random secret used to sign admin sessions.
- Keep the existing Gemini and WhatsApp environment variables.

Do not add `DATABASE_URL` for the current implementation. It is only needed if the application is changed to use a direct PostgreSQL driver such as `pg`; the current `lib/db.js` uses `@supabase/supabase-js` and the Supabase Project URL/key.

Do not commit secrets or send them in chat.

## Payment proof storage

- The private Storage bucket is named `payment-proofs`.
- Server routes require an authenticated admin before uploading or downloading files.
- `payments.bukti_path` stores the object path inside the bucket.
- Maximum file size is 8 MB. Allowed types: JPG, PNG, WebP, and PDF.
- Existing proof files in the old local `storage/payment-proofs` directory are **not** copied automatically. Upload those files to the bucket and update their corresponding `payments.bukti_path` values before relying on old payment records.

## Data migration and go-live checklist

Existing MySQL data is not copied automatically. Export/import admins, members, payments, data ulang history, WhatsApp logs, WhatsApp settings, and member deaths. Preserve IDs and relationships where possible, then verify identity sequences for imported tables.

Before switching production traffic, test:

- Admin login and logout.
- Member list, create, update, and Excel import.
- Public Data Ulang registration and tracking.
- Admin Data Ulang status updates and history.
- Payment create/update, duplicate-period validation, proof upload/view, and PDF receipt.
- Gemini OCR.
- WhatsApp QR connection, group listing, group selection, notifications, and logs.
- Dashboard and public homepage statistics.

Do not switch production traffic until data import and the complete application flow have been tested.
