import { useEffect, useState } from "react";
import { addDays, parseISO, startOfDay } from "date-fns";
import { AlertTriangle, ChevronLeft, ChevronRight, Info } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { SlotTakenError } from "@/hooks/useAppointments";
import { useDoctors } from "@/hooks/useDoctors";
import { useReturnFocus } from "@/hooks/useReturnFocus";
import { useWorkingHours } from "@/hooks/useWorkingHours";
import { clinicDayKey, clinicSlotToDate, toDateKey } from "@/lib/clinicTime";
import { formatDay, formatDentist, formatPhone, formatTime, LONG_DAY } from "@/lib/format";
import { CLOSING_HOUR, OPENING_HOUR, slotMinutes, slotsBetween } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { fitsShift, shiftsOn } from "@/lib/workingHours";
import type { Appointment, RescheduleRequest } from "@/types";

interface AppointmentRescheduleModalProps {
  appointment: Appointment | null;
  isOpen: boolean;
  onClose: () => void;
  /** Day and time to start with, when the appointment was dragged to a new slot. */
  initialSlot: { date: Date; time: string } | null;
  onReschedule: (request: RescheduleRequest) => Promise<void>;
  allAppointments: Appointment[];
}

const clinicSlots = slotsBetween(OPENING_HOUR, CLOSING_HOUR);
const allDaySlots = slotsBetween(0, 24);

const choiceClass = (isSelected: boolean) =>
  cn(
    "rounded-md border px-2 py-2 text-sm font-medium transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    isSelected ? "border-primary bg-primary text-primary-foreground" : "border-edge hover:bg-accent",
  );

const unavailableClass = "border-transparent bg-muted text-muted-foreground line-through hover:bg-muted";

/** The clinic's current day, which can differ from the browser's. */
const clinicToday = () => parseISO(clinicDayKey(new Date()));

