import { useState } from "react";
import {
  closestCorners,
  CollisionDetection,
  DndContext,
  DragEndEvent,
  DragOverlay,
  KeyboardCode,
  KeyboardSensor,
  Over,
  PointerSensor,
  pointerWithin,
  UniqueIdentifier,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { addDays, parseISO, startOfWeek } from "date-fns";
import { AlertTriangle, CalendarSearch, ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppointmentRescheduleModal } from "@/components/AppointmentRescheduleModal";
import { StatusLabel } from "@/components/StatusLabel";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { canReschedule } from "@/hooks/useAppointments";
import { clinicDayKey, clinicSlotToDate, toDateKey } from "@/lib/clinicTime";
import { formatDay, formatDentist, formatHour, formatPhone, formatTime, formatWeekday, LONG_DAY, SHORT_DAY } from "@/lib/format";
import { CLOSING_HOUR, OPENING_HOUR, slotHour, slotsBetween } from "@/lib/slots";
import { translateAppointmentType, translateStatus } from "@/lib/translations";
import { cn } from "@/lib/utils";
import type { Appointment, RescheduleRequest } from "@/types";

interface CalendarViewProps {
  appointments: Appointment[];
  /** Every appointment, ignoring filters, so hidden ones still block their time slot. */
  allAppointments: Appointment[];
  onAppointmentReschedule: (request: RescheduleRequest) => Promise<void>;
}

/** Use the slot under the pointer. The keyboard has no pointer, so it uses the nearest slot. */
const detectSlot: CollisionDetection = (args) =>
  args.pointerCoordinates ? pointerWithin(args) : closestCorners(args);

const mondayOf = (date: Date) => startOfWeek(date, { weekStartsOn: 1 });

const splitDateTime = (dateTime: string) => ({ day: dateTime.slice(0, 10), slot: dateTime.slice(11) });

const blockStyle = (appointment: Appointment) => {
  if (!canReschedule(appointment)) return "border-transparent bg-muted text-muted-foreground";
  if (appointment.type === "emergency") return "border-destructive/45 bg-destructive/10 text-destructive";
  return "border-edge bg-muted text-foreground";
};

const CalendarBlock = ({ appointment, onReschedule }: {
  appointment: Appointment;
  onReschedule: () => void;
}) => {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const dentist = formatDentist(appointment.dentist, language);
  const [isOpen, setIsOpen] = useState(false);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: appointment.id,
    disabled: !canReschedule(appointment),
  });

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          ref={setNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-disabled={undefined}
          data-appointment-id={appointment.id}
          aria-label={[
            appointment.patientName,
            translateAppointmentType(appointment.type, t),
            formatDay(clinicDayKey(appointment.rawDateTime), language, LONG_DAY),
            formatTime(appointment.rawDateTime, language),
            dentist,
            translateStatus(appointment.status, t),
          ].join(", ")}
          className={cn(
            "block w-full rounded-sm border px-1.5 py-1 text-left text-xs font-medium",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            canReschedule(appointment) && "cursor-grab touch-none active:cursor-grabbing",
            blockStyle(appointment),
            isDragging && "opacity-40",
          )}
        >
          <span className="flex items-center gap-1">
            {appointment.type === "emergency" && <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />}
            <span className={cn("truncate", appointment.status === "Cancelled" && "line-through")}>{appointment.patientName}</span>
          </span>
          <span className="block truncate text-[0.6875rem] font-normal leading-4 text-muted-foreground">
            {dentist}{appointment.type === "follow_up" && `, ${translateAppointmentType(appointment.type, t)}`}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-3" side="right" align="start">
        <div>
          <p className="font-semibold">{appointment.patientName}</p>
          <p className="text-sm text-muted-foreground">
            {formatDay(clinicDayKey(appointment.rawDateTime), language, SHORT_DAY)}, {formatTime(appointment.rawDateTime, language)}
          </p>
        </div>
        <div className="space-y-1 text-sm">
          <p>{translateAppointmentType(appointment.type, t)} {t("appointments.with", { dentist })}</p>
          <p><a href={`tel:${appointment.phone}`} className="text-primary underline underline-offset-2">{formatPhone(appointment.phone)}</a></p>
          {appointment.notes && <p className="text-muted-foreground">{appointment.notes}</p>}
        </div>
        <StatusLabel status={appointment.status} />
        {canReschedule(appointment) && (
          <Button size="sm" className="w-full" onClick={() => { setIsOpen(false); onReschedule(); }}>
            {t("appointments.reschedule")}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
};

const SlotCell = ({ date, time, isHalfHour, isToday, appointments, onReschedule }: {
  date: Date;
  time: string;
  isHalfHour: boolean;
  isToday: boolean;
  appointments: Appointment[];
  onReschedule: (appointment: Appointment) => void;
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: `${toDateKey(date)} ${time}`, data: { date, time } });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "min-h-11 space-y-0.5 border-l p-0.5",
        !isHalfHour && "border-t",
        isToday && "bg-primary/[0.04]",
        isOver && "bg-primary/20",
      )}
    >
      {appointments.map((apt) => (
        <CalendarBlock key={apt.id} appointment={apt} onReschedule={() => onReschedule(apt)} />
      ))}
    </div>
  );
};

