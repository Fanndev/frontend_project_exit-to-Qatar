import { publicApi } from "./axios";
import { useBookingStore } from "../stores/bookingStore";
import { moneyMinor } from "../utils/guestPayment";
import type {
  VisaOnlyRegistrationRequest,
  VisaOnlyRegistrationResponse,
} from "../types/visaOnlyRegistration";

export interface VisaOnlyRegistrationResult {
  registration: VisaOnlyRegistrationResponse;
  paymentPath: string;
}
let pending = false;
let completed: {
  version: number;
  packageId: number;
  key: string;
  result: VisaOnlyRegistrationResult;
} | null = null;
export function completedVisaOnlyRegistration(packageId: number) {
  return completed?.version === useBookingStore.getState().bookingVersion &&
    completed.packageId === packageId
    ? completed.result
    : null;
}
export async function registerVisaOnly(
  request: VisaOnlyRegistrationRequest,
): Promise<VisaOnlyRegistrationResult | null> {
  if (pending) throw Error("Pendaftaran sedang diproses.");
  const version = useBookingStore.getState().bookingVersion;
  const key = JSON.stringify(request, (name, value) =>
    name === "passport_photo" || name === "flight_ticket"
      ? [value.name, value.size, value.lastModified]
      : value,
  );
  const previous = completedVisaOnlyRegistration(request.package);
  if (previous && completed?.key === key) return previous;
  pending = true;
  try {
    const form = new FormData();
    form.append("package", String(request.package));
    form.append("variant", String(request.variant));
    form.append("full_name", request.full_name);
    form.append("gender", request.gender);
    form.append("phone", request.phone);
    form.append("email", request.email);
    form.append("ktp_number", request.ktp_number);
    form.append("currency", request.currency);
    form.append("passport_number", request.passport_number);
    form.append("place_of_birth", request.place_of_birth);
    form.append("date_of_birth", request.date_of_birth);
    form.append("passport_expiry_date", request.passport_expiry_date);
    form.append("passport_photo", request.passport_photo);
    form.append("flight_ticket", request.flight_ticket);
    form.append("visa_application_date", request.visa_application_date);
    form.append("visa_flight_departure_at", request.visa_flight_departure_at);
    form.append("flight_timezone", request.flight_timezone);
    form.append("flight_number", request.flight_number);
    form.append("flight_origin", request.flight_origin);
    form.append("flight_destination", request.flight_destination);
    form.append("payment_type", "full");
    form.append(
      "include_hotel_aziziyyah",
      String(request.include_hotel_aziziyyah),
    );
    const response = await publicApi.post<VisaOnlyRegistrationResponse>(
      "/v1/jamaah/register-visa-only/",
      form,
    );
    if (version !== useBookingStore.getState().bookingVersion) return null;
    const body = response.data;
    if (
      response.status !== 201 ||
      !body?.data?.id ||
      body.data.service_type !== "visa_only" ||
      body.data.package !== request.package ||
      body.data.variant !== request.variant ||
      !body.data.invoice?.id ||
      typeof body.data.invoice.invoice_number !== "string" ||
      !body.data.invoice.invoice_number.trim() ||
      typeof body.registration_token !== "string" ||
      !body.registration_token.trim() ||
      (moneyMinor(body.data.invoice.total_amount) ?? 0n) <= 0n ||
      moneyMinor(body.data.invoice.remaining_amount) === null ||
      body.data.invoice.currency !== request.currency
    ) {
      throw Error(
        "Respons pendaftaran tidak lengkap. Hubungi operator sebelum mengirim ulang agar tidak membuat pendaftaran ganda.",
      );
    }
    useBookingStore.getState().setRegistration(body);
    const result = {
      registration: body,
      paymentPath:
        "/package-payment/" +
        encodeURIComponent(body.data.invoice.invoice_number),
    };
    completed = {
      version: useBookingStore.getState().bookingVersion,
      packageId: request.package,
      key,
      result,
    };
    return result;
  } catch (error) {
    if (version !== useBookingStore.getState().bookingVersion) return null;
    throw error;
  } finally {
    pending = false;
  }
}
