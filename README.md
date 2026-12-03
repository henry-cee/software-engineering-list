# Software Engineering Student Registration

A phone-first student registration portal with a separate administrator control room.

## Public routes

- Student registration: \`/\`
- Student record editing: \`/student/edit\`
- Administrator control room: \`/control-room\`

The control-room URL is publicly reachable, but student records are returned only after the server verifies an approved administrator account.

## Features

- Students submit only their full name and matriculation number.
- Students without a matric number enter \`NONE\`; any number of students may use \`NONE\`.
- A real matriculation number can be registered only once.
- After registration, the student receives a private, random edit code. The database stores only its SHA-256 hash.
- The edit code lets the student retrieve, edit and resubmit only the matching record.
- Administrators sign in individually with Supabase Auth.
- Approved administrators can view the class list, search records, export CSV/PDF, and invite additional administrators.
- Only the owner role can remove administrator access.
- The browser has no direct database permissions. Reads and writes pass through the Edge Function.

## Technology

- React, Vite and React Router
- Supabase Auth, Postgres and Edge Functions
- jsPDF for client-side PDF export

## Setup

### 1. Create or select a Supabase project

Use a dedicated Supabase project for this registration portal. Do not put a secret key in the frontend.

### 2. Create the database tables

Open the Supabase SQL Editor and run:

\`supabase/migrations/20261203000100_create_registration_tables.sql\`

Both tables have Row Level Security enabled. The \`anon\` and \`authenticated\` roles have no direct table permissions. The trusted Edge Function uses the server secret key.

### 3. Configure the Edge Function

Set these secrets in the Supabase project:

- \`SUPABASE_URL\` — the project URL
- \`SUPABASE_SECRET_KEY\` — the project secret key (or the legacy service-role key)
- \`SITE_URL\` — the full deployed app base URL, including `/software-engineering-list` on GitHub Pages, without a trailing slash

Deploy the function:

\`\`\`sh
supabase functions deploy registration-api --no-verify-jwt
\`\`\`

The function intentionally has gateway JWT verification disabled because it accepts student edit-code requests without student accounts. It independently validates administrator access tokens using Supabase Auth and checks the server-side \`admin_members\` table before any administrative action. Do not remove those checks.

Before inviting administrators, open Supabase Authentication → URL Configuration and allow the exact app base URL plus its `/control-room` path as a redirect URL. For the initial GitHub Pages address, use `https://henry-cee.github.io/software-engineering-list` as the Site URL and add `https://henry-cee.github.io/software-engineering-list/**` to Redirect URLs.

### 4. Create the first owner account

Open the deployed `/control-room` page. Before an owner exists, the one-time owner setup panel appears. Enter the private setup code supplied to the project owner, the owner's email address, and a strong password of at least 12 characters. This setup code is single-use; after the first owner is created, the setup panel is disabled.

After signing in, the owner can invite additional administrators by email. Invitees must accept their email invitation and finish setting up their account before signing in.

Before sending invitations, open Supabase Authentication → URL Configuration. Set the Site URL to `https://henry-cee.github.io/software-engineering-list` and add `https://henry-cee.github.io/software-engineering-list/**` to Redirect URLs. This allows invitation links to return to the control room.

### 5. Configure the frontend

Copy \`.env.example\` to \`.env.local\` and fill in the public project URL and publishable key:

\`\`\`env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_PUBLIC_KEY
\`\`\`

The publishable key is intended for browser use. Never use \`sb_secret\`, \`service_role\`, or a database password in a \`VITE_\` variable.

### 6. Run locally

\`\`\`sh
npm install
npm run dev
\`\`\`

## GitHub Pages

The included workflow builds the site for the repository URL:

\`https://henry-cee.github.io/software-engineering-list/\`

In GitHub, open Settings → Pages and select **GitHub Actions** as the deployment source. The workflow then publishes on pushes to \`main\`.

The control-room path will be:

\`https://henry-cee.github.io/software-engineering-list/control-room\`

The student edit page will be:

\`https://henry-cee.github.io/software-engineering-list/student/edit\`

If a custom domain is connected to the repository, set the workflow's \`VITE_BASE_PATH\` to \`/\` and update the manifest start URL and scope to \`/\`.

## Student privacy notes

- Students do not create accounts or provide email addresses.
- The private edit code is the only student-side credential. Students should save it somewhere private.
- The code is shown once after a successful registration. If it is lost, the student cannot retrieve the record through the public site; an administrator will need to verify the student's identity and help them.
- Do not send edit codes to other people. Anyone holding a valid code can update that one record.

## Important deployment note

The GitHub repository contains the application source and deployment workflow. A live site requires the GitHub Pages deployment source to be enabled and a dedicated Supabase project to be configured with the migration, Edge Function and secrets above.