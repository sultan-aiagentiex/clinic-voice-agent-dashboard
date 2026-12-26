# Architecture Overview

This document describes the structure, data flow, and key technical decisions of the AI Agentiex Clinic Dashboard.

## Tech stack

| Concern | Technology |
|---|---|
| Core | React 18, TypeScript, Vite (SWC) |
| UI | shadcn/ui (Radix primitives), Tailwind CSS, Lucide icons |
| Server state | TanStack React Query |
| Backend | Supabase (PostgreSQL + Row Level Security) |
| Routing | React Router v7 |
| Validation | Zod |
| Charts | Recharts |
| Drag & drop | dnd-kit |
| i18n | i18next + react-i18next (EN/FR) |
| Theming | next-themes (class-based dark mode) |
| Dates | date-fns, react-day-picker, `Intl` for the clinic time zone |
| Fonts | IBM Plex Sans and Mono, self-hosted |

## Directory structure

```
src/
├── components/
│   ├── ui/              # shadcn/ui primitives
│   ├── page.tsx         # Shared page pieces (header, panel, stat card, empty state)
│   └── *.tsx            # Feature components (CalendarView, CallSheet,
│                        #   AppointmentRescheduleModal, charts, Layout, AuthGuard)
├── pages/               # Route components (Overview, Calls, Appointments,
│                        #   Analytics, Settings, Login, NotFound)
├── hooks/               # useCalls, useAppointments, useDoctors,
│                        #   useWorkingHours, useClinicSettings, ...
├── integrations/
│   └── supabase/        # Typed Supabase client + generated DB types
├── i18n/                # i18next config + en.json / fr.json locales
├── schemas/             # Zod validation schemas
├── types/               # Shared TypeScript types
└── lib/                 # clinicTime, workingHours, slots, stats, format, fetchAll
```

## Application composition

Everything renders inside a single provider stack defined in `App.tsx`:

```
QueryClientProvider          server-state cache
└── ThemeProvider            light/dark via class on <html>
    └── TooltipProvider
        └── BrowserRouter
            ├── /login
            └── AuthGuard    redirects to /login without a session
                └── Layout   sidebar + header shared by all routes
                    └── Routes   /, /calls, /appointments, /analytics,
                                 /settings, * (404)
```

Pages load data through hooks, hold their own filter state, and pass props to
presentational components. Calculations that need no React, such as time zones,
working hours and statistics, are plain functions in `lib/`.

## Data layer

The Supabase client (`src/integrations/supabase/client.ts`) is created once
with the project URL and publishable key from Vite env vars, and typed against
generated database types, so every query is checked end to end.

Every page reads through React Query hooks:

```
Component → useCalls → fetchAll → supabase.from('calls')
                                    .select('*, patients(first_name, last_name)')
          → transform rows → filtered and counted by the page
```

- `fetchAll` reads in pages, because Supabase returns at most 1,000 rows per
  request. Counts stay correct for larger clinics.
- Calls and appointments refetch every minute, so a booking made by the voice
  agent appears without a reload.
- Overview and Analytics count from the same data as the lists. When loading
  fails they show an error, never a zero.

**Rescheduling** follows the same rules as the voice agent
(`lib/workingHours.ts`): a dentist works the hours in `doctor_availability` for
that weekday, and an entry in `doctor_exceptions` blocks the whole day. The
mutation checks for overlapping visits again just before saving. The database
also refuses overlapping visits (`appointments_no_overlap`), so two bookings made
at the same instant can't both succeed.

**Times** are stored in UTC and always shown in the clinic's time zone
(`lib/clinicTime.ts`), whatever the browser's own zone is.

**Settings** reads and updates the single `clinic_settings` row, validated
through a Zod schema. The voice agent does not read these values yet.

Database tables: `patients`, `doctors`, `appointments`, `calls`,
`clinic_settings`, `doctor_availability`, `doctor_exceptions` — see
[DATABASE_SCHEMA.md](../DATABASE_SCHEMA.md) for full definitions.

## Internationalization

`i18next` is initialized in `src/i18n/config.ts` with browser language
detection and English fallback. All user-facing strings (including
aria-labels) go through `useTranslation()`; the English
and French locale files share the same keys. The header language switcher calls
`i18n.changeLanguage()` and the UI re-renders in place.

## Theming

Colors are defined as HSL CSS variables in `index.css` and consumed through
Tailwind semantic tokens (`bg-background`, `text-muted-foreground`, ...).
Dark mode is class-based: `next-themes` toggles the `dark` class on the root
element and the variable values swap. Component variants are managed with
`class-variance-authority`. Colour carries meaning only: green for
confirmed, amber for needs a look, red for urgent or missed. Animations are
turned off for users who prefer reduced motion.

## Key decisions

- **shadcn/ui over a packaged component library** — components are owned in
  the repo, customized via CSS variables, with Radix accessibility for free.
- **React Query for server state** — caching, refetching, and loading/error
  states without hand-rolled effect plumbing in the data-heavy pages.
- **Supabase over a custom API layer** — instant PostgreSQL with RLS,
  built-in auth and generated TypeScript types.
- **Tailwind + design tokens** — one design system, purged CSS, and
  dark mode that costs one class toggle.
- **Flat routing** — one level of routes; the Layout wrapper owns all
  chrome so pages stay focused on content.

## Environment & scripts

```sh
VITE_SUPABASE_URL=...               # Supabase project URL
VITE_SUPABASE_PROJECT_ID=...        # Supabase project ref
VITE_SUPABASE_PUBLISHABLE_KEY=...   # public client key
```

| Script | Purpose |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Production build |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |
