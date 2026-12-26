# User Flows

The three core flows the dashboard is designed around. Each step carries an
honest status: **implemented** (working in the app today), **partial**
(UI exists but not fully wired), or **designed** (planned, not built).

## Flow A — Handle what needs attention

**Entry:** Overview → Actions required

| Step | Status |
|---|---|
| List of upcoming emergencies and callers who asked for staff | Partial — works from live data, but the voice agent does not yet record when a caller asks for staff |
| Call the patient, reschedule, or read the call from the list | Implemented |
| Filter appointments by status | Implemented |
| Confirm a pending appointment from the dashboard | Designed |

**Exit:** patient called or appointment moved.

## Flow B — Escalation triage (Calls)

**Entry:** Calls → outcome filter: Asked for staff

| Step | Status |
|---|---|
| Filter call log by outcome | Implemented |
| Outcome, duration, and transcript in a side panel | Implemented |
| Phone link to call back from the side panel | Implemented |
| Assign / mark-resolved actions | Designed |

**Exit:** call reviewed and patient called back.

## Flow C — Manage today's schedule

**Entry:** Appointments → calendar view

| Step | Status |
|---|---|
| Table view with essential columns + weekly calendar view | Implemented |
| Drag-to-reschedule with confirmation modal | Implemented (dnd-kit) |
| Only the dentist's working days and hours are offered | Implemented |
| Inline status badges (Confirmed / Pending / Emergency) | Implemented |
| "Today" button in the calendar | Implemented |
| Undo after reschedule | Designed |

**Exit:** updated schedule, changes reflected immediately.

## Design principles

1. **Progressive disclosure** — surface the priority queue first; reveal
   detail on demand
2. **Consistent patterns** — one table style, unified hover/actions, shared
   filter components
3. **Minimal cognitive load** — fewer visible controls; clear primary vs.
   secondary actions
4. **Toned-down motion** — little animation, and none when the user prefers
   reduced motion
5. **Plain language** — simple labels, and notes that explain each number

## Accessibility requirements

Targets the app is built against; coverage is partial and improving.

- **Keyboard:** all interactive elements reachable via Tab in logical order;
  Enter/Space activates, Escape closes modals — largely implemented
- **Screen readers:** descriptive labels on inputs and controls — partial
  (labels are translated, and charts have a table of their numbers; not yet
  tested with a screen reader)
- **Visual:** WCAG AA contrast, 44px touch targets, never color alone —
  followed by the design system; not yet formally audited
- **Motion:** respects `prefers-reduced-motion` — implemented
