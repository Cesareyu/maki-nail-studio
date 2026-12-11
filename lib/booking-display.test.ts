import { describe, expect, it } from "vitest";

import {
  formatBookingDate,
  formatBookingTime,
  calculateBookingEndTime,
} from "@/lib/booking-display";

describe("formatBookingDate", () => {
  it("formats a booking date correctly", () => {
    expect(formatBookingDate("2026-12-13")).toBe(
      "Sunday, December 13, 2026",
    );
  });

  it("formats the first day of a new year", () => {
    expect(formatBookingDate("2027-01-01")).toBe(
      "Friday, January 1, 2027",
    );
  });

  it("formats a leap day correctly", () => {
    expect(formatBookingDate("2028-02-29")).toBe(
      "Tuesday, February 29, 2028",
    );
  });
});

describe("formatBookingTime", () => {
  it("formats a morning time", () => {
    expect(formatBookingTime("10:30")).toBe("10:30 AM");
  });

  it("formats an afternoon time", () => {
    expect(formatBookingTime("14:30")).toBe("2:30 PM");
  });

  it("formats noon correctly", () => {
    expect(formatBookingTime("12:00")).toBe("12:00 PM");
  });

  it("formats midnight correctly", () => {
    expect(formatBookingTime("00:00")).toBe("12:00 AM");
  });

  it("preserves leading zeros in minutes", () => {
    expect(formatBookingTime("09:05")).toBe("9:05 AM");
  });
});

describe("calculateBookingEndTime", () => {
  it("calculates a 60-minute appointment", () => {
    expect(calculateBookingEndTime("10:00", 60)).toBe(
      "11:00",
    );
  });

  it("calculates a 90-minute appointment", () => {
    expect(calculateBookingEndTime("10:30", 90)).toBe(
      "12:00",
    );
  });

  it("calculates an appointment crossing noon", () => {
    expect(calculateBookingEndTime("11:45", 90)).toBe(
      "13:15",
    );
  });

  it("calculates a multi-hour appointment", () => {
    expect(calculateBookingEndTime("14:30", 180)).toBe(
      "17:30",
    );
  });

  it("handles a zero-minute duration", () => {
    expect(calculateBookingEndTime("10:15", 0)).toBe(
      "10:15",
    );
  });

  it("wraps the clock time across midnight", () => {
    expect(calculateBookingEndTime("23:30", 60)).toBe(
      "00:30",
    );
  });
});