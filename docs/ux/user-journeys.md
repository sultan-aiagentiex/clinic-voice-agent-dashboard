# User Journeys

Two personas drive the dashboard's design. Pain points marked **(addressed)**
have shipped solutions; **(open)** items are known gaps with planned
directions. Feature-level status lives in [user-flows.md](user-flows.md).

---

## Journey 1 — Front-desk operations

- **Who:** Receptionist / front-desk staff
- **Goal:** keep the schedule accurate, triage escalations, handle emergencies
- **Context:** busy desk with continuous calls; quick actions needed

### Start of shift
**Doing:** open dashboard, scan Overview for key stats.
**Thinking:** "What needs attention right now?"

- Actions required lists emergencies and callers who asked for staff
  **(addressed — the voice agent does not yet record staff requests)**
- Overview numbers come from live data **(addressed)**

### Identify work
**Doing:** open Calls/Appointments, apply quick filters.
**Thinking:** "Show only escalations and pending confirmations."

- Search and filters on both pages **(addressed)**
- Outcome filter on Calls **(addressed)**

### Resolve items
**Doing:** confirm bookings, follow up escalations, reschedule in the
calendar.
**Thinking:** "Can I do this in one place without jumping around?"

- Drag-to-reschedule calendar with confirmation **(addressed)**
- Phone link to call the patient back **(addressed)**
- Status updates and assigning escalations **(open — designed)**

### Wrap-up
**Doing:** review completed actions, check Analytics for trends.
**Success looks like:** all urgent escalations handled, pending queue cleared.

---

## Journey 2 — Owner/manager review

- **Who:** Clinic owner or manager
- **Goal:** understand how busy the clinic is and how the AI agent is doing
- **Context:** daily/weekly review, not in the operational weeds

### At a glance
**Doing:** open Overview, scan key stats.

- Stat cards compared with the previous 30 days, from live data **(addressed)**

### Dig in
**Doing:** open Analytics, choose a period, read the charts.

- Charts for calls, call times, appointment status and dentists **(addressed)**

### Adjust
**Doing:** tune Settings (auto-confirm, escalation threshold, greeting).

- One Settings page with clear sections and explicit save **(addressed)**
- The voice agent uses the saved settings **(open)**
