import { describe, expect, it } from "vitest";

import {
  calculateAvailableStartTimes,
  doTimeIntervalsOverlap,
  filterAvailableStartTimes,
  filterStartTimesByLeadTime,
  generateCandidateStartTimes,
  getDefaultStartTimesForWeekday,
  getStartTimesWithManualOpenings,
  timeStringToMinutes,
} from "@/lib/availability";

describe("timeStringToMinutes", () => {
  it("converts midnight to zero minutes", () => {
    expect(timeStringToMinutes("00:00")).toBe(0);
  });

  it("converts a daytime value to minutes after midnight", () => {
    expect(timeStringToMinutes("10:15")).toBe(615);
  });

  it("converts the last booking start time", () => {
    expect(timeStringToMinutes("18:00")).toBe(1080);
  });

  it("accepts the latest valid time of day", () => {
    expect(timeStringToMinutes("23:59")).toBe(1439);
  });

  it.each([
    "9:00",
    "24:00",
    "10:60",
    "hello",
    "",
  ])(
    "rejects invalid time value %s",
    (invalidTime) => {
      expect(() =>
        timeStringToMinutes(invalidTime),
      ).toThrow(
        `Invalid time format: ${invalidTime}`,
      );
    },
  );
});

describe("generateCandidateStartTimes", () => {
  it("generates 15-minute start times from 10:00 through 18:00", () => {
    const startTimes =
      generateCandidateStartTimes(
        "10:00",
        "18:00",
        15,
      );

    expect(startTimes).toHaveLength(33);
    expect(startTimes[0]).toBe("10:00");
    expect(startTimes.at(-1)).toBe("18:00");
  });

  it("generates times at the requested interval", () => {
    const startTimes =
      generateCandidateStartTimes(
        "10:00",
        "11:00",
        15,
      );

    expect(startTimes).toEqual([
      "10:00",
      "10:15",
      "10:30",
      "10:45",
      "11:00",
    ]);
  });

  it("rejects a start range in reverse order", () => {
    expect(() =>
      generateCandidateStartTimes(
        "18:00",
        "10:00",
        15,
      ),
    ).toThrow(
      "First start time must not be after last start time",
    );
  });
});

describe("getDefaultStartTimesForWeekday", () => {
  it.each([
    "monday",
    "saturday",
  ] as const)(
    "returns no default slots on %s",
    (weekday) => {
      expect(
        getDefaultStartTimesForWeekday(
          weekday,
        ),
      ).toEqual([]);
    },
  );

  it("generates the normal Tuesday schedule", () => {
    const startTimes =
      getDefaultStartTimesForWeekday(
        "tuesday",
      );

    expect(startTimes).toHaveLength(33);
    expect(startTimes[0]).toBe("10:00");
    expect(startTimes.at(-1)).toBe("18:00");
  });

  it("generates the normal Sunday schedule", () => {
    const startTimes =
      getDefaultStartTimesForWeekday(
        "sunday",
      );

    expect(startTimes).toContain("10:00");
    expect(startTimes).toContain("18:00");
  });
});

describe("doTimeIntervalsOverlap", () => {
  it("detects partially overlapping intervals", () => {
    expect(
      doTimeIntervalsOverlap(
        {
          startMinutes: 600,
          endMinutes: 660,
        },
        {
          startMinutes: 630,
          endMinutes: 690,
        },
      ),
    ).toBe(true);
  });

  it("detects when one interval contains another", () => {
    expect(
      doTimeIntervalsOverlap(
        {
          startMinutes: 600,
          endMinutes: 720,
        },
        {
          startMinutes: 630,
          endMinutes: 660,
        },
      ),
    ).toBe(true);
  });

  it("allows intervals that only touch at the boundary", () => {
    expect(
      doTimeIntervalsOverlap(
        {
          startMinutes: 600,
          endMinutes: 660,
        },
        {
          startMinutes: 660,
          endMinutes: 720,
        },
      ),
    ).toBe(false);
  });

  it("returns false for separated intervals", () => {
    expect(
      doTimeIntervalsOverlap(
        {
          startMinutes: 600,
          endMinutes: 660,
        },
        {
          startMinutes: 720,
          endMinutes: 780,
        },
      ),
    ).toBe(false);
  });

  it("rejects an interval with no duration", () => {
    expect(() =>
      doTimeIntervalsOverlap(
        {
          startMinutes: 600,
          endMinutes: 600,
        },
        {
          startMinutes: 660,
          endMinutes: 720,
        },
      ),
    ).toThrow(
      "Time interval start must be before end",
    );
  });
});

