import type { BookingGuestDraft } from "@/types/booking";

export function isValidPhoneNumber(
  phoneNumber: string,
): boolean {
  const digits = phoneNumber.replace(/\D/g, "");

  return digits.length >= 10 && digits.length <= 15;
}

export function isValidEmailAddress(
  emailAddress: string,
): boolean {
  const normalizedEmail = emailAddress.trim();

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    normalizedEmail,
  );
}

export function areGuestDetailsComplete(
  guests: BookingGuestDraft[],
): boolean {
  return (
    guests.length > 0 &&
    guests.every(
      (guest) =>
        guest.name.trim().length > 0 &&
        isValidPhoneNumber(guest.phone),
    )
  );
}