-- Stop two scheduled visits for the same doctor from overlapping.
-- The voice agent and the dashboard both check before saving, but two people booking
-- in the same instant can both pass that check. Only the database can rule it out.
-- A conflict fails with error 23P01, which both apps report as "time taken".
--
-- This fails without changing anything if overlapping visits already exist.

BEGIN;

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

-- Times are compared in UTC because an index needs an expression that never depends
-- on a session's time zone. "[)" lets one visit start when the previous one ends.
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_no_overlap EXCLUDE USING gist (
    doctor_id WITH =,
    tsrange(
      appointment_datetime AT TIME ZONE 'UTC',
      (appointment_datetime AT TIME ZONE 'UTC') + make_interval(mins => COALESCE(duration_minutes, 30)),
      '[)'
    ) WITH &&
  ) WHERE (status = 'scheduled');

COMMIT;
