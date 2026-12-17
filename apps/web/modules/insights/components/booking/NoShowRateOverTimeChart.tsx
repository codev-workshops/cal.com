"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { RouterOutputs } from "@calcom/trpc/react";
import { trpc } from "@calcom/trpc/react";
import { useInsightsBookingParameters } from "@calcom/web/modules/insights/hooks/useInsightsBookingParameters";
import { useToggleableLegend } from "@calcom/web/modules/insights/hooks/useToggleableLegend";
import type { ReactElement } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartCard } from "../ChartCard";

const COLOR = {
  COMBINED: "#ef4444",
  HOST: "#64748b",
  GUEST: "#f97316",
};

const SERIES_CONFIG = [
  { key: "combinedNoShowRate", labelKey: "no_show_rate_overall", color: COLOR.COMBINED },
  { key: "hostNoShowRate", labelKey: "no_show_rate_host", color: COLOR.HOST },
  { key: "guestNoShowRate", labelKey: "no_show_rate_guest", color: COLOR.GUEST },
] as const;

type NoShowRateOverTimeData = RouterOutputs["viewer"]["insights"]["noShowRateOverTime"][number];

type LegendSeriesItem = {
  label: string;
  color: string;
  dataKey: (typeof SERIES_CONFIG)[number]["key"];
};

const formatPercentageTick = (value: number): string => `${value}%`;

const CustomTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    value: number;
    dataKey: string;
    name: string;
    color: string;
    payload: NoShowRateOverTimeData;
  }>;
}): ReactElement | null => {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="bg-default text-inverted border-subtle rounded-lg border p-3 shadow-lg">
      <p className="text-default font-medium">{payload[0].payload.formattedDateFull}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} style={{ color: entry.color }}>
          {entry.name}: {entry.value.toFixed(1)}%
        </p>
      ))}
    </div>
  );
};

const NoShowRateChartContent = ({
  data,
  legend,
  enabledLegend,
}: {
  data: NoShowRateOverTimeData[];
  legend: LegendSeriesItem[];
  enabledLegend: Array<{ label: string; color: string }>;
}): ReactElement => {
  const { t } = useLocale();
  const isEmpty = !data.length || data.every((item) => item.totalBookings === 0);

  if (isEmpty) {
    return (
      <div className="text-default flex h-60 text-center">
        <p className="m-auto text-sm font-light">{t("insights_no_data_found_for_filter")}</p>
      </div>
    );
  }

  return (
    <div className="linechart ml-4 mt-4 h-80 sm:ml-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 30, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="Month" className="text-xs" axisLine={false} tickLine={false} />
          <YAxis
            allowDecimals={true}
            className="text-xs opacity-50"
            axisLine={false}
            tickLine={false}
            tickFormatter={formatPercentageTick}
            domain={[0, 100]}
          />
          <Tooltip content={<CustomTooltip />} />
          {enabledLegend.map((item) => {
            const series = legend.find((entry) => entry.label === item.label);
            if (!series) return null;
            return (
              <Line
                key={series.dataKey}
                type="linear"
                dataKey={series.dataKey}
                name={series.label}
                stroke={series.color}
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
                animationDuration={1000}
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export const NoShowRateOverTimeChart = (): ReactElement => {
  const { t } = useLocale();
  const insightsBookingParams = useInsightsBookingParameters();

  const legend: LegendSeriesItem[] = SERIES_CONFIG.map((item) => ({
    label: t(item.labelKey),
    color: item.color,
    dataKey: item.key,
  }));

  const { enabledLegend, toggleSeries } = useToggleableLegend(legend);

  const { data, isSuccess, isPending, isError } = trpc.viewer.insights.noShowRateOverTime.useQuery(
    insightsBookingParams,
    {
      staleTime: 180000,
      refetchOnWindowFocus: false,
      trpc: {
        context: { skipBatch: true },
      },
    }
  );

  return (
    <ChartCard
      title={t("no_show_rate_over_time")}
      className="h-full"
      legend={legend}
      enabledLegend={enabledLegend}
      onSeriesToggle={toggleSeries}
      isPending={isPending}
      isError={isError}>
      {isSuccess && data && (
        <NoShowRateChartContent data={data} legend={legend} enabledLegend={enabledLegend} />
      )}
    </ChartCard>
  );
};
