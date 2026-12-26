import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { clinicDayKey, formatClinicSlot } from "@/lib/clinicTime";
import { fetchAll, REFRESH_MS } from "@/lib/fetchAll";
import type { Appointment, AppointmentStatus, AppointmentType, RescheduleRequest } from "@/types";

// Database row type for Supabase query
interface AppointmentRow {
  id: string;
  doctor_id: string | null;
  appointment_datetime: string;
  appointment_type: string | null;
  status: string | null;
  notes: string | null;
  duration_minutes: number | null;
  patients: { first_name: string; last_name: string; phone: string; email: string | null } | null;
  doctors: { first_name: string; last_name: string } | null;
}

const DEFAULT_DURATION_MINUTES = 30;

/** Shown when an appointment has no patient or doctor linked to it. */
const NO_NAME = "–";

/** PostgreSQL's exclusion_violation, raised by the appointments_no_overlap constraint. */
const OVERLAP_ERROR_CODE = "23P01";

const STATUS_LABELS: Record<string, AppointmentStatus> = {
  scheduled: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

/** Thrown when another appointment already uses the chosen time. */
export class SlotTakenError extends Error {}

const toAppointmentType = (value: string | null): AppointmentType =>
  value === "emergency" || value === "follow_up" ? value : "regular";

/** Visits from today on can be moved. Older ones are history, even if nobody marked them completed. */
export const canReschedule = (appointment: Appointment): boolean =>
  appointment.status === "Confirmed" && clinicDayKey(appointment.rawDateTime) >= clinicDayKey(new Date());

/**
 * Fetch appointments data from Supabase
 */
const fetchAppointmentsData = async (): Promise<Appointment[]> => {
  const rows = await fetchAll((from, to) => supabase
    .from('appointments')
    .select(`
      id,
      doctor_id,
      appointment_datetime,
      appointment_type,
      status,
      notes,
      duration_minutes,
      patients (first_name, last_name, phone, email),
      doctors (first_name, last_name)
    `)
    .order('appointment_datetime', { ascending: false })
    .order('id')
    .range(from, to));

  // Transform database data to match component interface
  return (rows as AppointmentRow[]).map((apt) => {
    return {
      id: apt.id,
      patientName: apt.patients ? `${apt.patients.first_name} ${apt.patients.last_name}` : NO_NAME,
      type: toAppointmentType(apt.appointment_type),
      dentist: apt.doctors ? `Dr. ${apt.doctors.last_name}` : NO_NAME,
      doctorId: apt.doctor_id,
      dateTime: formatClinicSlot(apt.appointment_datetime),
      rawDateTime: apt.appointment_datetime,
      durationMinutes: apt.duration_minutes ?? DEFAULT_DURATION_MINUTES,
      status: STATUS_LABELS[apt.status ?? ''] ?? 'Pending',
      phone: apt.patients?.phone ?? '',
      email: apt.patients?.email ?? '',
      notes: apt.notes || '',
    };
  });
};

/**
 * Save a new time and doctor. The database is checked again right before saving,
 * because the voice agent can book the same slot while the dashboard is open.
 */
const rescheduleAppointment = async ({ appointmentId, doctorId, startsAt }: RescheduleRequest): Promise<void> => {
  const dayMs = 24 * 60 * 60 * 1000;
  const { data: nearby, error: conflictError } = await supabase
    .from('appointments')
    .select('id, appointment_datetime, duration_minutes')
    .eq('doctor_id', doctorId)
    .eq('status', 'scheduled')
    .gte('appointment_datetime', new Date(startsAt.getTime() - dayMs).toISOString())
    .lte('appointment_datetime', new Date(startsAt.getTime() + dayMs).toISOString());

  if (conflictError) throw conflictError;

  const lengthMs = (minutes: number | null) => (minutes ?? DEFAULT_DURATION_MINUTES) * 60 * 1000;

  const { data: current, error: currentError } = await supabase
    .from('appointments')
    .select('duration_minutes')
    .eq('id', appointmentId)
    .single();

  if (currentError) throw currentError;

  const start = startsAt.getTime();
  const end = start + lengthMs(current.duration_minutes);
  const isTaken = nearby.some((other) => {
    if (other.id === appointmentId) return false;
    const otherStart = new Date(other.appointment_datetime).getTime();
    return start < otherStart + lengthMs(other.duration_minutes) && end > otherStart;
  });

  if (isTaken) throw new SlotTakenError();

  // .single() fails when no row was changed, for example if the visit was just cancelled.
  const { error } = await supabase
    .from('appointments')
    .update({ appointment_datetime: startsAt.toISOString(), doctor_id: doctorId })
    .eq('id', appointmentId)
    .eq('status', 'scheduled')
    .select('id')
    .single();

  // The database has the last word if someone booked this time after the check above.
  if (error?.code === OVERLAP_ERROR_CODE) throw new SlotTakenError();
  if (error) throw error;
};

export const useAppointments = () =>
  useQuery({ queryKey: ['appointments'], queryFn: fetchAppointmentsData, refetchInterval: REFRESH_MS });

/** Reloads after success and failure, so the page always shows what is really saved. */
export const useRescheduleAppointment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rescheduleAppointment,
    retry: false,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['appointments'] }),
  });
};