export const AppointmentRescheduleModal = ({
  appointment,
  isOpen,
  onClose,
  initialSlot,
  onReschedule,
  allAppointments,
}: AppointmentRescheduleModalProps) => {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const [selectedDate, setSelectedDate] = useState<Date>(clinicToday);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [firstDay, setFirstDay] = useState<Date>(clinicToday);
  const [isSaving, setIsSaving] = useState(false);
  const { data: activeDoctors = [] } = useDoctors();
  const { data: workingHours, isPending: isLoadingHours, isLoadingError: hoursFailed } = useWorkingHours(isOpen);

  useEffect(() => {
    if (!appointment || !isOpen) return;
    setSelectedDoctorId(appointment.doctorId);
    // Start on the slot it was dropped on, or on its current day unless that has passed
    const today = clinicToday();
    const currentDay = parseISO(clinicDayKey(appointment.rawDateTime));
    const startDay = initialSlot?.date ?? (currentDay > today ? currentDay : today);
    setSelectedDate(startDay);
    setSelectedTime(initialSlot?.time ?? null);
    setFirstDay(startOfDay(startDay) > addDays(today, 6) ? startDay : today);
  }, [appointment, isOpen, initialSlot]);

  const { rememberOpener, returnFocus } = useReturnFocus(`[data-appointment-id="${appointment?.id}"]`);

  if (!appointment) return null;

  // Keep the current doctor in the list even if they no longer take new appointments
  const doctors = !appointment.doctorId || activeDoctors.some((doctor) => doctor.id === appointment.doctorId)
    ? activeDoctors
    : [...activeDoctors, { id: appointment.doctorId, name: appointment.dentist }];

  const isSlotOccupied = (date: Date, time: string, doctorId: string) => {
    const start = clinicSlotToDate(toDateKey(date), time).getTime();
    const end = start + appointment.durationMinutes * 60 * 1000;
    return allAppointments.some((apt) => {
      if (apt.id === appointment.id || apt.doctorId !== doctorId || apt.status !== "Confirmed") return false;
      const otherStart = new Date(apt.rawDateTime).getTime();
      return start < otherStart + apt.durationMinutes * 60 * 1000 && end > otherStart;
    });
  };

  const hoursUntil = (date: Date, time: string) =>
    (clinicSlotToDate(toDateKey(date), time).getTime() - Date.now()) / (1000 * 60 * 60);

  const isPast = (time: string) => hoursUntil(selectedDate, time) <= 0;

  const doctorName = formatDentist(doctors.find((doctor) => doctor.id === selectedDoctorId)?.name ?? "", language);

  /** Null when the hours are not known. Then the usual clinic hours are offered. */
  const shiftsFor = (date: Date) =>
    workingHours && selectedDoctorId ? shiftsOn(workingHours, selectedDoctorId, toDateKey(date)) : null;
  const shifts = shiftsFor(selectedDate);
  const isDayOff = shifts?.length === 0;
  const timeSlots = shifts
    ? allDaySlots.filter((time) => fitsShift(shifts, slotMinutes(time), appointment.durationMinutes))
    : clinicSlots;

  const getProblem = (): { isBlocking: boolean; message: string } | null => {
    if (!selectedDoctorId) return null;
    if (isDayOff) return { isBlocking: true, message: t("reschedule.dayOff", { dentist: doctorName }) };
    if (!selectedTime) return null;
    if (shifts && !timeSlots.includes(selectedTime)) return { isBlocking: true, message: t("reschedule.outsideHours", { dentist: doctorName }) };
    if (isSlotOccupied(selectedDate, selectedTime, selectedDoctorId)) return { isBlocking: true, message: t("reschedule.taken") };
    if (isPast(selectedTime)) return { isBlocking: true, message: t("reschedule.past") };
    if (hoursUntil(selectedDate, selectedTime) <= 24) return { isBlocking: false, message: t("reschedule.soon") };
    return null;
  };

  const problem = getProblem();

  const handleReschedule = async () => {
    if (!selectedTime || !selectedDoctorId || problem?.isBlocking) return;

    const dateKey = toDateKey(selectedDate);
    const startsAt = clinicSlotToDate(dateKey, selectedTime);
    setIsSaving(true);
    try {
      await onReschedule({
        appointmentId: appointment.id,
        doctorId: selectedDoctorId,
        startsAt,
      });
    } catch (error) {
      toast({
        title: t("reschedule.notSaved"),
        description: error instanceof SlotTakenError ? t("reschedule.taken") : t("reschedule.failed"),
        variant: "destructive",
      });
      return;
    } finally {
      setIsSaving(false);
    }

    toast({
      title: t("reschedule.saved"),
      description: t("reschedule.savedDetail", {
        name: appointment.patientName,
        when: `${formatDay(dateKey, language, LONG_DAY)}, ${formatTime(startsAt.toISOString(), language)}`,
      }),
    });
    onClose();
  };

  const today = clinicToday();
  const days = Array.from({ length: 7 }, (_, i) => addDays(firstDay, i));

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[92vh] max-w-2xl gap-6 overflow-y-auto"
        onOpenAutoFocus={(event) => {
          rememberOpener();
          event.preventDefault();
          (event.target as HTMLElement).querySelector<HTMLElement>(`[data-doctor-id="${appointment.doctorId}"]`)?.focus();
        }}
        onCloseAutoFocus={returnFocus}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">{t("reschedule.title", { name: appointment.patientName })}</DialogTitle>
          <DialogDescription>
            {t("reschedule.now", {
              when: `${formatDay(clinicDayKey(appointment.rawDateTime), language, LONG_DAY)}, ${formatTime(appointment.rawDateTime, language)}`,
              dentist: formatDentist(appointment.dentist, language),
            })}
          </DialogDescription>
          <a href={`tel:${appointment.phone}`} className="w-fit text-sm underline decoration-edge underline-offset-4 hover:decoration-foreground">
            {formatPhone(appointment.phone)}
          </a>
        </DialogHeader>

        <fieldset>
          <legend className="mb-2 font-medium">{t("reschedule.dentist")}</legend>
          <div className="flex flex-wrap gap-2">
            {doctors.map((doctor) => (
              <button
                key={doctor.id}
                data-doctor-id={doctor.id}
                type="button"
                aria-pressed={selectedDoctorId === doctor.id}
                onClick={() => setSelectedDoctorId(doctor.id)}
                className={cn(choiceClass(selectedDoctorId === doctor.id), "px-3")}
              >
                {formatDentist(doctor.name, language)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-medium">{t("reschedule.day")}</legend>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-7 shrink-0"
              aria-label={t("calendar.previousWeek")}
              disabled={startOfDay(firstDay) <= today}
              onClick={() => setFirstDay(addDays(firstDay, -7) < today ? today : addDays(firstDay, -7))}
            >
              <ChevronLeft />
            </Button>
            <div className="grid flex-1 grid-cols-4 gap-1.5 sm:grid-cols-7">
              {days.map((date) => {
                const day = toDateKey(date);
                const isSelected = day === toDateKey(selectedDate);
                const isOff = shiftsFor(date)?.length === 0;
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={isOff}
                    aria-label={isOff ? `${formatDay(day, language, LONG_DAY)}, ${t("reschedule.off")}` : formatDay(day, language, LONG_DAY)}
                    onClick={() => setSelectedDate(date)}
                    className={cn(choiceClass(isSelected && !isOff), isOff && unavailableClass)}
                  >
                    <span className={cn("block text-xs font-normal", (!isSelected || isOff) && "text-muted-foreground")}>
                      {formatDay(day, language, { weekday: "short" })}
                    </span>
                    {formatDay(day, language, { month: "short", day: "numeric" })}
                  </button>
                );
              })}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-7 shrink-0"
              aria-label={t("calendar.nextWeek")}
              onClick={() => setFirstDay(addDays(firstDay, 7))}
            >
              <ChevronRight />
            </Button>
          </div>
        </fieldset>

        {!isDayOff && (
          <fieldset>
            <legend className="mb-2 font-medium">{t("reschedule.time")}</legend>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {timeSlots.map((time) => {
                const isUnavailable =
                  isPast(time) || (!!selectedDoctorId && isSlotOccupied(selectedDate, time, selectedDoctorId));
                return (
                  <button
                    key={time}
                    type="button"
                    disabled={isUnavailable}
                    aria-pressed={selectedTime === time}
                    onClick={() => setSelectedTime(time)}
                    className={cn(
                      choiceClass(selectedTime === time && !isUnavailable),
                      isUnavailable && unavailableClass,
                    )}
                  >
                    {formatTime(clinicSlotToDate(toDateKey(selectedDate), time).toISOString(), language)}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {isOpen && !isLoadingHours && !shifts && (
          <p role="status" className="flex items-start gap-2 text-sm text-warning">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {hoursFailed ? t("reschedule.hoursFailed") : t("reschedule.noHours", { dentist: doctorName })}
          </p>
        )}

        {problem && (
          <p role="status" className={cn("flex items-start gap-2 text-sm", problem.isBlocking ? "text-destructive" : "text-warning")}>
            {problem.isBlocking
              ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              : <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
            {problem.message}
          </p>
        )}

        <DialogFooter className="gap-2 border-t pt-5 sm:space-x-0">
          <Button variant="outline" onClick={onClose}>{t("common.cancel")}</Button>
          <Button
            onClick={handleReschedule}
            disabled={!selectedTime || !selectedDoctorId || !!problem?.isBlocking || isLoadingHours || isSaving}
          >
            {isSaving ? t("common.saving") : t("reschedule.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
