/** Small pieces that every page shares. */
import { useEffect, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const PageHeader = ({ title, description, children }: {
  title: string;
  description?: string;
  children?: ReactNode;
}) => {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = `${title} | ${t("common.appName")}`;
  }, [title, t]);

  return (
  <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div>
      <h1 className="text-2xl font-semibold tracking-[-0.03em]">{title}</h1>
      {description && <p className="mt-1 text-muted-foreground">{description}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </header>
  );
};

/** White box that holds one topic. */
export const Panel = ({ title, description, action, className, children }: {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <section className={cn("overflow-hidden rounded-lg border bg-card", className)}>
    {title && (
      <div className="flex items-baseline justify-between gap-4 px-5 pb-3 pt-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
    )}
    {children}
  </section>
);

/** Initials in a circle, or a phone for callers without a name. */
export const PersonAvatar = ({ name }: { name: string }) => {
  const initials = name.split(/\s+/).filter((word) => /^\p{L}/u.test(word)).map((word) => word[0]);
  return (
    <Avatar className="h-9 w-9" aria-hidden="true">
      <AvatarFallback className="border border-edge bg-secondary font-mono text-xs font-medium text-muted-foreground">
        {initials.length ? `${initials[0]}${initials.length > 1 ? initials[initials.length - 1] : ""}` : <Phone className="h-4 w-4" strokeWidth={1.7} />}
      </AvatarFallback>
    </Avatar>
  );
};

/** One number with its comparison. Sits in a grid with one-pixel gaps, so the cells share their lines. */
export const StatCard = ({ label, value, note, isLoss }: {
  label: string;
  value: string | number;
  note: string;
  /** Marks the number that counts lost visits. */
  isLoss?: boolean;
}) => (
  <div className="relative bg-card px-4 py-4 sm:px-5">
    <dt className="label">{label}</dt>
    <dd className="mt-3 font-mono text-3xl font-medium tracking-[-0.04em]">{value}</dd>
    <dd className="mt-2 text-sm text-muted-foreground">{note}</dd>
    {isLoss && value !== 0 && <dd aria-hidden="true" className="absolute bottom-0 left-4 h-[3px] w-7 bg-destructive sm:left-5" />}
  </div>
);

export const EmptyState = ({ title, description, children }: {
  title: string;
  description?: string;
  children?: ReactNode;
}) => (
  <div className="p-6">
    <p className="font-medium">{title}</p>
    {description && <p className="mt-1 max-w-prose text-sm text-muted-foreground">{description}</p>}
    {children && <div className="mt-4">{children}</div>}
  </div>
);

export const LoadError = ({ onRetry }: { onRetry: () => void }) => {
  const { t } = useTranslation();
  return (
    <div role="alert">
      <EmptyState title={t("common.loadFailed")} description={t("common.loadFailedHelp")}>
        <Button variant="outline" size="sm" onClick={onRetry}>{t("common.tryAgain")}</Button>
      </EmptyState>
    </div>
  );
};

export const ListSkeleton = ({ rows = 6 }: { rows?: number }) => {
  const { t } = useTranslation();
  return (
    <div role="status" aria-label={t("common.loading")} className="divide-y px-5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-6 py-4">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="ml-auto h-4 w-24" />
        </div>
      ))}
    </div>
  );
};

export const Pager = ({ page, pageSize, total, onChange }: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) => {
  const { t } = useTranslation();
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;

  return (
    <nav aria-label={t("common.pages")} className="flex items-center justify-between border-t px-5 py-3">
      <p className="text-sm text-muted-foreground">
        {t("common.showing", { from: (page - 1) * pageSize + 1, to: Math.min(page * pageSize, total), total })}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page === 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft /> {t("common.previous")}
        </Button>
        <Button variant="outline" size="sm" disabled={page === pages} onClick={() => onChange(page + 1)}>
          {t("common.next")} <ChevronRight />
        </Button>
      </div>
    </nav>
  );
};