describe("filterAvailableStartTimes", () => {
  it("removes start times that conflict with an existing appointment and buffer", () => {
    const candidateStartTimes = [
      "09:45",
      "10:00",
      "10:15",
      "10:30",
      "10:45",
      "11:00",
      "11:15",
      "11:30",
      "11:45",
      "12:00",
      "12:15",
    ];

    const unavailableIntervals = [
      {
        startMinutes: 660,
        endMinutes: 720,
      },
    ];

    const availableStartTimes =
      filterAvailableStartTimes(
        candidateStartTimes,
        60,
        unavailableIntervals,
        10,
      );

    expect(availableStartTimes).toEqual([
      "09:45",
      "12:15",
    ]);
  });

  it("keeps every candidate when there are no unavailable intervals", () => {
    const candidateStartTimes = [
      "10:00",
      "10:15",
      "10:30",
    ];

    expect(
      filterAvailableStartTimes(
        candidateStartTimes,
        60,
        [],
        10,
      ),
    ).toEqual(candidateStartTimes);
  });

  it("allows appointments to touch when the buffer is zero", () => {
    expect(
      filterAvailableStartTimes(
        ["10:00"],
        60,
        [
          {
            startMinutes: 660,
            endMinutes: 720,
          },
        ],
        0,
      ),
    ).toEqual(["10:00"]);
  });

  it("rejects a zero-minute booking duration", () => {
    expect(() =>
      filterAvailableStartTimes(
        ["10:00"],
        0,
        [],
        10,
      ),
    ).toThrow(
      "Booking duration must be a positive integer",
    );
  });
});

describe("getStartTimesWithManualOpenings", () => {
  it("opens selected times on a normally closed Monday", () => {
    const startTimes =
      getStartTimesWithManualOpenings(
        "monday",
        [
          {
            firstStartTime: "13:00",
            lastStartTime: "14:00",
          },
        ],
      );

    expect(startTimes).toEqual([
      "13:00",
      "13:15",
      "13:30",
      "13:45",
      "14:00",
    ]);
  });

  it("extends the schedule after the normal last start time", () => {
    const startTimes =
      getStartTimesWithManualOpenings(
        "tuesday",
        [
          {
            firstStartTime: "18:00",
            lastStartTime: "19:00",
          },
        ],
      );

    expect(startTimes).toHaveLength(37);
    expect(startTimes[0]).toBe("10:00");
    expect(startTimes.at(-1)).toBe("19:00");
  });

  it("removes duplicate times from overlapping manual openings", () => {
    const startTimes =
      getStartTimesWithManualOpenings(
        "saturday",
        [
          {
            firstStartTime: "13:00",
            lastStartTime: "14:00",
          },
          {
            firstStartTime: "13:30",
            lastStartTime: "14:30",
          },
        ],
      );

    expect(startTimes).toEqual([
      "13:00",
      "13:15",
      "13:30",
      "13:45",
      "14:00",
      "14:15",
      "14:30",
    ]);
  });
});

describe("filterStartTimesByLeadTime", () => {
  it("removes same-day slots less than two hours away", () => {
    const availableStartTimes =
      filterStartTimesByLeadTime(
        "2026-09-04",
        [
          "11:45",
          "12:00",
          "12:15",
        ],
        new Date("2026-09-04T14:00:00Z"),
        "America/Toronto",
        120,
      );

    expect(availableStartTimes).toEqual([
      "12:00",
      "12:15",
    ]);
  });

  it("calculates lead time across midnight", () => {
    const availableStartTimes =
      filterStartTimesByLeadTime(
        "2026-01-16",
        [
          "00:45",
          "01:00",
          "01:15",
        ],
        new Date("2026-01-16T04:00:00Z"),
        "America/Toronto",
        120,
      );

    expect(availableStartTimes).toEqual([
      "01:00",
      "01:15",
    ]);
  });

  it("uses the Toronto date instead of the UTC date", () => {
    const availableStartTimes =
      filterStartTimesByLeadTime(
        "2026-01-01",
        ["00:00"],
        new Date("2026-01-01T02:30:00Z"),
        "America/Toronto",
        120,
      );

    expect(availableStartTimes).toEqual([
      "00:00",
    ]);
  });

  it("rejects a negative lead time", () => {
    expect(() =>
      filterStartTimesByLeadTime(
        "2026-09-04",
        ["12:00"],
        new Date("2026-09-04T14:00:00Z"),
        "America/Toronto",
        -1,
      ),
    ).toThrow(
      "Minimum lead time must be a non-negative integer",
    );
  });
});

