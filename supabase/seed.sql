-- Demo seed data for the clinic dashboard.
-- All names, phone numbers, and transcripts are fictional (555 numbers only).
-- Dates follow the day the file is run, and times are the clinic's (America/Toronto).
-- Idempotent: safe to run on a database that already contains part of this set.

-- ---------------------------------------------------------------------------
-- Date helpers (temporary: they disappear when the connection closes)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION pg_temp.clinic_time(day date, clock time) RETURNS timestamptz
LANGUAGE sql AS $$ SELECT (day + clock) AT TIME ZONE 'America/Toronto' $$;

-- 0 is today, or Monday on a weekend. 1 is the working day after it, -1 the one before.
CREATE OR REPLACE FUNCTION pg_temp.working_day(n int) RETURNS date
LANGUAGE sql AS $$
  WITH today AS (SELECT (now() AT TIME ZONE 'America/Toronto')::date AS day),
  days AS (
    SELECT today.day + i AS day, i >= 0 AS is_upcoming
    FROM today, generate_series(-30, 30) AS i
    WHERE extract(isodow FROM today.day + i) < 6
  )
  SELECT day FROM days WHERE is_upcoming = (n >= 0)
  ORDER BY abs(day - (SELECT today.day FROM today))
  LIMIT 1 OFFSET CASE WHEN n >= 0 THEN n ELSE -n - 1 END
$$;

-- ---------------------------------------------------------------------------
-- Patients
-- ---------------------------------------------------------------------------
INSERT INTO patients (id, first_name, last_name, phone, email) VALUES
('c4674c98-c172-4f87-a009-5af0168adb1a', 'John', 'Smith', '+1-555-1001', 'john.smith@email.com'),
('67d7e97b-943f-451e-8d44-6cc702c83706', 'Emma', 'Brown', '+1-555-1002', 'emma.brown@email.com'),
('bcea7b35-3799-47a5-b70a-d19e032feac2', 'Robert', 'Davis', '+1-555-1003', 'robert.davis@email.com'),
('e3af6b29-cfa9-4333-abd0-baad31ac950e', 'Maria', 'Garcia', '+1-555-1004', 'maria.garcia@email.com'),
('295f8eaf-3495-444b-a3fb-a8abfa4d87f0', 'James', 'Wilson', '+1-555-1005', 'james.wilson@email.com'),
('f74cc7e9-9af9-4a37-8334-d1239f1d3091', 'Linda', 'Martinez', '+1-555-1006', 'linda.martinez@email.com'),
('67e2e05a-3375-4274-8e7f-8461a6f99237', 'William', 'Anderson', '+1-555-1007', 'william.anderson@email.com'),
('1a0b1427-68b5-4270-b2b1-f3ffdd8470b8', 'Patricia', 'Taylor', '+1-555-1008', 'patricia.taylor@email.com'),
('83916478-48ca-40d6-a9a0-c13b97e5649d', 'Christopher', 'Thomas', '+1-555-1009', 'christopher.thomas@email.com'),
('1e36e5fd-b393-4a2a-aca1-c3058ac05494', 'Jennifer', 'Moore', '+1-555-1010', 'jennifer.moore@email.com'),
('aaaa1011-0000-4000-8000-000000001011', 'Olivia', 'Bennett', '+1-555-1011', 'olivia.bennett@email.com'),
('aaaa1012-0000-4000-8000-000000001012', 'Daniel', 'Foster', '+1-555-1012', 'daniel.foster@email.com'),
('aaaa1013-0000-4000-8000-000000001013', 'Sophie', 'Tremblay', '+1-555-1013', 'sophie.tremblay@email.com'),
('aaaa1014-0000-4000-8000-000000001014', 'Marcus', 'Reid', '+1-555-1014', 'marcus.reid@email.com'),
('aaaa1015-0000-4000-8000-000000001015', 'Hannah', 'Cole', '+1-555-1015', NULL),
('aaaa1016-0000-4000-8000-000000001016', 'Lucas', 'Nguyen', '+1-555-1016', 'lucas.nguyen@email.com')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Doctors
-- ---------------------------------------------------------------------------
-- The first migration adds three of these doctors with random ids. Replace them, unless
-- someone has already booked with them, so the appointments below find the right doctor.
DELETE FROM doctors
WHERE email IN ('dr.smith@clinic.com', 'dr.jones@clinic.com', 'dr.brown@clinic.com')
  AND id NOT IN (
    '7c91dc31-dd6d-4388-b13f-2b337a143325',
    '7b36d4aa-3de0-4139-977f-37e51c9f5275',
    'f3711012-c701-4cf5-a470-1393209c8edf'
  )
  AND NOT EXISTS (SELECT 1 FROM appointments WHERE appointments.doctor_id = doctors.id);

