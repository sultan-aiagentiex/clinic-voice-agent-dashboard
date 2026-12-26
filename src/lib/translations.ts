/** Labels for values that come from the database. */
import type { TFunction } from "i18next";
import type { AppointmentStatus, AppointmentType } from "@/types";

export const translateStatus = (status: AppointmentStatus, t: TFunction): string => {
  const map: Record<AppointmentStatus, string> = {
    "Confirmed": t("appointments.confirmed"),
    "Pending": t("appointments.pending"),
    "Completed": t("appointments.completed"),
    "Cancelled": t("appointments.cancelled"),
    "No-show": t("appointments.noShow"),
  };
  return map[status];
};

export const translateAppointmentType = (type: AppointmentType, t: TFunction): string => {
  const map: Record<AppointmentType, string> = {
    regular: t("appointments.regular"),
    follow_up: t("appointments.followUp"),
    emergency: t("appointments.emergency"),
  };
  return map[type];
};

/** Call types and outcomes are free text in the database, so unknown ones are shown as they are. */
export const translateCallLabel = (label: string, t: TFunction): string => {
  const map: Record<string, string> = {
    "New Patient": t("calls.newPatient"),
    "Existing Patient": t("calls.existingPatient"),
    "Emergency": t("calls.emergency"),
    "Insurance Query": t("calls.insuranceQuery"),
    "Follow-up": t("calls.followUp"),
    "Booked": t("calls.booked"),
    "Info Provided": t("calls.infoProvided"),
    "Escalated": t("calls.escalated"),
  };
  return map[label] ?? label;
};
