import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarRange, ChevronRight, Search } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { CallSheet } from "@/components/CallSheet";
import { EmptyState, ListSkeleton, LoadError, PageHeader, Pager, Panel, PersonAvatar } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCalls } from "@/hooks/useCalls";
import { clinicDayKey, toDateKey } from "@/lib/clinicTime";
import { formatDay, formatDuration, formatPhone, formatTime, SHORT_DAY, matchesSearch } from "@/lib/format";
import { translateCallLabel } from "@/lib/translations";
import { cn } from "@/lib/utils";
import type { Call } from "@/types";

const PAGE_SIZE = 25;
const ALL = "all";

const OutcomeTag = ({ outcome }: { outcome: string }) => {
  const { t } = useTranslation();
  return (
    <span className={cn("tag mr-2.5", outcome === "Escalated" ? "border-warning/45 text-warning" : "text-foreground")}>
      {translateCallLabel(outcome, t)}
    </span>
  );
};

const Calls = () => {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const { data: calls = [], isPending: isLoading, isLoadingError: isError, refetch } = useCalls();
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<DateRange | undefined>();
  const [outcome, setOutcome] = useState(ALL);
  const [page, setPage] = useState(1);
  const [openCall, setOpenCall] = useState<Call | null>(null);

  // Offer only outcomes that exist. The phone assistant does not save one yet.
  const outcomes = useMemo(
    () => [...new Set(calls.flatMap((call) => call.outcome ?? []))].sort(),
    [calls],
  );

  const from = range?.from && toDateKey(range.from);
  const to = range?.to ? toDateKey(range.to) : from;

  const matches = calls.filter((call) => {
    const day = clinicDayKey(call.startedAt);
    if (from && to && (day < from || day > to)) return false;
    if (outcome !== ALL && call.outcome !== outcome) return false;
    return matchesSearch(search, [call.callerName, call.phone, call.transcript]);
  });
  // A refresh can leave fewer pages than before
  const currentPage = Math.min(page, Math.max(1, Math.ceil(matches.length / PAGE_SIZE)));
  const shown = matches.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const isFiltered = !!search.trim() || !!from || outcome !== ALL;

  const resetFilters = () => {
    setSearch("");
    setRange(undefined);
    setOutcome(ALL);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t("nav.calls")} description={t("calls.description")} />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={t("calls.search")}
            aria-label={t("calls.search")}
            className="pl-9"
          />
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="font-normal">
              <CalendarRange />
              {from && to
                ? [...new Set([from, to])].map((day) => formatDay(day, language, SHORT_DAY)).join(" – ")
                : t("calls.anyDate")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="range" selected={range} onSelect={(value) => { setRange(value); setPage(1); }} />
          </PopoverContent>
        </Popover>
        {outcomes.length > 0 && (
          <Select value={outcome} onValueChange={(value) => { setOutcome(value); setPage(1); }}>
            <SelectTrigger className="w-44" aria-label={t("calls.outcome")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("calls.anyOutcome")}</SelectItem>
              {outcomes.map((value) => (
                <SelectItem key={value} value={value}>{translateCallLabel(value, t)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {isFiltered && <Button variant="ghost" onClick={resetFilters}>{t("common.clear")}</Button>}
      </div>

      <Panel>
      {isLoading ? (
        <ListSkeleton rows={8} />
      ) : isError ? (
        <LoadError onRetry={() => refetch()} />
      ) : matches.length === 0 ? (
        isFiltered
          ? <EmptyState title={t("calls.noMatch")} description={t("common.noMatchHelp")} />
          : <EmptyState title={t("calls.none")} description={t("calls.noneHelp")} />
      ) : (
        <>
          <table className="w-full">
            <thead className="border-b bg-muted">
              <tr>
                <th className="label px-5 py-2.5 text-left">{t("calls.caller")}</th>
                <th className="hidden label px-5 py-2.5 text-left lg:table-cell">{t("calls.request")}</th>
                <th className="label whitespace-nowrap px-5 py-2.5 text-left">{t("calls.when")}</th>
                <th className="hidden label px-5 py-2.5 text-right sm:table-cell">{t("calls.length")}</th>
                <th className="hidden px-5 py-3 md:table-cell"><span className="sr-only">{t("common.actions")}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shown.map((call) => (
                <tr key={call.id} onClick={() => setOpenCall(call)} className="group cursor-pointer transition-colors hover:bg-accent">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3 lg:w-52">
                      <PersonAvatar name={call.callerName} />
                      <div>
                      <button
                        type="button"
                        className="rounded text-left font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {formatPhone(call.callerName)}
                      </button>
                      <div className="mt-0.5 lg:hidden">
                        {call.outcome && <OutcomeTag outcome={call.outcome} />}
                        <p className="line-clamp-2 text-sm text-muted-foreground">{call.request ?? t("calls.noRequest")}</p>
                      </div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden w-full max-w-0 truncate px-5 py-3 text-muted-foreground lg:table-cell">
                    {call.outcome && <OutcomeTag outcome={call.outcome} />}
                    {call.request ?? t("calls.noRequest")}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    {formatDay(clinicDayKey(call.startedAt), language, SHORT_DAY)}
                    <span className="block font-mono text-sm text-muted-foreground">{formatTime(call.startedAt, language)}</span>
                  </td>
                  <td className="hidden px-5 py-3 text-right font-mono text-sm sm:table-cell">{formatDuration(call.durationSeconds)}</td>
                  <td className="hidden px-5 py-3 text-right md:table-cell">
                    <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground" aria-hidden="true" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={currentPage} pageSize={PAGE_SIZE} total={matches.length} onChange={setPage} />
        </>
      )}
      </Panel>

      <CallSheet call={openCall} onClose={() => setOpenCall(null)} />
    </div>
  );
};

export default Calls;
