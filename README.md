# Cycle Works

Cycle Works is a scheduling app for bicycle repair shops. It connects to Lightspeed Retail to bring work orders into a shared calendar, helping the front desk and workshop plan repairs around the mechanics working that day.

**[Visit Cycle Works](https://urbane-calender.vercel.app/)**

## Why I built it

Before working in tech, I co-owned a bike shop. The workshop software I used could track work orders, but it was missing a way to schedule those repairs into each mechanic’s day. Knowing what needed fixing was only part of the problem: we also needed to know who had time to do it and where it fit alongside the rest of the day’s work.

After my contract at AgencyAnalytics wrapped up, I built Cycle Works to fill that gap. It brings work orders into a calendar where staff can assign repairs to mechanics, plan their day, and adjust the schedule as things change.

A shop in Toronto is using Cycle Works now. Working with them has been my favourite part of the project: seeing how the app fits into their day and hearing where they still get stuck helps me decide what to build next.

## Features

- **Drag-and-drop scheduling:** Assign repairs to mechanics and move them as plans change.
- **Shared calendar:** See jobs by mechanic, time, and duration, with schedule changes updating in real time.
- **Unscheduled work:** Keep waiting repairs visible until there is room in the schedule.
- **Lightspeed integration:** Connect a shop's Lightspeed Retail account through OAuth and import work orders.
- **Multiple shops, one login:** Switch between shops with a separate role for each membership.
- **Team management:** Invite staff by email and manage shop memberships and roles.

## Tech stack

| Area | Tools |
| --- | --- |
| Application | Next.js 16 App Router, React 19, TypeScript |
| UI | Tailwind CSS, shadcn/ui, Radix UI, Lucide icons |
| Scheduling interactions | dnd-kit |
| Database | PostgreSQL through Supabase, row-level security |
| Authentication and live updates | Supabase Auth, `@supabase/ssr`, Supabase Realtime |
| Integrations | Lightspeed Retail API, Resend |
| Testing | Vitest, React Testing Library |
| Deployment and monitoring | Vercel, Sentry |

## Technical decisions and lessons learned

### Shop memberships and data isolation

I wanted more hands-on experience with PostgreSQL, so I designed the database to support multiple shops. A person can manage one shop and work as a mechanic at another using the same login. Their role belongs to their shop membership rather than their user account.

PostgreSQL row-level security controls access to shop data, including work orders and schedules. The app uses the active shop to select the working context, with membership and role checks enforcing access at the database level.

### A shared schedule

The calendar uses Supabase Realtime subscriptions so schedule changes reach other people working in the same shop. Collaborative scheduling mutations live in the client database layer, while auth-critical operations such as invitations and membership changes go through Server Actions. Reusable server-side reads live in a separate data layer.

### Building with AI

I built a lightweight AI harness around the coding agent to help it stay on track as the project grew. It combines repository instructions, architecture rules, and focused skills that describe how to approach recurring tasks.

The repository instructions explain the app and its core conventions. More detailed rules cover decisions such as where database reads and mutations belong, how shop isolation works, and how to test changes. Skills provide repeatable workflows for tasks such as switching development environments and preparing pull requests.

This gives the agent a written reference for the decisions I have already made, so I do not have to explain them again in every session. It helps keep changes aligned with the existing architecture and reduces the chance of the agent introducing a different pattern for the same problem. I still review the changes and use tests to check the result.

### Learning from a working shop

Using the app in a real workshop gives me feedback that I would miss building alone. The next useful change comes from watching how staff schedule repairs and listening to what slows them down.

## Run locally

You'll need Node.js with npm. Running the database locally also requires Docker and the Supabase CLI.

```bash
git clone git@github.com:David-McCaig/urbane-calender.git
cd urbane-calender
npm install
cp .env.example .env.local
```

The repository retains its original name, `urbane-calender`; the app is called Cycle Works.

### Environment variables

Use [.env.example](.env.example) as the reference for configuration.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public app origin, without a trailing slash |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY` | Supabase public client key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for bootstrap operations |
| `RESEND_API_KEY` | Invitation emails through Resend |
| `LIGHTSPEED_CLIENT_ID` | Lightspeed OAuth application ID |
| `LIGHTSPEED_CLIENT_SECRET` | Server-only Lightspeed OAuth secret |
| `SENTRY_AUTH_TOKEN` | Sentry build and release tooling |

Keep secrets in the ignored environment files. The service-role key and Lightspeed client secret must stay server-side.

### Local database

With Docker running:

```bash
npm run env:local
npm run dev
```

`env:local` starts local Supabase if needed and writes its connection settings to `.env.development.local`. Those settings override `.env.local` during development. Local Supabase applies the repository's migrations and seed data on initial startup.

The development script enables HTTPS. Open [https://localhost:3000](https://localhost:3000), or the address printed by Next.js. When testing authentication or Lightspeed OAuth locally, configure the relevant redirect URLs for that origin; the Lightspeed callback is `/auth/callback`.

To use a hosted Supabase project instead, fill in its connection settings in `.env.local`, apply the migrations to your intended project, and remove the local override with `npm run env:prod`. Restart the development server after switching environments.

### Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server with Turbopack and HTTPS |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run env:local` | Start/select local Supabase and write local overrides |
| `npm run env:prod` | Remove local overrides and use `.env.local` |
| `npm run db:reset` | Recreate the local database, apply migrations, and load seed data; deletes existing local data |
| `npm run db:push` | Apply migrations to the linked Supabase project |
