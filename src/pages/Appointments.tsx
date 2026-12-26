import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CalendarDays, List, Search } from "lucide-react";
import { AppointmentRescheduleModal } from "@/components/AppointmentRescheduleModal";
import { CalendarView } from "@/components/CalendarView";
import { EmptyState, ListSkeleton, LoadError, PageHeader, Pager, Panel, PersonAvatar } from "@/components/page";
import { StatusLabel } from "@/components/StatusLabel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { canReschedule, useAppointments, useRescheduleAppointment } from "@/hooks/useAppointments";
import { clinicDayKey } from "@/lib/clinicTime";
import { formatDay, formatDentist, formatPhone, formatTime, matchesSearch, SHORT_DAY } from "@/lib/format";
import { translateAppointmentType, translateStatus } from "@/lib/translations";
import { cn } from "@/lib/utils";
import type { Appointment, AppointmentStatus, AppointmentType } from "@/types";

const PAGE_SIZE = 25;
const ALL = "all";
const TYPES: AppointmentType[] = ["regular", "follow_up", "emergency"];
const STATUSES: AppointmentStatus[] = ["Confirmed", "Pending", "Completed", "Cancelled", "No-show"];

const AppointmentRow = ({ appointment, onReschedule }: {
  appointment: Appointment;
  onReschedule: (appointment: Appointment) => void;
}) => {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const isOff = appointment.status === "Cancelled" || appointment.status === "No-show";
  const type = (
    <span className={cn("whitespace-nowrap", appointment.type === "emergency" && "tag border-destructive/45 text-destructive")}>
      {translateAppointmentType(appointment.type, t)}
    </span>
  );

  return (
    <tr className="hover:bg-accent">
      <td className="px-5 md:px-3 xl:px-5 py-3">
        <div className="flex items-center gap-3">
          <PersonAvatar name={appointment.patientName} />
          <div>
            <p className={cn("font-semibold 2xl:whitespace-nowrap", isOff && "font-normal line-through")}>{appointment.patientName}</p>
            <a href={`tel:${appointment.phone}`} className="whitespace-nowrap text-sm text-muted-foreground hover:text-foreground hover:underline">
              {formatPhone(appointment.phone)}
            </a>
            <div className="mt-1.5 space-y-1.5 md:hidden">
              {type}
              <div><StatusLabel status={appointment.status} /></div>
            </div>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-5 md:px-3 xl:px-5 py-3 align-top md:align-middle">
        {formatDay(clinicDayKey(appointment.rawDateTime), language, SHORT_DAY)}
        <span className="block font-mono text-sm text-muted-foreground">{formatTime(appointment.rawDateTime, language)}</span>
        {canReschedule(appointment) && (
          <Button variant="outline" size="sm" className="mt-2 md:hidden" onClick={() => onReschedule(appointment)}>
            {t("appointments.reschedule")}
          </Button>
        )}
      </td>
      <td className="hidden px-5 md:px-3 xl:px-5 py-3 md:table-cell">{type}</td>
      <td className="hidden px-5 md:px-3 xl:px-5 py-3 md:table-cell 2xl:whitespace-nowrap">{formatDentist(appointment.dentist, language)}</td>
      <td className="hidden w-full max-w-0 truncate px-5 md:px-3 xl:px-5 py-3 text-sm text-muted-foreground 2xl:table-cell" title={appointment.notes}>
        {appointment.notes}
      </td>
      <td className="hidden px-5 md:px-3 xl:px-5 py-3 md:table-cell"><StatusLabel status={appointment.status} /></td>
      <td className="hidden px-5 md:px-3 xl:px-5 py-3 text-right md:table-cell">
        {canReschedule(appointment) && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onReschedule(appointment)}
            aria-label={t("appointments.rescheduleFor", { name: appointment.patientName })}
          >
            {t("appointments.reschedule")}
          </Button>
        )}
      </td>
    </tr>
  );
};

