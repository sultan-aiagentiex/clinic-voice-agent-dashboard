-- The voice agent saves each call as 'inbound' / 'completed', which the first version
-- of this table refused.
ALTER TABLE public.calls DROP CONSTRAINT IF EXISTS calls_call_type_check;
ALTER TABLE public.calls ADD CONSTRAINT calls_call_type_check
  CHECK (call_type IN ('inbound', 'New Patient', 'Existing Patient', 'Emergency', 'Insurance Query', 'Follow-up'));

ALTER TABLE public.calls DROP CONSTRAINT IF EXISTS calls_outcome_check;
ALTER TABLE public.calls ADD CONSTRAINT calls_outcome_check
  CHECK (outcome IN ('completed', 'Booked', 'Info Provided', 'Escalated'));
