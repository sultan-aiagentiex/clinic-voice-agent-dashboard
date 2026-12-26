import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTranslation } from "react-i18next";

export interface ChartPoint {
  /** Short label under the column. */
  label: string;
  /** Full label for the tooltip and the table. */
  name: string;
  value: number;
}

interface ChartProps {
  title: string;
  description?: string;
  /** What the numbers count, such as "Calls". */
  unit: string;
  data: ChartPoint[];
}

const DataTable = ({ title, unit, data }: ChartProps) => {
  const { t } = useTranslation();
  return (
    <details className="mt-3 text-sm">
      <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">{t("analytics.showNumbers")}</summary>
      <div className="mt-2 max-h-64 overflow-y-auto">
        <table className="w-full max-w-sm">
          <caption className="sr-only">{title}</caption>
          <tbody className="divide-y">
            {data.map((point) => (
              <tr key={point.name}>
                <th scope="row" className="py-1.5 text-left font-normal">{point.name}</th>
                <td className="py-1.5 text-right font-mono">{point.value} <span className="sr-only">{unit}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
};

const ChartHeading = ({ title, description }: Pick<ChartProps, "title" | "description">) => (
  <>
    <h2 className="text-lg font-semibold">{title}</h2>
    {description && <p className="text-sm text-muted-foreground">{description}</p>}
  </>
);

/** Columns, for values over time. */
export const ColumnChart = (props: ChartProps) => {
  const { title, description, unit, data } = props;
  return (
    <section>
      <ChartHeading title={title} description={description} />
      <div className="mt-5 h-52" aria-hidden="true">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -28 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: "hsl(var(--input))" }}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12, fontFamily: "IBM Plex Mono" }}
              minTickGap={8}
              // A month of days gets one label a week
              interval={data.length > 20 ? 6 : "preserveStart"}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12, fontFamily: "IBM Plex Mono" }}
            />
            <Tooltip
              cursor={{ fill: "hsl(var(--accent))" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0].payload as ChartPoint;
                return (
                  <div className="rounded-md border bg-popover px-3 py-2 text-sm shadow-md">
                    <p className="text-muted-foreground">{point.name}</p>
                    <p className="font-semibold">{unit}: {point.value}</p>
                  </div>
                );
              }}
            />
            <Bar dataKey="value" fill="hsl(var(--chart))" radius={[3, 3, 0, 0]} maxBarSize={36} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable {...props} />
    </section>
  );
};

/** Horizontal bars, for comparing named groups. The numbers are printed, so no separate table is needed. */
export const BarList = ({ title, description, unit, data }: ChartProps) => {
  const max = Math.max(1, ...data.map((point) => point.value));
  return (
    <section>
      <ChartHeading title={title} description={description} />
      <dl className="mt-4 space-y-3">
        {data.map((point) => (
          <div key={point.name}>
            <div className="flex justify-between gap-4 text-sm">
              <dt>{point.label}</dt>
              <dd className="font-mono font-medium">{point.value} <span className="sr-only">{unit}</span></dd>
            </div>
            <div className="mt-1 h-2 rounded-r bg-muted" aria-hidden="true">
              <div className="h-full rounded-r bg-chart" style={{ width: `${(point.value / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
};