export const CalendarView = ({ appointments, allAppointments, onAppointmentReschedule }: CalendarViewProps) => {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const [weekStart, setWeekStart] = useState(() => mondayOf(parseISO(clinicDayKey(new Date()))));
  const [dragged, setDragged] = useState<Appointment | null>(null);
  const [moving, setMoving] = useState<Appointment | null>(null);
  const [droppedSlot, setDroppedSlot] = useState<{ date: Date; time: string } | null>(null);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  const sensors = useSensors(
    // A short press is a click; dragging starts only after the pointer moves
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    // Enter opens the details, so only Space picks an appointment up
    useSensor(KeyboardSensor, {
      keyboardCodes: {
        start: [KeyboardCode.Space],
        cancel: [KeyboardCode.Esc],
        end: [KeyboardCode.Space, KeyboardCode.Enter],
      },
    }),
  );

  const today = clinicDayKey(new Date());
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const firstKey = toDateKey(weekDays[0]);
  const lastKey = toDateKey(weekDays[6]);

  const weekAppointments = appointments
    .map((appointment) => ({ appointment, ...splitDateTime(appointment.dateTime) }))
    .filter(({ day }) => day >= firstKey && day <= lastKey);

  // Appointments outside opening hours must stay visible, so the grid grows to include them
  const hours = weekAppointments.map(({ slot }) => slotHour(slot));
  const slots = slotsBetween(Math.min(OPENING_HOUR, ...hours), Math.max(CLOSING_HOUR, ...hours.map((hour) => hour + 1)));

  const nameOf = (id: UniqueIdentifier) => appointments.find((apt) => apt.id === id)?.patientName ?? "";
  const slotName = (over: Over | null) => {
    if (!over) return undefined;
    const { date, time } = over.data.current as { date: Date; time: string };
    const day = toDateKey(date);
    return `${formatDay(day, language, LONG_DAY)}, ${formatTime(clinicSlotToDate(day, time).toISOString(), language)}`;
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setDragged(null);
    const appointment = appointments.find((apt) => apt.id === active.id);
    if (!over || !appointment) return;

    const { date, time } = over.data.current as { date: Date; time: string };
    if (appointment.dateTime !== `${toDateKey(date)} ${time}`) {
      setMoving(appointment);
      setDroppedSlot({ date, time });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setWeekStart(mondayOf(parseISO(clinicDayKey(new Date()))))}>{t("common.today")}</Button>
        <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={t("calendar.previousWeek")} onClick={() => setWeekStart(addDays(weekStart, -7))}>
          <ChevronLeft />
        </Button>
        <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={t("calendar.nextWeek")} onClick={() => setWeekStart(addDays(weekStart, 7))}>
          <ChevronRight />
        </Button>
        <h2 className="text-lg font-semibold" aria-live="polite">
          {formatDay(firstKey, language, { month: "long", day: "numeric" })} – {formatDay(lastKey, language, { month: "long", day: "numeric", year: "numeric" })}
        </h2>
        <Popover open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="ml-auto"><CalendarSearch /> {t("calendar.goToDate")}</Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              mode="single"
              defaultMonth={weekStart}
              onSelect={(date) => {
                if (date) setWeekStart(mondayOf(date));
                setIsDatePickerOpen(false);
              }}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <DndContext
        sensors={sensors}
        accessibility={{
          screenReaderInstructions: { draggable: t("calendar.keyboardHelp") },
          announcements: {
            onDragStart: ({ active }) => t("calendar.pickedUp", { name: nameOf(active.id) }),
            onDragOver: ({ over }) => slotName(over),
            onDragEnd: ({ over }) => slotName(over),
            onDragCancel: ({ active }) => t("calendar.notMoved", { name: nameOf(active.id) }),
          },
        }}
        onDragStart={({ active }) => setDragged(appointments.find((apt) => apt.id === active.id) ?? null)}
        onDragCancel={() => setDragged(null)}
        onDragEnd={handleDragEnd}
        collisionDetection={detectSlot}
      >
        <div className="overflow-x-auto rounded-lg border bg-card">
          <div className="grid min-w-[56rem] grid-cols-[4.5rem_repeat(7,minmax(0,1fr))]">
            <div />
            {weekDays.map((date) => {
              const day = toDateKey(date);
              const isToday = day === today;
              return (
                <div key={day} className={cn("label border-l px-2 py-2.5", isToday && "bg-primary/[0.04]")}>
                  <span className="sr-only">{formatDay(day, language, LONG_DAY)}</span>
                  <span aria-hidden="true" className={cn(isToday && "font-semibold text-foreground")}>
                    {formatWeekday(day, language)}
                  </span>
                </div>
              );
            })}

            {slots.map((slot) => {
              const isHalfHour = slot.includes(":30");
              return (
                <div key={slot} className="contents">
                  <div className={cn("px-2 pt-0.5 text-right font-mono text-xs text-muted-foreground", !isHalfHour && "border-t")}>
                    {!isHalfHour && formatHour(slotHour(slot), language)}
                  </div>
                  {weekDays.map((date) => {
                    const day = toDateKey(date);
                    return (
                      <SlotCell
                        key={day}
                        date={date}
                        time={slot}
                        isHalfHour={isHalfHour}
                        isToday={day === today}
                        appointments={weekAppointments
                          .filter((item) => item.day === day && item.slot === slot)
                          .map((item) => item.appointment)}
                        onReschedule={(appointment) => {
                          setMoving(appointment);
                          setDroppedSlot(null);
                        }}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        <DragOverlay>
          {dragged && (
            <div className="rounded bg-primary px-1.5 py-1 text-xs font-medium text-primary-foreground shadow-lg">
              {dragged.patientName}
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <p className="text-sm text-muted-foreground">{t("calendar.help")}</p>

      <AppointmentRescheduleModal
        appointment={moving}
        isOpen={!!moving}
        onClose={() => {
          setMoving(null);
          setDroppedSlot(null);
        }}
        initialSlot={droppedSlot}
        onReschedule={onAppointmentReschedule}
        allAppointments={allAppointments}
      />
    </div>
  );
};
