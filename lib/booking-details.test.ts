import { describe, expect, it } from "vitest";

import {
  areGuestDetailsComplete,
  isValidEmailAddress,
  isValidPhoneNumber,
} from "@/lib/booking-details";
import type { BookingGuestDraft } from "@/types/booking";

function createGuest(
  changes: Partial<BookingGuestDraft> = {},
): BookingGuestDraft {
  return {
    id: "guest-1",
    name: "Cesare He",
    phone: "613-876-5760",
    selectedServiceIds: ["spa-manicure"],
    technicianId: null,
    ...changes,
  };
}

describe("isValidPhoneNumber", () => {
  it("accepts a formatted phone number", () => {
    expect(
      isValidPhoneNumber("(613) 876-5760"),
    ).toBe(true);
  });

  it("rejects a phone number that is too short", () => {
    expect(isValidPhoneNumber("12345")).toBe(false);
  });
});

describe("isValidEmailAddress", () => {
  it("accepts a valid email address", () => {
    expect(
      isValidEmailAddress("guest@example.com"),
    ).toBe(true);
  });

  it("rejects an invalid email address", () => {
    expect(
      isValidEmailAddress("guest@example"),
    ).toBe(false);
  });
});

describe("areGuestDetailsComplete", () => {
  it("accepts guests with names and phone numbers", () => {
    expect(
      areGuestDetailsComplete([
        createGuest(),
        createGuest({
          id: "guest-2",
          name: "Second Guest",
          phone: "416-555-0100",
        }),
      ]),
    ).toBe(true);
  });

  it("rejects a guest with missing details", () => {
    expect(
      areGuestDetailsComplete([
        createGuest({
          name: "",
          phone: "",
        }),
      ]),
    ).toBe(false);
  });
});