describe("calculateAvailableStartTimes", () => {
  it("returns the full default schedule for a future open day", () => {
    const startTimes =
      calculateAvailableStartTimes({
        selectedDate: "2026-09-08",
        bookingDurationMinutes: 60,
        currentInstant: new Date(
          "2026-09-04T14:00:00Z",
        ),
        manualOpenings: [],
        unavailableIntervals: [],
      });

    expect(startTimes).toHaveLength(33);
    expect(startTimes[0]).toBe("10:00");
    expect(startTimes.at(-1)).toBe("18:00");
  });

  it("returns no times for a closed Monday without manual openings", () => {
    const startTimes =
      calculateAvailableStartTimes({
        selectedDate: "2026-09-07",
        bookingDurationMinutes: 60,
        currentInstant: new Date(
          "2026-09-04T14:00:00Z",
        ),
        manualOpenings: [],
        unavailableIntervals: [],
      });

    expect(startTimes).toEqual([]);
  });

  it("returns manually opened times on a closed Monday", () => {
    const startTimes =
      calculateAvailableStartTimes({
        selectedDate: "2026-09-07",
        bookingDurationMinutes: 60,
        currentInstant: new Date(
          "2026-09-04T14:00:00Z",
        ),
        manualOpenings: [
          {
            firstStartTime: "13:00",
            lastStartTime: "14:00",
          },
        ],
        unavailableIntervals: [],
      });

    expect(startTimes).toEqual([
      "13:00",
      "13:15",
      "13:30",
      "13:45",
      "14:00",
    ]);
  });

  it("applies lead time on the selected current day", () => {
    const startTimes =
      calculateAvailableStartTimes({
        selectedDate: "2026-09-08",
        bookingDurationMinutes: 60,
        currentInstant: new Date(
          "2026-09-08T14:00:00Z",
        ),
        manualOpenings: [],
        unavailableIntervals: [],
      });

    expect(startTimes[0]).toBe("12:00");
    expect(startTimes).not.toContain("11:45");
  });

  it("removes times that conflict with an unavailable interval", () => {
    const startTimes =
      calculateAvailableStartTimes({
        selectedDate: "2026-09-08",
        bookingDurationMinutes: 60,
        currentInstant: new Date(
          "2026-09-04T14:00:00Z",
        ),
        manualOpenings: [],
        unavailableIntervals: [
          {
            startMinutes: 660,
            endMinutes: 720,
          },
        ],
      });

    expect(startTimes).not.toContain("10:00");
    expect(startTimes).not.toContain("12:00");
    expect(startTimes).toContain("12:15");
  });

  it("returns no times outside the 90-day booking window", () => {
    const startTimes =
      calculateAvailableStartTimes({
        selectedDate: "2026-12-04",
        bookingDurationMinutes: 60,
        currentInstant: new Date(
          "2026-09-04T14:00:00Z",
        ),
        manualOpenings: [],
        unavailableIntervals: [],
      });

    expect(startTimes).toEqual([]);
  });
});

describe("Stale availability validation", () => {
  const baseInput = {
    selectedDate: "2026-12-15",
    bookingDurationMinutes: 60,
    currentInstant: new Date("2026-12-14T15:00:00Z"),
    manualOpenings: [],
    unavailableIntervals: [
      {
        startMinutes: 720,
        endMinutes: 780,
      },
    ],
  };

  it("allows the selected time before service duration changes", () => {
    const availableTimes =
      calculateAvailableStartTimes(baseInput);

    expect(availableTimes).toContain("10:00");
  });

  it("invalidates the selected time when duration increases", () => {
    const availableTimes =
      calculateAvailableStartTimes({
        ...baseInput,
        bookingDurationMinutes: 150,
      });

    expect(availableTimes).not.toContain("10:00");
  });

  it("preserves the selected time when the new duration still fits", () => {
    const availableTimes =
      calculateAvailableStartTimes({
        ...baseInput,
        bookingDurationMinutes: 90,
      });

    expect(availableTimes).toContain("10:00");
  });

  it("invalidates a previously available time when another booking is added", () => {
    const initialTimes =
      calculateAvailableStartTimes({
        ...baseInput,
        unavailableIntervals: [],
      });

    expect(initialTimes).toContain("10:00");

    const updatedTimes =
      calculateAvailableStartTimes({
        ...baseInput,
        unavailableIntervals: [
          {
            startMinutes: 600,
            endMinutes: 660,
          },
        ],
      });

    expect(updatedTimes).not.toContain("10:00");
  });

  it("invalidates a selected time when the minimum lead time is no longer met", () => {
    const initialTimes =
      calculateAvailableStartTimes({
        ...baseInput,
        currentInstant: new Date("2026-12-15T13:00:00Z"),
        unavailableIntervals: [],
      });

    expect(initialTimes).toContain("10:00");

    const updatedTimes =
      calculateAvailableStartTimes({
        ...baseInput,
        currentInstant: new Date("2026-12-15T13:01:00Z"),
        unavailableIntervals: [],
      });

    expect(updatedTimes).not.toContain("10:00");
  });
});