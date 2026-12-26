# AI Agentiex Clinic Dashboard

Admin dashboard for an AI-powered clinic voice-agent system — read calls, manage appointments, and see activity from a single interface.

This is the frontend companion to the [clinic voice-agent backend](https://github.com/sultan-aiagentiex/clinic-voice-agent) (FastAPI + Dialogflow CX + Twilio + Supabase), which handles inbound patient calls, books appointments, and writes everything to the shared Supabase database that this dashboard reads from.

All data shown in the screenshots is fictional.

## Screenshots

| Overview | Appointments calendar |
|---|---|
| ![Overview with today's appointments, urgent items and call counts](docs/screenshots/overview.png) | ![Weekly appointment calendar](docs/screenshots/calendar.png) |

| Reschedule flow | Call details |
|---|---|
| ![Reschedule window showing only the dentist's working days and hours](docs/screenshots/calendar-reschedule.png) | ![Call transcript panel](docs/screenshots/calls-drawer.png) |

| Settings | Sign in |
|---|---|
| ![Clinic profile settings](docs/screenshots/settings.png) | ![Sign-in page](docs/screenshots/login.png) |

## Features

- **Overview** — today's appointments, emergencies and callers who asked for staff, and recent activity
- **Calls** — searchable call log with outcomes and full transcripts
- **Appointments** — list and drag-and-drop weekly calendar, with search and filters
- **Rescheduling** — offers only times when the dentist works, and checks for conflicts again before saving
- **Analytics** — call and appointment counts over 7 days, 30 days or 12 weeks
- **Settings** — clinic details and phone assistant preferences (saved, but not yet read by the voice agent)
- **Live data** — every number comes from the database, and open pages refresh every minute
- **English and French**, dark and light mode, responsive from phone to wide screen

## Tech stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript + Vite |
| UI | shadcn/ui, Tailwind CSS, IBM Plex |
| Data | TanStack Query, Supabase JS client |
| Charts | Recharts |
| Calendar | dnd-kit (drag-and-drop rescheduling) |
| i18n | i18next (EN/FR) |
| Hosting | Firebase Hosting |

## Getting started

Create a `.env` in the project root:

```sh
VITE_SUPABASE_URL="https://<project-ref>.supabase.co"
VITE_SUPABASE_PROJECT_ID="<project-ref>"
VITE_SUPABASE_PUBLISHABLE_KEY="<publishable-key>"
```

Then install and start it:

```sh
npm install
npm run dev
```

To set up the database, run the files in `supabase/migrations/` in order in a new
Supabase project, then `supabase/seed.sql` for fictional sample data. Turn off public
sign-ups and add dashboard users by hand: every signed-in user can see all records.

Other scripts: `npm test`, `npm run lint`, `npm run build` (production build), `npm run preview`.

## Project structure

```
src/
├── pages/          # Overview, Calls, Appointments, Analytics, Settings
├── components/     # feature components, plus shadcn/ui primitives in ui/
├── hooks/          # data hooks (calls, appointments, dentists, working hours, settings)
├── i18n/           # i18next config + EN/FR locales
├── integrations/   # Supabase client
├── schemas/        # zod validation schemas
└── lib/            # clinic time, working hours, statistics, formatting
```

## Documentation

- [Architecture overview](docs/architecture.md) — stack, structure, data flow, key decisions
- [UX design docs](docs/ux/) — jobs-to-be-done, user journeys, and user flows with implementation status
- [Database schema](DATABASE_SCHEMA.md) — tables, relationships, RLS policies

## License

© 2026 AI Agentiex. All rights reserved.
