"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { RouterOutputs } from "@calcom/trpc/react";
import { trpc } from "@calcom/trpc/react";
import classNames from "@calcom/ui/classNames";
import { useInsightsBookingParameters } from "@calcom/web/modules/insights/hooks/useInsightsBookingParameters";
import type { ReactElement } from "react";
import { useMemo } from "react";

import { ChartCard } from "../ChartCard";

type PopularTimeSlot = RouterOutputs["viewer"]["insights"]["popularTimeSlotsStats"][number];

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const HOURS: number[] = Array.from({ length: 24 }, (_, hour) => hour);

const getIntensityClass = (count: number, maxCount: number): string => {
  if (count === 0 || maxCount === 0) return "bg-subtle";
  const ratio = count / maxCount;
  if (ratio <= 0.25) return "bg-blue-200 dark:bg-blue-950";
  if (ratio <= 0.5) return "bg-blue-400 dark:bg-blue-800";
  if (ratio <= 0.75) return "bg-blue-500 dark:bg-blue-600";
  return "bg-blue-700 dark:bg-blue-500";
};

const formatHourHeader = (hour: number): string => {
  if (hour % 3 === 0) {
    return hour.toString().padStart(2, "0");
  }
  return "";
};

export const PopularTimeSlotsHeatmapContent = ({ data }: { data: PopularTimeSlot[] }): ReactElement => {
  const { t } = useLocale();

  const { cellMap, maxCount } = useMemo(() => {
    const map = new Map<string, number>();
    let max = 0;
    for (const item of data) {
      map.set(`${item.dayOfWeek}-${item.hour}`, item.count);
      if (item.count > max) {
        max = item.count;
      }
    }
    return { cellMap: map, maxCount: max };
  }, [data]);

  if (maxCount === 0) {
    return (
      <div className="text-default flex h-60 text-center">
        <p className="m-auto text-sm font-light">{t("insights_no_data_found_for_filter")}</p>
      </div>
    );
  }

  return (
    <div className="mt-4 overflow-x-auto">
      <div className="min-w-[600px]">
        <div className="text-subtle mb-1 grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 text-[10px]">
          <div />
          {HOURS.map((hour) => (
            <div key={hour} className="text-center">
              {formatHourHeader(hour)}
            </div>
          ))}
        </div>
        <div className="space-y-1">
          {DAY_LABELS.map((dayLabel, dayOfWeek) => (
            <div key={dayLabel} className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] items-center gap-1">
              <div className="text-subtle pr-1 text-right text-xs font-medium">{dayLabel}</div>
              {HOURS.map((hour) => {
                const count = cellMap.get(`${dayOfWeek}-${hour}`) ?? 0;
                const label = `${dayLabel} ${hour.toString().padStart(2, "0")}:00 — ${count} ${t("bookings")}`;
                return (
                  <div
                    key={hour}
                    title={label}
                    aria-label={label}
                    className={classNames(
                      "h-6 rounded-sm transition-opacity hover:opacity-80",
                      getIntensityClass(count, maxCount)
                    )}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PopularTimeSlotsHeatmap = (): ReactElement => {
  const { t } = useLocale();
  const insightsBookingParams = useInsightsBookingParameters();

  const { data, isSuccess, isPending, isError } = trpc.viewer.insights.popularTimeSlotsStats.useQuery(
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
    <ChartCard title={t("popular_time_slots")} isPending={isPending} isError={isError}>
      {isSuccess && data && <PopularTimeSlotsHeatmapContent data={data} />}
    </ChartCard>
  );
};
