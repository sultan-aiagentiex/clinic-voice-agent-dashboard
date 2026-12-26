import { Ban, Check, CircleCheck, Clock, UserX, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { translateStatus } from "@/lib/translations";
import { cn } from "@/lib/utils";
import type { AppointmentStatus } from "@/types";

const STYLES: Record<AppointmentStatus, { icon: LucideIcon; className: string }> = {
  "Confirmed": { icon: CircleCheck, className: "text-success" },
  "Pending": { icon: Clock, className: "text-warning" },
  "Completed": { icon: Check, className: "text-muted-foreground" },
  "Cancelled": { icon: Ban, className: "text-muted-foreground" },
  "No-show": { icon: UserX, className: "text-destructive" },
};

export const StatusLabel = ({ status }: { status: AppointmentStatus }) => {
  const { t } = useTranslation();
  const { icon: Icon, className } = STYLES[status];
  return (
    <span className={cn("inline-flex items-center align-middle gap-1.5 whitespace-nowrap text-sm", className)}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {translateStatus(status, t)}
    </span>
  );
};
