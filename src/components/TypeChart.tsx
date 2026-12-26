import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { useTranslation } from "react-i18next";
import { countBy } from "@/lib/stats";
import { translateAppointmentType } from "@/lib/translations";
import type { Appointment, AppointmentType } from "@/types";

const COLORS: [AppointmentType, string][] = [
  ["regular", "hsl(var(--chart))"],
  ["follow_up", "hsl(var(--chart-follow-up))"],
  ["emergency", "hsl(var(--chart-emergency))"],
];

/** Share of each appointment type. Every slice is named and counted beside the ring. */
export const TypeChart = ({ appointments }: { appointments: Appointment[] }) => {
  const { t } = useTranslation();
  const counts = countBy(appointments, (appointment) => appointment.type);
  const slices = COLORS.map(([type, color]) => ({ type, color, value: counts.get(type) ?? 0 }));

  return (
    <div className="flex flex-1 flex-wrap items-center justify-center gap-x-8 gap-y-4 px-5 pb-6">
      <div className="relative h-52 w-52" aria-hidden="true">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={slices.filter((slice) => slice.value > 0)}
              dataKey="value"
              innerRadius="68%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              stroke="hsl(var(--card))"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {slices.filter((slice) => slice.value > 0).map((slice) => <Cell key={slice.type} fill={slice.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <p className="absolute inset-0 flex items-center justify-center font-mono text-3xl font-medium tracking-[-0.04em]">{appointments.length}</p>
      </div>
      <dl className="min-w-40 flex-1 space-y-2.5">
        {slices.map(({ type, color, value }) => (
          <div key={type} className="flex items-center gap-2.5">
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
            <dt>{translateAppointmentType(type, t)}</dt>
            <dd className="ml-auto font-mono font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