INSERT INTO doctors (id, first_name, last_name, specialization, email, phone, status) VALUES
('7c91dc31-dd6d-4388-b13f-2b337a143325', 'John', 'Smith', 'General Dentistry', 'dr.smith@clinic.com', '+1-555-0106', 'active'),
('7b36d4aa-3de0-4139-977f-37e51c9f5275', 'Sarah', 'Jones', 'Pediatric Dentistry', 'dr.jones@clinic.com', '+1-555-0107', 'active'),
('f3711012-c701-4cf5-a470-1393209c8edf', 'Michael', 'Brown', 'Oral Surgery', 'dr.brown@clinic.com', '+1-555-0108', 'active'),
('524c4b5a-722f-4444-8feb-ccbe23967ea9', 'Sarah', 'Johnson', 'General Dentistry', 'sarah.johnson@dentalcare.com', '+1-555-0101', 'active'),
('d7a3f7fd-d3aa-461e-b936-d382e4c89f68', 'Michael', 'Chen', 'Orthodontics', 'michael.chen@dentalcare.com', '+1-555-0102', 'active'),
('ff593e7c-8e35-4d2b-9f6a-9ff0db28ae1a', 'Emily', 'Rodriguez', 'Endodontics', 'emily.rodriguez@dentalcare.com', '+1-555-0103', 'active'),
('01a685aa-2a0e-4e32-bfe7-f67de9b1ec89', 'David', 'Kim', 'Periodontics', 'david.kim@dentalcare.com', '+1-555-0104', 'active'),
('2eca10eb-73d3-4adf-bc3b-872abf8827a6', 'Jessica', 'Williams', 'Pediatric Dentistry', 'jessica.williams@dentalcare.com', '+1-555-0105', 'active')
ON CONFLICT (id) DO NOTHING;

-- Monday to Friday, 8 AM to 6 PM, for every doctor who has no working hours yet.
-- Without working hours, no appointment can be booked or moved.
INSERT INTO doctor_availability (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes)
SELECT doctors.id, weekday, '08:00', '18:00', 30
FROM doctors CROSS JOIN generate_series(1, 5) AS weekday
WHERE NOT EXISTS (SELECT 1 FROM doctor_availability WHERE doctor_availability.doctor_id = doctors.id);

