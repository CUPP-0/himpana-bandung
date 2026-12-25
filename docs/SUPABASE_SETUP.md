# Supabase setup - HIMPANA Bandung

This branch is being migrated from local MySQL/phpMyAdmin to Supabase PostgreSQL.

## Create the Supabase project
1. Create a project at https://supabase.com/dashboard.
2. Choose a Southeast Asia region if available.
3. Save the database password securely.
4. Open **SQL Editor**, paste the contents of `database/supabase-schema.sql`, and run it.

## Server environment variables
After the project is created, open **Project Settings → API** and copy the Project URL and service-role key. Open **Project Settings → Database** and copy the connection string (URI).

Set these variables in the server environment (local `.env.local` and deployment environment):
- `SUPABASE_URL`: Project URL
- `SUPABASE_SERVICE_ROLE_KEY`: service-role key (server only; never prefix with NEXT_PUBLIC_)
- `DATABASE_URL`: PostgreSQL connection URI. Use the connection string recommended for the deployment runtime; for serverless deployments prefer Supabase's pooler connection string when appropriate.
- `JWT_SECRET`: existing long random secret
- Keep the existing Gemini and WhatsApp environment variables.

Do not commit secrets or send them in chat.

## Important migration notes
- The SQL creates the application tables and a private `payment-proofs` Storage bucket.
- Existing MySQL data is not copied automatically. Export/import members, admins, payments, data ulang history, WhatsApp logs, and settings after the application migration is ready.
- Payment proof files currently stored on the local server must also be uploaded to the private Storage bucket, then their `bukti_path` values updated.
- Do not switch production traffic until schema, application database adapter, Storage upload/download routes, and data import have all been tested.
