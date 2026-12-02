# D’THIRD BAUTISTA — Portfolio

An editorial portfolio for **D’Third Bautista**, award-winning Filipino videographer and filmmaker specializing in wedding stories and tourism films across Palawan and beyond. Built with the Next.js App Router and deployed on Cloudflare Workers.

## Run locally

```sh
npm install
npm run dev
```

Open `http://localhost:3000` to work on the public UI. Use `npm run preview` for portal access and inquiry submissions with the security binding. To build and run a production build:

```sh
npm run build
npm start
```

## Features & Architecture

- **Editorial Homepage (`/`)**:
  - Full-viewport cinematic hero featuring D'Third's portrait, grand typography, and clear calls-to-action.
  - Honors & Awards ribbon highlighting his 4 major tourism video and production championships.
  - Selected works showcase with category filtering (All, Weddings, Tourism, Destinations).
  - Interactive photography collection modal (`WorkGallery`) with 10 high-resolution wedding photos, keyboard arrow navigation (`←` / `→`), and photo counter.
  - Cinema video player modal (`WorkVideo`) supporting YouTube, Vimeo, and Google Drive previews.
  - Destination series spotlight on Coron, Busuanga, and Palawan coastal cinema.
  - Filmmaker philosophy and behind-the-lens story.
  - High-converting inquiry form with project-type selector, direct channel links (Messenger, Instagram, Email), and one-click email copying.
  - Responsive header with sculpted chrome monogram, active links, and mobile slide-down menu.
  - Comprehensive footer with social channels, legal links, and Palawan location attribution.
- **Accolades & Why Choose D'Third (`/credentials`)**:
  - Dedicated credentials archive presenting festival championships (Baragatan 2026, Miss Multicultural International 2026, Malagnang 2026, Busuanga 2025).
  - Four key client differentiators and direct portfolio access.
- **Legal & Utilities**:
  - `/terms`, `/privacy`, `/cookies`, custom branded 404 (`/_not-found`), and offline detection (`NetworkStatus`).
  - Search engine optimization with App Router `robots.txt`, `sitemap.xml`, and schema.org `WebSite` & `Person` structured data.

## Environment Configuration

Configure these environment variables in `.env` locally or in your deployment provider settings:

```sh
NEXT_PUBLIC_SITE_URL=https://your-domain.com
NEXT_PUBLIC_CONTACT_EMAIL=dthird.capture@gmail.com
PORTAL_OWNER_ID=owner-auth-user-uuid
SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
PORTAL_SESSION_SECRET=at-least-32-random-characters
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=server-only-service-role-key
GMAIL_CLIENT_ID=your-google-oauth-client-id
GMAIL_CLIENT_SECRET=your-google-oauth-client-secret
GMAIL_REFRESH_TOKEN=your-google-oauth-refresh-token
GMAIL_SENDER=studio@example.com
```

### Booking dashboard setup

1. Run `supabase/migrations/20261110_booking_dashboard.sql` in the Supabase SQL editor. This creates the booking and portfolio tables, grants the server-side `service_role` the required table access, and creates the public-read `portfolio-media` storage bucket. If the migration was already run, run it again to apply the grants.
2. Set the server-only values above in `.env` and in the deployment provider's secret settings. Never prefix Supabase service-role or Gmail credentials with `NEXT_PUBLIC_`.
3. Configure Google OAuth for the Gmail API with the `gmail.send` scope and a refresh token. The app uses Google's HTTPS Gmail API (rather than raw SMTP) so it can send from the Cloudflare Worker runtime.
4. The dashboard sends a client email only when a booking's status changes to **Confirmed** (or an owner explicitly creates a booking as confirmed). Other saves and unchanged statuses do not send email. Delivery success or failure is shown in the dashboard.
5. Uploaded project photos and video thumbnails are resized and converted to WebP in the browser, then stored in Supabase Storage. Video entries also need a Google Drive URL and are published under Work, Destinations, or Archive.
6. On the first owner login, the dashboard offers to copy any browser-local bookings from the previous portal into Supabase. This is explicit and non-destructive; imported bookings do not send confirmation emails.

## Deploy to Cloudflare Workers

This project uses `@opennextjs/cloudflare`. In Cloudflare Workers settings:

```sh
# Build command
npm run build:cloudflare

# Deploy command
npx wrangler deploy
```

## Owner access and rollout

Use Cloudflare Worker preview for local security testing (`npm run preview`). The protected routes require the PortalSecurity Durable Object binding. Use an isolated Supabase project and test Gmail configuration for preview.

1. In Supabase Authentication, disable new user signups, enable email/password and TOTP enrollment and verification, and invite or create the owner. Complete password setup. Enable the Auth service's rate limits for password and MFA verification as a second layer. The Worker applies its own IP and session limits.
2. On the owner's trusted Windows machine run scripts/enroll-owner.ps1 in a private PowerShell session. Enter the project URL, publishable key, owner credentials and authenticator code. The script displays a setup key for manual entry. Close the terminal afterwards. If a verified TOTP already exists, use that authenticator and copy the user's UUID from Supabase Authentication.
3. `wrangler.jsonc` supplies this site's `PORTAL_OWNER_ID`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` as Worker variables. When changing projects or owners, update the corresponding values together. Use the project's publishable key from Settings → API Keys. Store `PORTAL_SESSION_SECRET` (at least 32 random characters) and the service-role key as Worker secrets. Apply both SQL migrations in order. Check that an anonymous key and a normal signed-in user's token cannot read bookings or modify media. Published storage objects remain readable.
4. Test the preview login, authenticator, dashboard, logout and booking inquiry. Deploy the Worker with its SQLite Durable Object migration only after preview verification. The old access key and cookie cease to authenticate with this release. Monitor Worker logs for rate_limit and limiter_unavailable events.
5. For a lost authenticator, verify the owner's identity outside the website. An authorized Supabase administrator must remove the lost factor, reset the owner's password and repeat enrollment. Rotate PORTAL_SESSION_SECRET in Cloudflare to invalidate previous portal sessions immediately. This also resets throttle buckets.
