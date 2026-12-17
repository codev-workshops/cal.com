import type { DateRange } from "@calcom/features/insights/server/insightsDateUtils";
import type { PrismaClient } from "@calcom/prisma";
import { Prisma } from "@calcom/prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { InsightsBookingBaseService } from "../InsightsBookingBaseService";

const createTestService = (queryRawMock: ReturnType<typeof vi.fn>): InsightsBookingBaseService => {
  const mockPrisma = {
    $queryRaw: queryRawMock,
  } as unknown as PrismaClient;

  const service = new InsightsBookingBaseService({
    prisma: mockPrisma,
    options: {
      scope: "user",
      userId: 1,
      orgId: null,
    },
    filters: {},
  });

  vi.spyOn(service, "getBaseConditions").mockResolvedValue(Prisma.sql`"userId" = 1`);

  return service;
};

const sampleDateRanges: DateRange[] = [
  {
    startDate: "2025-01-01T00:00:00.000Z",
    endDate: "2025-01-07T23:59:59.999Z",
    formattedDate: "Jan 1",
    formattedDateFull: "Jan 1 - Jan 7, 2025",
  },
  {
    startDate: "2025-01-08T00:00:00.000Z",
    endDate: "2025-01-14T23:59:59.999Z",
    formattedDate: "Jan 8",
    formattedDateFull: "Jan 8 - Jan 14, 2025",
  },
];

describe("InsightsBookingBaseService analytics methods", () => {
  let queryRawMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    queryRawMock = vi.fn();
  });

  describe("getNoShowRateOverTimeStats", () => {
    it("returns empty array when dateRanges is empty without querying DB", async () => {
      const service = createTestService(queryRawMock);

      const result = await service.getNoShowRateOverTimeStats({
        timeZone: "UTC",
        dateRanges: [],
      });

      expect(result).toEqual([]);
      expect(queryRawMock).not.toHaveBeenCalled();
    });

    it("computes host, guest, and combined no-show rates and zero-fills empty buckets", async () => {
      queryRawMock.mockResolvedValue([
        {
          date: new Date("2025-01-02T00:00:00.000Z"),
          totalBookings: 4,
          hostNoShows: 1,
          guestNoShows: 1,
          combinedNoShows: 2,
        },
        {
          date: new Date("2025-01-05T00:00:00.000Z"),
          totalBookings: 6,
          hostNoShows: 0,
          guestNoShows: 1,
          combinedNoShows: 1,
        },
      ]);

      const service = createTestService(queryRawMock);

      const result = await service.getNoShowRateOverTimeStats({
        timeZone: "UTC",
        dateRanges: sampleDateRanges,
      });

      expect(service.getBaseConditions).toHaveBeenCalledOnce();
      expect(queryRawMock).toHaveBeenCalledOnce();
      expect(result).toEqual([
        {
          formattedDateFull: "Jan 1 - Jan 7, 2025",
          Month: "Jan 1",
          totalBookings: 10,
          hostNoShows: 1,
          guestNoShows: 2,
          combinedNoShows: 3,
          hostNoShowRate: 10,
          guestNoShowRate: 20,
          combinedNoShowRate: 30,
        },
        {
          formattedDateFull: "Jan 8 - Jan 14, 2025",
          Month: "Jan 8",
          totalBookings: 0,
          hostNoShows: 0,
          guestNoShows: 0,
          combinedNoShows: 0,
          hostNoShowRate: 0,
          guestNoShowRate: 0,
          combinedNoShowRate: 0,
        },
      ]);
    });
  });

  describe("getBookingLeadTimeStats", () => {
    it("returns empty array when dateRanges is empty without querying DB", async () => {
      const service = createTestService(queryRawMock);

      const result = await service.getBookingLeadTimeStats({
        timeZone: "UTC",
        dateRanges: [],
      });

      expect(result).toEqual([]);
      expect(queryRawMock).not.toHaveBeenCalled();
    });

    it("computes weighted average lead time hours per bucket and zero-fills gaps", async () => {
      queryRawMock.mockResolvedValue([
        {
          date: new Date("2025-01-02T00:00:00.000Z"),
          count: 1,
          totalLeadTimeHours: 10,
        },
        {
          date: new Date("2025-01-03T00:00:00.000Z"),
          count: 3,
          totalLeadTimeHours: 90,
        },
      ]);

      const service = createTestService(queryRawMock);

      const result = await service.getBookingLeadTimeStats({
        timeZone: "UTC",
        dateRanges: sampleDateRanges,
      });

      expect(service.getBaseConditions).toHaveBeenCalledOnce();
      expect(result).toEqual([
        {
          formattedDateFull: "Jan 1 - Jan 7, 2025",
          Month: "Jan 1",
          averageLeadTimeHours: 25,
          count: 4,
        },
        {
          formattedDateFull: "Jan 8 - Jan 14, 2025",
          Month: "Jan 8",
          averageLeadTimeHours: 0,
          count: 0,
        },
      ]);
    });
  });

  describe("getPopularTimeSlotsStats", () => {
    it("returns a complete 7x24 zero-filled matrix with populated booking counts", async () => {
      queryRawMock.mockResolvedValue([
        { dayOfWeek: 1, hour: 9, count: 12 },
        { dayOfWeek: 3, hour: 14, count: 7 },
      ]);

      const service = createTestService(queryRawMock);

      const result = await service.getPopularTimeSlotsStats({ timeZone: "UTC" });

      expect(service.getBaseConditions).toHaveBeenCalledOnce();
      expect(result).toHaveLength(168);
      expect(result.find((slot) => slot.dayOfWeek === 1 && slot.hour === 9)).toEqual({
        dayOfWeek: 1,
        hour: 9,
        count: 12,
      });
      expect(result.find((slot) => slot.dayOfWeek === 3 && slot.hour === 14)).toEqual({
        dayOfWeek: 3,
        hour: 14,
        count: 7,
      });
      expect(result.find((slot) => slot.dayOfWeek === 0 && slot.hour === 0)).toEqual({
        dayOfWeek: 0,
        hour: 0,
        count: 0,
      });
    });
  });
});
