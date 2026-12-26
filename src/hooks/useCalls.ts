import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAll, REFRESH_MS } from "@/lib/fetchAll";
import type { Call } from "@/types";

// Database row types for Supabase queries
interface CallRow {
  id: string;
  caller_name: string;
  date_time: string;
  call_type: string;
  outcome: string;
  duration: string;
  transcript: string | null;
  patients: { first_name: string; last_name: string } | null;
}

/** Keeps the request address short enough for the server. */
const PHONES_PER_REQUEST = 100;

/** Values the phone assistant saves on every call, which tell the reader nothing. */
const GENERIC_LABELS = ["inbound", "completed"];

const meaningfulLabel = (label: string | null): string | null =>
  label && !GENERIC_LABELS.includes(label.toLowerCase()) ? label : null;

/** Read "3:45", and also "3m 45s" or "45s" from older rows. */
const parseDuration = (duration: string | null): number => {
  const numbers = (duration?.match(/\d+/g) ?? []).map(Number);
  const hasOnlySeconds = numbers.length === 1 && /\d\s*s/i.test(duration ?? "");
  const [minutes = 0, seconds = 0] = hasOnlySeconds ? [0, numbers[0]] : numbers;
  return minutes * 60 + seconds;
};

const firstCallerLine = (transcript: string | null): string | null =>
  transcript?.match(/^(?:User|Patient|Caller):\s*(.+)$/im)?.[1] ?? null;

/**
 * Fetch calls data from Supabase
 */
const fetchCallsData = async (): Promise<Call[]> => {
  const calls = (await fetchAll((from, to) => supabase
    .from('calls')
    .select('*, patients(first_name, last_name)')
    .order('date_time', { ascending: false })
    .order('id')
    .range(from, to))) as CallRow[];

  // Calls without a linked patient only have a phone number, so look the numbers up
  const phoneNumbers = [...new Set(
    calls.filter((call) => !call.patients && call.caller_name).map((call) => call.caller_name),
  )];
  const batches = Array.from({ length: Math.ceil(phoneNumbers.length / PHONES_PER_REQUEST) }, (_, i) =>
    phoneNumbers.slice(i * PHONES_PER_REQUEST, (i + 1) * PHONES_PER_REQUEST));
  const results = await Promise.all(batches.map((batch) =>
    supabase.from('patients').select('phone, first_name, last_name').in('phone', batch)));

  const lookupError = results.find(({ error }) => error)?.error;
  if (lookupError) throw lookupError;

  const namesByPhone = new Map<string, Set<string>>();
  for (const patient of results.flatMap(({ data }) => data ?? [])) {
    const names = namesByPhone.get(patient.phone) ?? new Set();
    namesByPhone.set(patient.phone, names.add(`${patient.first_name} ${patient.last_name}`));
  }

  /** A family can share a number. Then the caller is unknown, and the number is shown. */
  const onlyPatientWith = (phone: string): string | undefined => {
    const names = [...(namesByPhone.get(phone) ?? [])];
    return names.length === 1 ? names[0] : undefined;
  };

  return calls.map((call) => {
    const patientName = call.patients
      ? `${call.patients.first_name} ${call.patients.last_name}`
      : onlyPatientWith(call.caller_name);
    const isPhoneNumber = /^\+?[\d\s()-]+$/.test(call.caller_name);

    return {
      id: call.id,
      callerName: patientName ?? call.caller_name,
      phone: isPhoneNumber ? call.caller_name : null,
      startedAt: call.date_time,
      durationSeconds: parseDuration(call.duration),
      callType: meaningfulLabel(call.call_type),
      outcome: meaningfulLabel(call.outcome),
      request: firstCallerLine(call.transcript),
      transcript: call.transcript ?? "",
    };
  });
};

export const useCalls = () => useQuery({ queryKey: ["calls"], queryFn: fetchCallsData, refetchInterval: REFRESH_MS });
