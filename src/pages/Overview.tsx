import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AppointmentRescheduleModal } from "@/components/AppointmentRescheduleModal";
import { CallSheet } from "@/components/CallSheet";
import { ColumnChart } from "@/components/ColumnChart";
import { EmptyState, ListSkeleton, LoadError, PageHeader, Panel, PersonAvatar, StatCard } from "@/components/page";
import { StatusLabel } from "@/components/StatusLabel";
import { TypeChart } from "@/components/TypeChart";
import { Button } from "@/components/ui/button";
import { useAppointments, useRescheduleAppointment } from "@/hooks/useAppointments";
import { useCalls } from "@/hooks/useCalls";
import { addDaysToKey, clinicDayKey } from "@/lib/clinicTime";
import { formatDay, formatDentist, formatPhone, formatTime, LONG_DAY, SHORT_DAY } from "@/lib/format";
import { callsBetween, countBy, dayRange } from "@/lib/stats";
import { translateAppointmentType } from "@/lib/translations";
import { cn } from "@/lib/utils";
import type { Appointment, Call } from "@/types";

const PERIOD_DAYS = 30;
const CHART_DAYS = 14;

const isOff = (visit: Appointment) => visit.status === "Cancelled" || visit.status === "No-show";

const Overview = () => {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const appointments = useAppointments();
  const calls = useCalls();
  const { mutateAsync: reschedule } = useRescheduleAppointment();
  const [openCall, setOpenCall] = useState<Call | null>(null);
  const [moving, setMoving] = useState<Appointment | null>(null);

  const allCalls = calls.data ?? [];
  const visits = [...(appointments.data ?? [])].sort((a, b) => a.rawDateTime.localeCompare(b.rawDateTime));

  const today = clinicDayKey(new Date());
  const from = addDaysToKey(today, 1 - PERIOD_DAYS);
  const previousFrom = addDaysToKey(from, -PERIOD_DAYS);
  const previousTo = addDaysToKey(from, -1);
  const visitsBetween = (start: string, end: string) =>
    visits.filter((visit) => {
      const day = clinicDayKey(visit.rawDateTime);
      return day >= start && day <= end;
    });

  const compare = (now: number, before: number) => {
    if (now === before) return t("analytics.same", { days: PERIOD_DAYS });
    return t(now > before ? "analytics.more" : "analytics.fewer", { difference: Math.abs(now - before), days: PERIOD_DAYS });
  };

  const recentCalls = callsBetween(allCalls, from, today);
  const recentVisits = visitsBetween(from, today);
  const missed = recentVisits.filter(isOff).length;
  const upcoming = visits.filter((visit) => visit.status === "Confirmed" && new Date(visit.rawDateTime).getTime() > Date.now());
  const nextWeek = upcoming.filter((visit) => clinicDayKey(visit.rawDateTime) <= addDaysToKey(today, 6));
  const todayVisits = visitsBetween(today, today);

  const emergencies = visits.filter((visit) =>
    visit.type === "emergency" &&
    (visit.status === "Confirmed" || visit.status === "Pending") &&
    new Date(visit.rawDateTime).getTime() > Date.now());
  const escalated = callsBetween(allCalls, addDaysToKey(today, -6), today).filter((call) => call.outcome === "Escalated");
  const actionCount = emergencies.length + escalated.length;

  const whenLabel = (instant: string) => {
    const day = clinicDayKey(instant);
    return `${day === today ? t("common.today") : formatDay(day, language, SHORT_DAY)}, ${formatTime(instant, language)}`;
  };

  const chartFrom = addDaysToKey(today, 1 - CHART_DAYS);
  const callCounts = countBy(allCalls, (call) => clinicDayKey(call.startedAt));

  const isLoading = appointments.isPending || calls.isPending;
  const isError = appointments.isLoadingError || calls.isLoadingError;

  return (
    <div className="space-y-5">
      <PageHeader title={t("nav.overview")} description={formatDay(today, language, { ...LONG_DAY, year: "numeric" })} />

      {isLoading ? (
        <Panel><ListSkeleton rows={8} /></Panel>
      ) : isError ? (
        <Panel><LoadError onRetry={() => { appointments.refetch(); calls.refetch(); }} /></Panel>
      ) : (
        <>
          <dl className="grid gap-px overflow-hidden rounded-lg border bg-border grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t("overview.calls")}
              value={recentCalls.length}
              note={compare(recentCalls.length, callsBetween(allCalls, previousFrom, previousTo).length)}
            />
            <StatCard
              label={t("overview.appointments")}
              value={recentVisits.length}
              note={compare(recentVisits.length, visitsBetween(previousFrom, previousTo).length)}
            />
            <StatCard
              isLoss
              label={t("overview.missed")}
              value={missed}
              note={recentVisits.length
                ? t("overview.missedShare", { total: recentVisits.length, percent: Math.round((missed / recentVisits.length) * 100) })
                : t("analytics.noVisits")}
            />
            <StatCard
              label={t("overview.comingUp")}
              value={nextWeek.length}
              note={upcoming[0] ? t("overview.next", { when: whenLabel(upcoming[0].rawDateTime) }) : t("overview.noNext")}
            />
          </dl>

          <div className="grid gap-4 xl:grid-cols-12">
            <Panel
              title={t("overview.today")}
              className="xl:col-span-7"
              action={<Link to="/appointments" className="text-sm font-medium underline decoration-edge underline-offset-4 hover:decoration-foreground">{t("overview.seeAll")}</Link>}
            >
              {todayVisits.length === 0 ? (
                <EmptyState title={t("overview.noToday")} />
              ) : (
                <ul className="divide-y border-t">
                  {todayVisits.map((visit) => (
                    <li key={visit.id} className="flex items-center gap-3 px-5 py-2.5 sm:gap-4">
                      <span className="w-[5.25rem] shrink-0 font-mono text-sm font-medium">{formatTime(visit.rawDateTime, language)}</span>
                      <div className="min-w-0 flex-1">
                        <p className={cn("truncate font-semibold", isOff(visit) && "font-normal line-through")}>{visit.patientName}</p>
                        <p className="text-sm text-muted-foreground">
                          <span className={cn(visit.type === "emergency" && "font-semibold text-destructive")}>
                            {translateAppointmentType(visit.type, t)}
                          </span>
                          {", "}{formatDentist(visit.dentist, language)}
                          <a href={`tel:${visit.phone}`} className="ml-3 hidden hover:text-foreground hover:underline sm:inline">{formatPhone(visit.phone)}</a>
                        </p>
                      </div>
                      <StatusLabel status={visit.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              title={t("overview.actions")}
              className="order-first xl:order-none xl:col-span-5"
              action={actionCount > 0 && (
                <span className="font-mono text-lg font-medium text-destructive">{actionCount}</span>
              )}
            >
              {actionCount === 0 ? (
                <EmptyState title={t("overview.noActions")} description={t("overview.noActionsHelp")} />
              ) : (
                <ul className="divide-y border-t">
                  {emergencies.map((visit) => (
                    <li key={visit.id} className="flex gap-3 px-5 py-4">
                      <PersonAvatar name={visit.patientName} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{visit.patientName}</p>
                        <p className="text-sm text-muted-foreground">
                          <span className="font-semibold text-destructive">{t("appointments.emergency")}</span>, {whenLabel(visit.rawDateTime)}
                        </p>
                        {visit.notes && <p className="mt-1 text-sm">{visit.notes}</p>}
                        <div className="mt-3 flex gap-2">
                          <Button asChild size="sm"><a href={`tel:${visit.phone}`}>{t("common.call")}</a></Button>
                          <Button size="sm" variant="outline" onClick={() => setMoving(visit)}>{t("appointments.reschedule")}</Button>
                        </div>
                      </div>
                    </li>
                  ))}
                  {escalated.map((call) => (
                    <li key={call.id} className="flex gap-3 px-5 py-4">
                      <PersonAvatar name={call.callerName} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{formatPhone(call.callerName)}</p>
                        <p className="text-sm text-muted-foreground">
                          <span className="font-semibold text-warning">{t("overview.askedForStaff")}</span>, {whenLabel(call.startedAt)}
                        </p>
                        {call.request && <p className="mt-1 text-sm">“{call.request}”</p>}
                        <div className="mt-3 flex gap-2">
                          {call.phone && <Button asChild size="sm"><a href={`tel:${call.phone}`}>{t("overview.callBack")}</a></Button>}
                          <Button size="sm" variant="outline" onClick={() => setOpenCall(call)}>{t("overview.readCall")}</Button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-12">
            <Panel className="px-5 pb-5 pt-4 xl:col-span-7">
              <ColumnChart
                title={t("analytics.callsPerDay")}
                description={t("overview.lastDays", { count: CHART_DAYS })}
                unit={t("nav.calls")}
                data={dayRange(chartFrom, today).map((day) => ({
                  label: formatDay(day, language, { month: "short", day: "numeric" }),
                  name: formatDay(day, language, LONG_DAY),
                  value: callCounts.get(day) ?? 0,
                }))}
              />
            </Panel>
            <Panel title={t("overview.types")} description={t("overview.lastDays", { count: PERIOD_DAYS })} className="flex flex-col xl:col-span-5">
              {recentVisits.length ? <TypeChart appointments={recentVisits} /> : <EmptyState title={t("analytics.noVisits")} />}
            </Panel>
          </div>
        </>
      )}

      <CallSheet call={openCall} onClose={() => setOpenCall(null)} />
      <AppointmentRescheduleModal
        appointment={moving}
        isOpen={!!moving}
        onClose={() => setMoving(null)}
        initialSlot={null}
        onReschedule={reschedule}
        allAppointments={visits}
      />
    </div>
  );
};

export default Overview;
