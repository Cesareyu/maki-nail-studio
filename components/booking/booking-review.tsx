import type { BookingGuestDraft } from "@/types/booking";
import type { Service, ServiceBundle } from "@/data/services";
import { calculateGuestBookingSummary } from "@/lib/booking-summary";
import {
  formatBookingDate,
  formatBookingTime,
  calculateBookingEndTime,
} from "@/lib/booking-display";

type BookingReviewProps = {
  guests: BookingGuestDraft[];
  services: Service[];
  bundles: ServiceBundle[];
  selectedDate: string | null;
  selectedStartTime: string | null;
  email: string;
  notes: string;
  onBack: () => void;
};

export function BookingReview({
  guests,
  services,
  bundles,
  selectedDate,
  selectedStartTime,
  email,
  notes,
  onBack,
}: BookingReviewProps) {
  const guestSummaries = guests.map((guest) => ({
    guest,
    summary: calculateGuestBookingSummary(
      guest.selectedServiceIds,
      services,
      bundles,
    ),
  }));

  const totalPriceCents = guestSummaries.reduce(
    (total, item) => total + item.summary.finalPriceCents,
    0,
  );

  const totalDurationMinutes = guestSummaries.reduce(
    (total, item) => total + item.summary.finalDurationMinutes,
    0,
  );

  const totalSavingsCents = guestSummaries.reduce(
    (total, item) => total + item.summary.savingsCents,
    0,
  );

    return (
    <section className="mx-auto max-w-4xl space-y-6 px-6 pb-16 text-[#2d2523]">

      {/* Appointment details */}
      <div className="rounded-3xl border border-[#eadfdc] bg-white p-6">
        <h2 className="mb-4 text-xl font-semibold text-[#2d2523]">
          Appointment details
        </h2>

        <div className="space-y-2 text-[#6f6561]">
          <p>
  Date:{" "}
  {selectedDate
    ? formatBookingDate(selectedDate)
    : "Not selected"}
</p>

<p>
  Start time:{" "}
  {selectedStartTime
    ? formatBookingTime(selectedStartTime)
    : "Not selected"}
</p>

<p>
  Estimated end time:{" "}
  {selectedStartTime
    ? formatBookingTime(
        calculateBookingEndTime(
          selectedStartTime,
          totalDurationMinutes,
        ),
      )
    : "Not available"}
</p>
          <p>Number of guests: {guests.length}</p>
          <p>Total duration: {totalDurationMinutes} minutes</p>
        </div>
      </div>

      {/* Guest service summaries */}
      {guestSummaries.map(({ guest, summary }, index) => (
        <div
          key={guest.id}
          className="rounded-3xl border border-[#eadfdc] bg-white p-6"
        >
          <h2 className="mb-2 text-xl font-semibold text-[#2d2523]">
            Guest {index + 1}: {guest.name}
          </h2>

          <p className="mb-4 text-sm text-[#6f6561]">
            Phone: {guest.phone}
          </p>

          <div className="space-y-3">
            {summary.selectedServices.map((service) => (
              <div
                key={service.id}
                className="flex justify-between gap-4"
              >
                <span>{service.name}</span>
                <span>${(service.priceCents / 100).toFixed(2)}</span>
              </div>
            ))}
          </div>

          {summary.matchingBundle && (
            <div className="mt-4 rounded-xl bg-green-50 p-3 text-green-800">
              <p>{summary.matchingBundle.name}</p>
              <p>
                You save ${(summary.savingsCents / 100).toFixed(2)}
              </p>
            </div>
          )}

          <div className="mt-4 space-y-2 border-t border-[#eadfdc] pt-4">
            <div className="flex justify-between">
              <span>Duration</span>
              <span>{summary.finalDurationMinutes} minutes</span>
            </div>

            <div className="flex justify-between font-semibold">
              <span>Guest subtotal</span>
              <span>
                ${(summary.finalPriceCents / 100).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      ))}

      {/* Contact information */}
      <div className="rounded-3xl border border-[#eadfdc] bg-white p-6">
        <h2 className="mb-4 text-xl font-semibold text-[#2d2523]">
          Contact information
        </h2>

        <p>Email: {email}</p>

        <h3 className="mb-2 mt-4 font-semibold">
          Additional notes
        </h3>

        <p className="whitespace-pre-wrap text-[#6f6561]">
          {notes || "No additional notes"}
        </p>
      </div>

      {/* Booking total */}
      <div className="rounded-3xl border border-[#eadfdc] bg-white p-6">
        <h2 className="mb-4 text-xl font-semibold text-[#2d2523]">
          Booking total
        </h2>

        {totalSavingsCents > 0 && (
          <div className="mb-3 flex justify-between text-green-700">
            <span>Total savings</span>
            <span>${(totalSavingsCents / 100).toFixed(2)}</span>
          </div>
        )}

        <div className="flex justify-between text-2xl font-semibold">
          <span>Estimated total</span>
          <span>${(totalPriceCents / 100).toFixed(2)} CAD</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="w-full rounded-full border border-[#2d2523] px-6 py-3 font-semibold text-[#2d2523]"
      >
        Back to details
      </button>

    </section>
  );
}