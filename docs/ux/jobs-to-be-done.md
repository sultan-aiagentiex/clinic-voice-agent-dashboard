# Jobs to Be Done

Design targets for the dashboard. These statements drove the UI and
information architecture; the status of each supporting feature is tracked in
[user-flows.md](user-flows.md).

## Job statements

- When running the front desk during busy hours, I want to quickly review and
  confirm AI-booked appointments, so I can keep the schedule accurate and
  reduce no-shows.
- When reviewing call logs and escalations throughout the day, I want to
  identify urgent cases and follow up efficiently, so I can prevent missed
  emergencies and maintain service quality.
- When managing today's schedule, I want to view and adjust appointments in
  simple list and calendar views, so I can handle last-minute changes and
  emergencies without confusion.

## Users & context

- **Primary roles:** Clinic Owner/Manager, Receptionist/Front Desk,
  Operations/Admin (clinicians consume data only)
- **Skill level:** beginner to intermediate
- **Device:** desktop primary, some tablet
- **Usage context:** busy front desk; real-time monitoring plus end-of-day
  review

## Desired outcomes

- **Speed** — confirm AI bookings and triage escalations in under 2 clicks
- **Clarity** — consistent table patterns, clear actions, minimal cognitive
  load
- **Reliability** — no missed escalations; accurate, up-to-date schedule
- **Confidence** — plain-language labels and tooltips explaining metrics and
  actions

## Success metrics (targets)

- Time-to-confirm an appointment under 30 seconds
- Escalations triaged within 5 minutes
- Unified table behaviors across Calls and Appointments ✓ (shipped)
- Keyboard navigability across core flows (largely in place; full audit
  pending)