const Appointments = () => {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const { data: appointments = [], isPending: isLoading, isLoadingError: isError, refetch } = useAppointments();
  const { mutateAsync: reschedule } = useRescheduleAppointment();
  const [view, setView] = useState("list");
  const [period, setPeriod] = useState("upcoming");
  const [search, setSearch] = useState("");
  const [type, setType] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);
  const [moving, setMoving] = useState<Appointment | null>(null);

  // The search box in the top bar sends its text here
  const { state } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (!state?.search) return;
    setSearch(state.search);
    setType(ALL);
    setStatus(ALL);
    setPeriod(ALL);
    setView("list");
    setPage(1);
    // Used once, so a reload does not bring the search back
    navigate(".", { replace: true, state: null });
  }, [state, navigate]);

  const today = clinicDayKey(new Date());
  const isFiltered = !!search.trim() || type !== ALL || status !== ALL;

  const filtered = appointments.filter((apt) =>
    (type === ALL || apt.type === type) &&
    (status === ALL || apt.status === status) &&
    matchesSearch(search, [apt.patientName, apt.phone, apt.dentist]),
  );

  const isUpcoming = period === "upcoming";
  const matches = filtered
    .filter((apt) => period === ALL || (clinicDayKey(apt.rawDateTime) >= today) === isUpcoming)
    .sort((a, b) => a.rawDateTime.localeCompare(b.rawDateTime) * (isUpcoming ? 1 : -1));
  // A refresh can leave fewer pages than before
  const currentPage = Math.min(page, Math.max(1, Math.ceil(matches.length / PAGE_SIZE)));
  const shown = matches.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const withFirstPage = (change: (value: string) => void) => (value: string) => {
    change(value);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t("nav.appointments")} description={t("appointments.description")}>
        <Tabs value={view} onValueChange={setView}>
          <TabsList aria-label={t("appointments.view")}>
            <TabsTrigger value="list"><List className="mr-2 h-4 w-4" />{t("appointments.list")}</TabsTrigger>
            <TabsTrigger value="calendar"><CalendarDays className="mr-2 h-4 w-4" />{t("appointments.calendar")}</TabsTrigger>
          </TabsList>
        </Tabs>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => withFirstPage(setSearch)(e.target.value)}
            placeholder={t("appointments.search")}
            aria-label={t("appointments.search")}
            className="pl-9"
          />
        </div>
        {view === "list" && (
          <Select value={period} onValueChange={withFirstPage(setPeriod)}>
            <SelectTrigger className="w-36" aria-label={t("appointments.period")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="upcoming">{t("appointments.upcoming")}</SelectItem>
              <SelectItem value="past">{t("appointments.past")}</SelectItem>
              <SelectItem value={ALL}>{t("appointments.anyDate")}</SelectItem>
            </SelectContent>
          </Select>
        )}
        <Select value={status} onValueChange={withFirstPage(setStatus)}>
          <SelectTrigger className="w-40" aria-label={t("appointments.status")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("appointments.anyStatus")}</SelectItem>
            {STATUSES.map((value) => <SelectItem key={value} value={value}>{translateStatus(value, t)}</SelectItem>)}
          </SelectContent>
        </Select>
        <div role="group" aria-label={t("appointments.type")} className="flex flex-wrap gap-2">
          {[ALL, ...TYPES].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => withFirstPage(setType)(value)}
              className={cn(
                "h-10 rounded-md bg-card border px-3 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                type === value ? "border-primary !bg-primary text-primary-foreground" : "border-edge hover:bg-accent",
              )}
            >
              {value === ALL ? t("appointments.anyType") : translateAppointmentType(value as AppointmentType, t)}
            </button>
          ))}
        </div>
        {isFiltered && (
          <Button variant="ghost" onClick={() => { setSearch(""); setType(ALL); setStatus(ALL); setPage(1); }}>
            {t("common.clear")}
          </Button>
        )}
      </div>

      {isLoading ? (
        <Panel><ListSkeleton rows={8} /></Panel>
      ) : isError ? (
        <Panel><LoadError onRetry={() => refetch()} /></Panel>
      ) : view === "calendar" ? (
        <CalendarView appointments={filtered} allAppointments={appointments} onAppointmentReschedule={reschedule} />
      ) : matches.length === 0 ? (
        <Panel>
          {isFiltered
            ? (
              <EmptyState title={t("appointments.noMatch")} description={t("common.noMatchHelp")}>
                {filtered.length > 0 && (
                  <Button variant="outline" onClick={() => withFirstPage(setPeriod)(ALL)}>{t("appointments.searchAllDates")}</Button>
                )}
              </EmptyState>
            )
            : (
              <EmptyState title={isUpcoming ? t("appointments.noneUpcoming") : t("appointments.nonePast")} description={t("appointments.noneHelp")}>
                {isUpcoming && appointments.length > 0 && (
                  <Button variant="outline" onClick={() => withFirstPage(setPeriod)("past")}>{t("appointments.showPast")}</Button>
                )}
              </EmptyState>
            )}
        </Panel>
      ) : (
        <Panel>
          <table className="w-full">
            <thead className="border-b bg-muted">
              <tr>
                <th className="label px-5 md:px-3 xl:px-5 py-2.5 text-left">{t("appointments.patient")}</th>
                <th className="label px-5 md:px-3 xl:px-5 py-2.5 text-left sm:whitespace-nowrap">{t("calls.when")}</th>
                <th className="hidden md:table-cell label px-5 md:px-3 xl:px-5 py-2.5 text-left">{t("appointments.type")}</th>
                <th className="hidden md:table-cell label px-5 md:px-3 xl:px-5 py-2.5 text-left">{t("appointments.dentist")}</th>
                <th className="hidden 2xl:table-cell label px-5 md:px-3 xl:px-5 py-2.5 text-left">{t("appointments.notes")}</th>
                <th className="hidden md:table-cell label px-5 md:px-3 xl:px-5 py-2.5 text-left">{t("appointments.status")}</th>
                <th className="hidden px-5 md:px-3 xl:px-5 py-3 md:table-cell"><span className="sr-only">{t("common.actions")}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shown.map((apt) => <AppointmentRow key={apt.id} appointment={apt} onReschedule={setMoving} />)}
            </tbody>
          </table>
          <Pager page={currentPage} pageSize={PAGE_SIZE} total={matches.length} onChange={setPage} />
        </Panel>
      )}

      <AppointmentRescheduleModal
        appointment={moving}
        isOpen={!!moving}
        onClose={() => setMoving(null)}
        initialSlot={null}
        onReschedule={reschedule}
        allAppointments={appointments}
      />
    </div>
  );
};

export default Appointments;
