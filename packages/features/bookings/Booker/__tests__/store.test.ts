import { BookerLayouts } from "@calcom/prisma/zod-utils";
import { describe, expect, it } from "vitest";

import type { GetBookingType } from "../../lib/get-booking";
import type { StoreInitializeType } from "../store";
import { createBookerStore } from "../store";

const baseInit: StoreInitializeType = {
  username: "pro",
  eventSlug: "multiple-duration",
  eventId: 1,
  layout: BookerLayouts.MONTH_VIEW,
  durationConfig: [30, 75, 90],
};

const booking30m = {
  startTime: new Date("2026-12-24T15:00:00.000Z"),
  endTime: new Date("2026-12-24T15:30:00.000Z"),
  attendees: [{ email: "attendee@example.com", name: "Attendee" }],
  responses: { email: "attendee@example.com" },
} as NonNullable<GetBookingType>;

describe("BookerStore initialize duration selection", () => {
  it("defaults to the originally booked duration when rescheduling", () => {
    const store = createBookerStore();
    store.getState().initialize({ ...baseInit, rescheduleUid: "abc123", bookingData: booking30m });
    expect(store.getState().selectedDuration).toBe(30);
  });

  it("leaves selectedDuration unset for a regular booking", () => {
    const store = createBookerStore();
    store.getState().initialize({ ...baseInit });
    expect(store.getState().selectedDuration).toBeNull();
  });

  it("ignores a booked duration that is no longer offered", () => {
    const store = createBookerStore();
    store.getState().initialize({
      ...baseInit,
      rescheduleUid: "abc123",
      bookingData: {
        ...booking30m,
        endTime: new Date("2026-12-24T15:20:00.000Z"),
      } as NonNullable<GetBookingType>,
    });
    expect(store.getState().selectedDuration).toBeNull();
  });

  it("ignores a missing booking when rescheduling", () => {
    const store = createBookerStore();
    store.getState().initialize({ ...baseInit, rescheduleUid: "abc123", bookingData: null });
    expect(store.getState().selectedDuration).toBeNull();
  });

  it("ignores bookingData without rescheduleUid", () => {
    const store = createBookerStore();
    store.getState().initialize({ ...baseInit, bookingData: booking30m });
    expect(store.getState().selectedDuration).toBeNull();
  });
});
