"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { RouterOutputs } from "@calcom/trpc/react";
import { trpc } from "@calcom/trpc/react";
import { useInsightsBookingParameters } from "@calcom/web/modules/insights/hooks/useInsightsBookingParameters";
import type { ReactElement } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartCard } from "../ChartCard";

const COLOR = {
  LEAD_TIME: "#8b5cf6",
};

type BookingLeadTimeData = RouterOutputs["viewer"]["insights"]["bookingLeadTimeStats"][number];

const formatLeadTime = (hours: number): string => {
  if (!hours || hours <= 0) return "0h";
  if (hours < 1) {
    return `${Math.round(hours * 60)}m`;
  }
  if (hours < 24) {
    return `${hours.toFixed(1)}h`;
  }
  return `${(hours / 24).toFixed(1)}d`;
};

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
    payload: BookingLeadTimeData;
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
          {entry.name}: {formatLeadTime(entry.value)}
        </p>
      ))}
    </div>
  );
};

const BookingLeadTimeChartContent = ({ data }: { data: BookingLeadTimeData[] }): ReactElement => {
  const { t } = useLocale();
  const isEmpty = !data.length || data.every((item) => item.count === 0);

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
            allowDecimals={false}
            className="text-xs opacity-50"
            axisLine={false}
            tickLine={false}
            tickFormatter={formatLeadTime}
          />
          <Tooltip content={<CustomTooltip />} />
          <Line
            type="linear"
            dataKey="averageLeadTimeHours"
            name={t("average_lead_time")}
            stroke={COLOR.LEAD_TIME}
            strokeWidth={2}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
            animationDuration={1000}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export const BookingLeadTimeChart = (): ReactElement => {
  const { t } = useLocale();
  const insightsBookingParams = useInsightsBookingParameters();

  const { data, isSuccess, isPending, isError } = trpc.viewer.insights.bookingLeadTimeStats.useQuery(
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
    <ChartCard title={t("booking_lead_time")} className="h-full" isPending={isPending} isError={isError}>
      {isSuccess && data && <BookingLeadTimeChartContent data={data} />}
    </ChartCard>
  );
};
