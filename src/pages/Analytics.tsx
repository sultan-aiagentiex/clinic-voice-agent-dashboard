import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BarList, ColumnChart } from "@/components/ColumnChart";
import { EmptyState, ListSkeleton, LoadError, PageHeader, Panel, StatCard } from "@/components/page";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppointments } from "@/hooks/useAppointments";
import { useCalls } from "@/hooks/useCalls";
import { addDaysToKey, clinicDayKey, clinicHour } from "@/lib/clinicTime";
import { formatDay, formatDentist, formatDuration, formatHour, LONG_DAY } from "@/lib/format";
import { callsBetween, countBy, dayRange } from "@/lib/stats";
import { translateStatus } from "@/lib/translations";
import type { AppointmentStatus, Call } from "@/types";

const PERIODS = [7, 30, 84];
const STATUSES: AppointmentStatus[] = ["Completed", "Confirmed", "Pending", "Cancelled", "No-show"];

const averageLength = (calls: Call[]) =>
  calls.length ? calls.reduce((total, call) => total + call.durationSeconds, 0) / calls.length : null;

const Analytics = () => {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const calls = useCalls();
  const appointments = useAppointments();
  const [days, setDays] = useState(30);

  const today = clinicDayKey(new Date());
  /** Last day with a call or a visit, for when the chosen period is empty. */
  const newestDay = [...(calls.data ?? []).map((call) => clinicDayKey(call.startedAt)), ...(appointments.data ?? []).map((apt) => clinicDayKey(apt.rawDateTime))]
    .filter((day) => day <= today)
    .sort()
    .at(-1);
  const from = addDaysToKey(today, 1 - days);
  const previousFrom = addDaysToKey(from, -days);
  const previousTo = addDaysToKey(from, -1);

  const current = callsBetween(calls.data ?? [], from, today);
  const previous = callsBetween(calls.data ?? [], previousFrom, previousTo);

  const visitsBetween = (start: string, end: string) =>
    (appointments.data ?? []).filter((visit) => {
      const day = clinicDayKey(visit.rawDateTime);
      return day >= start && day <= end;
    });
  const visits = visitsBetween(from, today);
  const previousVisits = visitsBetween(previousFrom, previousTo);
  const missed = visits.filter((visit) => visit.status === "Cancelled" || visit.status === "No-show").length;

  const compare = (now: number, before: number) => {
    if (now === before) return t("analytics.same", { days });
    return now > before
      ? t("analytics.more", { difference: now - before, days })
      : t("analytics.fewer", { difference: before - now, days });
  };

  const length = averageLength(current);
  const previousLength = averageLength(previous);

  // Many single days are too thin to read, so long periods are grouped into whole weeks
  const callsByDay = countBy(current, (call) => clinicDayKey(call.startedAt));
  const allDays = dayRange(from, today);
  const step = days > 30 ? 7 : 1;
  const periodStarts = allDays.filter((_, i) => i % step === 0);
  const callsOverTime = periodStarts.map((start) => {
    const members = allDays.filter((day) => day >= start && day < addDaysToKey(start, step));
    return {
      label: formatDay(start, language, { month: "short", day: "numeric" }),
      name: step === 1
        ? formatDay(start, language, LONG_DAY)
        : t("analytics.weekOf", { day: formatDay(start, language, { month: "long", day: "numeric" }) }),
      value: members.reduce((total, day) => total + (callsByDay.get(day) ?? 0), 0),
    };
  });

  const callsByHour = countBy(current, (call) => String(clinicHour(call.startedAt)));
  const usedHours = [...callsByHour.keys()].map(Number);
  const firstHour = Math.min(8, ...usedHours);
  const lastHour = Math.max(17, ...usedHours);
  const hours = Array.from({ length: lastHour - firstHour + 1 }, (_, i) => firstHour + i);

  const byStatus = countBy(visits, (visit) => visit.status);
  // Counted by id, because two dentists can share a last name
  const dentistNames = new Map(visits.map((visit) => [visit.doctorId, visit.dentist]));
  const byDentist = [...countBy(visits, (visit) => visit.doctorId ?? "")]
    .map(([id, value]) => ({ name: dentistNames.get(id || null) ?? "–", value }))
    .sort((a, b) => b.value - a.value);

  const isLoading = calls.isPending || appointments.isPending;
  const isError = calls.isLoadingError || appointments.isLoadingError;

  return (
    <div className="space-y-5">
      <PageHeader title={t("nav.analytics")} description={t("analytics.description")}>
        <Tabs value={String(days)} onValueChange={(value) => setDays(Number(value))}>
          <TabsList aria-label={t("analytics.period")}>
            {PERIODS.map((count) => (
              <TabsTrigger key={count} value={String(count)}>{count > 30 ? t("analytics.weeks", { count: count / 7 }) : t("analytics.days", { count })}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </PageHeader>

      {isLoading ? (
        <Panel><ListSkeleton /></Panel>
      ) : isError ? (
        <Panel><LoadError onRetry={() => { calls.refetch(); appointments.refetch(); }} /></Panel>
      ) : current.length === 0 && visits.length === 0 ? (
        <Panel><EmptyState title={t("analytics.none", { days })} description={newestDay && t("analytics.newest", { day: formatDay(newestDay, language, { year: "numeric", month: "long", day: "numeric" }) })} /></Panel>
      ) : (
        <>
          <dl className="grid gap-px overflow-hidden rounded-lg border bg-border grid-cols-2 xl:grid-cols-4">
            <StatCard label={t("analytics.callsAnswered")} value={current.length} note={compare(current.length, previous.length)} />
            <StatCard
              label={t("analytics.averageCall")}
              value={length === null ? "–" : formatDuration(length)}
              note={previousLength === null
                ? t("analytics.noEarlierCalls", { days })
                : t("analytics.before", { value: formatDuration(previousLength), days })}
            />
            <StatCard label={t("analytics.visits")} value={visits.length} note={compare(visits.length, previousVisits.length)} />
            <StatCard
              isLoss
              label={t("analytics.missed")}
              value={missed}
              note={visits.length ? t("analytics.ofVisits", { percent: Math.round((missed / visits.length) * 100) }) : t("analytics.noVisits")}
            />
          </dl>

          {current.length > 0 && (
            <div className="grid gap-4 xl:grid-cols-2">
              <Panel className="px-5 pb-5 pt-4"><ColumnChart
                title={step === 1 ? t("analytics.callsPerDay") : t("analytics.callsPerWeek")}
                description={t("overview.lastDays", { count: days })}
                unit={t("nav.calls")}
                data={callsOverTime}
              /></Panel>
              <Panel className="px-5 pb-5 pt-4"><ColumnChart
                title={t("analytics.callsByHour")}
                description={t("analytics.callsByHourHelp")}
                unit={t("nav.calls")}
                data={hours.map((hour) => ({
                  label: formatHour(hour, language),
                  name: formatHour(hour, language),
                  value: callsByHour.get(String(hour)) ?? 0,
                }))}
              /></Panel>
            </div>
          )}

          {visits.length > 0 && (
            <div className="grid gap-4 xl:grid-cols-2">
              <Panel className="px-5 pb-5 pt-4"><BarList
                title={t("analytics.byStatus")}
                unit={t("nav.appointments")}
                data={STATUSES.filter((status) => byStatus.has(status)).map((status) => ({
                  label: translateStatus(status, t),
                  name: status,
                  value: byStatus.get(status) ?? 0,
                }))}
              /></Panel>
              <Panel className="px-5 pb-5 pt-4"><BarList
                title={t("analytics.byDentist")}
                unit={t("nav.appointments")}
                data={byDentist.map(({ name, value }) => ({ label: formatDentist(name, language), name, value }))}
              /></Panel>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Analytics;