-- ---------------------------------------------------------------------------
-- Clinic settings
-- ---------------------------------------------------------------------------
INSERT INTO clinic_settings (id, clinic_name, address, phone_number, opening_hours, auto_confirm, call_recording, escalation_threshold, call_greeting) VALUES
('faf35356-3435-46ed-8d0c-2e35cac70e97', 'Bright Smile Dental Clinic', E'123 Example Street\nMontreal, QC H2X 1Y4', '(514) 555-0100', E'Mon-Fri: 8:00 AM - 6:00 PM\nSaturday: 9:00 AM - 3:00 PM\nSunday: Closed', true, true, 2, 'Thanks for calling Bright Smile Dental Clinic. How can I help you today?')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Calls (the newest ones are from yesterday)
-- ---------------------------------------------------------------------------
INSERT INTO calls (id, caller_name, call_type, date_time, duration, outcome, patient_id, transcript) VALUES
('cccc0001-0000-4000-8000-000000000001', 'Olivia Bennett', 'New Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 1, '14:05'), '4:12', 'Booked', 'aaaa1011-0000-4000-8000-000000001011',
E'Patient: Hi, I''m looking for a new dentist. Do you take new patients?\nAI: We do! I''d be happy to set up your first visit. May I have your name?\nPatient: Olivia Bennett.\nAI: Thank you, Olivia. We have an opening Friday at 10:30 AM or Monday at 2:00 PM.\nPatient: Friday works.\nAI: Perfect — you''re booked for Friday at 10:30 AM with Dr. Johnson. You''ll get a confirmation text shortly.'),
('cccc0002-0000-4000-8000-000000000002', 'Robert Davis', 'Existing Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 1, '13:22'), '2:48', 'Booked', 'bcea7b35-3799-47a5-b70a-d19e032feac2',
E'Patient: Hi, I need to book my six-month cleaning.\nAI: Of course, Robert. I can offer Tuesday at 9:00 AM or Wednesday at 3:30 PM.\nPatient: Tuesday morning, please.\nAI: Done — Tuesday at 9:00 AM with Dr. Johnson. See you then!'),
('cccc0003-0000-4000-8000-000000000003', '+1-555-1014', 'Emergency', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 1, '09:47'), '6:03', 'Escalated', 'aaaa1014-0000-4000-8000-000000001014',
E'Patient: I chipped a tooth this morning and it really hurts.\nAI: I''m sorry to hear that. On a scale of 1 to 10, how severe is the pain?\nPatient: About an 8. It''s throbbing.\nAI: Given the severity, I''m connecting you to our on-call staff right away. Please stay on the line.'),
('cccc0004-0000-4000-8000-000000000004', 'Jennifer Moore', 'Insurance Query', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 2, '16:31'), '3:27', 'Info Provided', '1e36e5fd-b393-4a2a-aca1-c3058ac05494',
E'Patient: Do you accept Delta Dental PPO?\nAI: Yes, we''re in-network with Delta Dental PPO. Standard cleanings are typically covered at 100%.\nPatient: Great, and what about crowns?\nAI: Crowns are usually covered at 50% after deductible, but I''d recommend confirming your specific plan. Anything else?\nPatient: No, that''s all I needed. Thanks!'),
('cccc0005-0000-4000-8000-000000000005', 'Daniel Foster', 'New Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 2, '11:14'), '5:01', 'Booked', 'aaaa1012-0000-4000-8000-000000001012',
E'Patient: Hi, my family just moved here and we need a dentist.\nAI: Welcome to the neighborhood! Would you like to book for yourself or the whole family?\nPatient: Just me for now.\nAI: We have Thursday at 1:00 PM available for a new-patient exam.\nPatient: Book it.\nAI: You''re all set for Thursday at 1:00 PM. We look forward to meeting you!'),
('cccc0006-0000-4000-8000-000000000006', 'Linda Martinez', 'Follow-up', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 2, '10:02'), '2:15', 'Booked', 'f74cc7e9-9af9-4a37-8334-d1239f1d3091',
E'Patient: Dr. Brown asked me to schedule a follow-up after my root canal.\nAI: Of course, Linda. Dr. Brown has Monday at 9:30 AM open.\nPatient: That works.\nAI: Booked — Monday at 9:30 AM. Take care!'),
('cccc0007-0000-4000-8000-000000000007', '+1-555-1015', 'New Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 3, '15:43'), '3:50', 'Booked', 'aaaa1015-0000-4000-8000-000000001015',
E'Patient: Hi, I''d like to come in for a checkup. I haven''t seen a dentist in a while.\nAI: No problem at all — we''ll take good care of you. May I have your name?\nPatient: Hannah Cole.\nAI: Thanks, Hannah. How about next Tuesday at 11:00 AM?\nPatient: Sounds good.\nAI: You''re booked. See you Tuesday!'),
('cccc0008-0000-4000-8000-000000000008', 'William Anderson', 'Existing Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 3, '14:18'), '1:58', 'Info Provided', '67e2e05a-3375-4274-8e7f-8461a6f99237',
E'Patient: What time do you close on Saturdays?\nAI: We''re open 9:00 AM to 3:00 PM on Saturdays.\nPatient: Perfect, thanks.\nAI: You''re welcome! Anything else I can help with?\nPatient: No, that''s it.'),
('cccc0009-0000-4000-8000-000000000009', 'Sophie Tremblay', 'New Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 3, '09:05'), '4:44', 'Booked', 'aaaa1013-0000-4000-8000-000000001013',
E'Patient: Bonjour, do you have French-speaking staff?\nAI: Bonjour! Yes, several of our team members speak French.\nPatient: Wonderful. I''d like to book a cleaning.\nAI: We have Wednesday at 2:30 PM available.\nPatient: Parfait, merci!\nAI: You''re booked for Wednesday at 2:30 PM. À bientôt!'),
('cccc0010-0000-4000-8000-000000000010', 'Maria Garcia', 'Emergency', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 4, '17:55'), '5:37', 'Escalated', 'e3af6b29-cfa9-4333-abd0-baad31ac950e',
E'Patient: My crown just came off and I''m in a lot of pain.\nAI: I''m sorry, Maria. Is there any bleeding or swelling?\nPatient: Some swelling, yes.\nAI: I''m escalating this to our on-call dentist immediately. They will call you back within 10 minutes.'),
('cccc0011-0000-4000-8000-000000000011', 'James Wilson', 'Existing Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 4, '13:40'), '2:29', 'Booked', '295f8eaf-3495-444b-a3fb-a8abfa4d87f0',
E'Patient: I need to reschedule my braces adjustment.\nAI: Sure, James. Your current slot is Thursday at 4:00 PM. I can move you to Friday at 10:00 AM.\nPatient: Friday is better.\nAI: Done — Friday at 10:00 AM with Dr. Chen.'),
('cccc0012-0000-4000-8000-000000000012', 'Patricia Taylor', 'Insurance Query', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 4, '10:26'), '4:08', 'Info Provided', '1a0b1427-68b5-4270-b2b1-f3ffdd8470b8',
E'Patient: I''m switching jobs and my insurance is changing to MetLife. Do you take it?\nAI: Yes, we accept MetLife dental plans. Once your new card arrives, just bring it to your next visit.\nPatient: Will my cleaning in July still be covered?\nAI: As long as your coverage is active on the appointment date, yes. Anything else?\nPatient: That''s everything, thank you.'),
('cccc0013-0000-4000-8000-000000000013', 'Lucas Nguyen', 'New Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 7, '16:12'), '3:33', 'Booked', 'aaaa1016-0000-4000-8000-000000001016',
E'Patient: Hi, I''d like to book a whitening consultation.\nAI: Happy to help! We have Monday at 3:00 PM or Tuesday at 5:00 PM.\nPatient: Tuesday at 5.\nAI: Booked — Tuesday at 5:00 PM with Dr. Rodriguez.'),
('cccc0014-0000-4000-8000-000000000014', 'Emma Brown', 'Follow-up', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 7, '11:50'), '2:04', 'Booked', '67d7e97b-943f-451e-8d44-6cc702c83706',
E'Patient: I need my periodontal follow-up scheduled.\nAI: Of course, Emma. Dr. Kim has next Thursday at 11:30 AM.\nPatient: Works for me.\nAI: You''re booked. See you then!'),
('cccc0015-0000-4000-8000-000000000015', 'John Smith', 'Existing Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 7, '09:31'), '1:47', 'Info Provided', 'c4674c98-c172-4f87-a009-5af0168adb1a',
E'Patient: Do I need to fast before my appointment tomorrow?\nAI: No fasting needed for a dental cleaning — just brush as usual.\nPatient: Great, thanks.\nAI: You''re welcome, John. See you tomorrow at 9:00 AM.'),
('cccc0016-0000-4000-8000-000000000016', 'Unknown Caller', 'Insurance Query', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 8, '15:09'), '2:51', 'Info Provided', NULL,
E'Caller: Hi, do you offer payment plans for implants?\nAI: Yes, we partner with CareCredit and also offer in-house plans for treatments over $1,000.\nCaller: What''s the typical monthly payment?\nAI: It depends on the treatment cost and term — our front desk can prepare a personalized quote. Would you like me to have someone call you?\nCaller: I''ll call back, thanks.'),
('cccc0017-0000-4000-8000-000000000017', 'Christopher Thomas', 'Emergency', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 8, '08:17'), '4:55', 'Escalated', '83916478-48ca-40d6-a9a0-c13b97e5649d',
E'Patient: I''ve had a terrible toothache all night, I couldn''t sleep.\nAI: I''m sorry, Christopher. Is there visible swelling in your face or jaw?\nPatient: Yes, my cheek is swollen.\nAI: Facial swelling needs prompt attention. I''m connecting you with our emergency line now.'),
('cccc0018-0000-4000-8000-000000000018', 'Olivia Bennett', 'Existing Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 9, '14:36'), '2:22', 'Booked', 'aaaa1011-0000-4000-8000-000000001011',
E'Patient: I''d like to add a fluoride treatment to my Friday appointment.\nAI: Done! I''ve added a fluoride treatment to your visit on Friday at 10:30 AM.\nPatient: Thanks!\nAI: My pleasure, Olivia.'),
('cccc0019-0000-4000-8000-000000000019', 'Daniel Foster', 'Insurance Query', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 10, '16:58'), '3:14', 'Info Provided', 'aaaa1012-0000-4000-8000-000000001012',
E'Patient: Quick question — is the new-patient exam covered by Cigna?\nAI: Most Cigna plans cover new-patient exams and X-rays at 100%. I''d still recommend verifying your specific plan.\nPatient: Okay, I''ll check. Thanks.'),
('cccc0020-0000-4000-8000-000000000020', 'Hannah Cole', 'Existing Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 10, '10:44'), '3:41', 'Booked', 'aaaa1015-0000-4000-8000-000000001015',
E'Patient: I think I need to come in sooner — my gums are bleeding when I brush.\nAI: Let''s get you seen earlier. I can move your Tuesday visit up to tomorrow at 1:30 PM.\nPatient: Yes please.\nAI: Done — tomorrow at 1:30 PM with Dr. Kim.'),
('cccc0021-0000-4000-8000-000000000021', 'Marcus Reid', 'Follow-up', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 11, '15:27'), '2:36', 'Booked', 'aaaa1014-0000-4000-8000-000000001014',
E'Patient: Following up after my emergency visit last week — they said to book a crown fitting.\nAI: Yes, I see the note, Marcus. Dr. Rodriguez has Thursday at 2:00 PM.\nPatient: Book it, thanks.\nAI: You''re booked for Thursday at 2:00 PM.'),
('cccc0022-0000-4000-8000-000000000022', 'Unknown Caller', 'New Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 14, '13:03'), '1:29', 'Info Provided', NULL,
E'Caller: Hi, how much is a standard cleaning without insurance?\nAI: A standard adult cleaning is $120, and new patients get the first exam and X-rays for $89.\nCaller: Good to know, I''ll think about it.\nAI: Of course! We''re here whenever you''re ready.'),
('cccc0023-0000-4000-8000-000000000023', 'Jennifer Moore', 'Existing Patient', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 15, '11:21'), '2:57', 'Booked', '1e36e5fd-b393-4a2a-aca1-c3058ac05494',
E'Patient: I need to book cleanings for me and my two kids.\nAI: Happy to help! Dr. Williams has back-to-back openings Saturday morning from 9:00 AM.\nPatient: Perfect.\nAI: All three appointments are booked for Saturday starting at 9:00 AM.'),
('cccc0024-0000-4000-8000-000000000024', 'Sophie Tremblay', 'Emergency', pg_temp.clinic_time((now() AT TIME ZONE 'America/Toronto')::date - 16, '19:38'), '5:12', 'Escalated', 'aaaa1013-0000-4000-8000-000000001013',
E'Patient: I bit into something hard and I think I cracked a molar.\nAI: That sounds painful. Are you able to chew on that side at all?\nPatient: No, it hurts too much.\nAI: I''m escalating you to our on-call dentist for same-day care. Please hold.')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Appointments (counted in working days from today)
-- ---------------------------------------------------------------------------
INSERT INTO appointments (id, patient_id, doctor_id, appointment_datetime, duration_minutes, status, appointment_type, notes) VALUES
-- Earlier (completed)
('eeee0001-0000-4000-8000-000000000001', 'c4674c98-c172-4f87-a009-5af0168adb1a', '524c4b5a-722f-4444-8feb-ccbe23967ea9', pg_temp.clinic_time(pg_temp.working_day(-3), '09:00'), 30, 'completed', 'regular', 'Routine cleaning completed'),
('eeee0002-0000-4000-8000-000000000002', '67d7e97b-943f-451e-8d44-6cc702c83706', '01a685aa-2a0e-4e32-bfe7-f67de9b1ec89', pg_temp.clinic_time(pg_temp.working_day(-3), '11:30'), 45, 'completed', 'follow_up', 'Periodontal maintenance'),
('eeee0003-0000-4000-8000-000000000003', 'e3af6b29-cfa9-4333-abd0-baad31ac950e', '7c91dc31-dd6d-4388-b13f-2b337a143325', pg_temp.clinic_time(pg_temp.working_day(-2), '08:30'), 60, 'completed', 'emergency', 'Crown re-cemented after emergency call'),
('eeee0004-0000-4000-8000-000000000004', 'aaaa1015-0000-4000-8000-000000001015', '01a685aa-2a0e-4e32-bfe7-f67de9b1ec89', pg_temp.clinic_time(pg_temp.working_day(-2), '13:30'), 45, 'completed', 'regular', 'Gum evaluation - bleeding when brushing'),
-- Today, or Monday on a weekend, and the days after it
('eeee0005-0000-4000-8000-000000000005', 'bcea7b35-3799-47a5-b70a-d19e032feac2', '524c4b5a-722f-4444-8feb-ccbe23967ea9', pg_temp.clinic_time(pg_temp.working_day(0), '09:00'), 30, 'scheduled', 'regular', 'Six-month cleaning'),
('eeee0006-0000-4000-8000-000000000006', 'aaaa1012-0000-4000-8000-000000001012', '7c91dc31-dd6d-4388-b13f-2b337a143325', pg_temp.clinic_time(pg_temp.working_day(0), '13:00'), 60, 'scheduled', 'regular', 'New patient exam and X-rays'),
('eeee0007-0000-4000-8000-000000000007', 'aaaa1014-0000-4000-8000-000000001014', 'ff593e7c-8e35-4d2b-9f6a-9ff0db28ae1a', pg_temp.clinic_time(pg_temp.working_day(0), '14:00'), 60, 'scheduled', 'follow_up', 'Crown fitting after emergency visit'),
('eeee0008-0000-4000-8000-000000000008', '83916478-48ca-40d6-a9a0-c13b97e5649d', '7c91dc31-dd6d-4388-b13f-2b337a143325', pg_temp.clinic_time(pg_temp.working_day(0), '16:30'), 30, 'scheduled', 'emergency', 'Swelling follow-up'),
('eeee0009-0000-4000-8000-000000000009', 'aaaa1011-0000-4000-8000-000000001011', '524c4b5a-722f-4444-8feb-ccbe23967ea9', pg_temp.clinic_time(pg_temp.working_day(1), '10:30'), 60, 'scheduled', 'regular', 'New patient exam + fluoride treatment'),
('eeee0010-0000-4000-8000-000000000010', '295f8eaf-3495-444b-a3fb-a8abfa4d87f0', 'd7a3f7fd-d3aa-461e-b936-d382e4c89f68', pg_temp.clinic_time(pg_temp.working_day(1), '10:00'), 45, 'scheduled', 'regular', 'Braces adjustment (rescheduled)'),
('eeee0011-0000-4000-8000-000000000011', 'f74cc7e9-9af9-4a37-8334-d1239f1d3091', 'f3711012-c701-4cf5-a470-1393209c8edf', pg_temp.clinic_time(pg_temp.working_day(1), '14:30'), 30, 'scheduled', 'follow_up', 'Root canal check'),
('eeee0012-0000-4000-8000-000000000012', '1e36e5fd-b393-4a2a-aca1-c3058ac05494', '2eca10eb-73d3-4adf-bc3b-872abf8827a6', pg_temp.clinic_time(pg_temp.working_day(2), '09:00'), 30, 'scheduled', 'regular', 'Family cleaning block 1 of 3'),
('eeee0013-0000-4000-8000-000000000013', '1a0b1427-68b5-4270-b2b1-f3ffdd8470b8', '2eca10eb-73d3-4adf-bc3b-872abf8827a6', pg_temp.clinic_time(pg_temp.working_day(2), '10:00'), 30, 'scheduled', 'regular', 'Cleaning'),
-- Later
('eeee0014-0000-4000-8000-000000000014', 'f74cc7e9-9af9-4a37-8334-d1239f1d3091', 'f3711012-c701-4cf5-a470-1393209c8edf', pg_temp.clinic_time(pg_temp.working_day(3), '09:30'), 45, 'scheduled', 'follow_up', 'Post root-canal follow-up'),
('eeee0015-0000-4000-8000-000000000015', 'aaaa1016-0000-4000-8000-000000001016', 'ff593e7c-8e35-4d2b-9f6a-9ff0db28ae1a', pg_temp.clinic_time(pg_temp.working_day(4), '17:00'), 45, 'scheduled', 'regular', 'Whitening consultation'),
('eeee0016-0000-4000-8000-000000000016', 'aaaa1015-0000-4000-8000-000000001015', '01a685aa-2a0e-4e32-bfe7-f67de9b1ec89', pg_temp.clinic_time(pg_temp.working_day(4), '11:00'), 45, 'scheduled', 'regular', 'Comprehensive checkup'),
('eeee0017-0000-4000-8000-000000000017', 'aaaa1013-0000-4000-8000-000000001013', '524c4b5a-722f-4444-8feb-ccbe23967ea9', pg_temp.clinic_time(pg_temp.working_day(5), '14:30'), 30, 'scheduled', 'regular', 'Cleaning (FR-speaking patient)'),
('eeee0018-0000-4000-8000-000000000018', '67d7e97b-943f-451e-8d44-6cc702c83706', '01a685aa-2a0e-4e32-bfe7-f67de9b1ec89', pg_temp.clinic_time(pg_temp.working_day(6), '11:30'), 45, 'scheduled', 'follow_up', 'Periodontal follow-up'),
('eeee0019-0000-4000-8000-000000000019', '67e2e05a-3375-4274-8e7f-8461a6f99237', '7b36d4aa-3de0-4139-977f-37e51c9f5275', pg_temp.clinic_time(pg_temp.working_day(6), '15:00'), 60, 'scheduled', 'regular', 'Treatment plan review'),
('eeee0020-0000-4000-8000-000000000020', 'c4674c98-c172-4f87-a009-5af0168adb1a', 'f3711012-c701-4cf5-a470-1393209c8edf', pg_temp.clinic_time(pg_temp.working_day(7), '10:00'), 60, 'scheduled', 'follow_up', 'Wisdom tooth consultation'),
('eeee0021-0000-4000-8000-000000000021', 'aaaa1012-0000-4000-8000-000000001012', 'd7a3f7fd-d3aa-461e-b936-d382e4c89f68', pg_temp.clinic_time(pg_temp.working_day(7), '13:30'), 45, 'scheduled', 'regular', 'Orthodontic consultation'),
('eeee0022-0000-4000-8000-000000000022', 'bcea7b35-3799-47a5-b70a-d19e032feac2', '524c4b5a-722f-4444-8feb-ccbe23967ea9', pg_temp.clinic_time(pg_temp.working_day(8), '09:30'), 30, 'cancelled', 'regular', 'Patient cancelled - travelling')
ON CONFLICT DO NOTHING;
