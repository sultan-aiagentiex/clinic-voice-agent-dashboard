/**
 * Shared type definitions for the clinic voice-agent dashboard
 */

export interface Call {
  id: string;
  /** Patient name when the number is known, otherwise the phone number. */
  callerName: string;
  /** Phone number, when it is not already shown as the name. */
  phone: string | null;
  startedAt: string;
  durationSeconds: number;
  /** Null when the call was saved with a value that says nothing, such as "inbound". */
  callType: string | null;
  outcome: string | null;
  /** The first thing the caller said. */
  request: string | null;
  transcript: string;
}

export type AppointmentStatus = "Confirmed" | "Pending" | "Completed" | "Cancelled" | "No-show";

export type AppointmentType = "regular" | "follow_up" | "emergency";

export interface Doctor {
  id: string;
  name: string;
}

// A new time and doctor chosen for an existing appointment
export interface RescheduleRequest {
  appointmentId: string;
  doctorId: string;
  startsAt: Date;
}

export interface Appointment {
  id: string;
  patientName: string;
  type: AppointmentType;
  dentist: string;
  /** Null when no doctor is linked. */
  doctorId: string | null;
  /** Calendar slot in clinic time, as "YYYY-MM-DD hh:mm AM". */
  dateTime: string;
  rawDateTime: string;
  durationMinutes: number;
  status: AppointmentStatus;
  phone: string;
  email: string;
  notes: string;
}
