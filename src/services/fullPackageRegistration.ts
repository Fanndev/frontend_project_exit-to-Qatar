import { useJamaahStore } from "../stores/useJamaahStore";
import { useBookingStore } from "../stores/bookingStore";
import {
  prepareFullPackageRegistration,
  type FullPackageDraft,
} from "../utils/fullPackageRegistration";
let receipt: {
  version: number;
  packageId: number;
  key: string;
  result: { paymentPath: string };
} | null = null;
export function completedFullPackageRegistration(packageId: number) {
  const context = useBookingStore.getState();
  return receipt?.version === context.bookingVersion &&
    receipt.packageId === packageId &&
    ["full_package", "plane_bus"].includes(context.currentJamaah?.service_type ?? "") &&
    context.registrationToken
    ? receipt.result
    : null;
}
export async function registerFullPackage(draft: FullPackageDraft) {
  const payload = prepareFullPackageRegistration(draft);
  const key = JSON.stringify(payload, (name, value) =>
    name === "payment_type"
      ? undefined
      : value instanceof File
        ? [name, value.name, value.size, value.lastModified]
        : value,
  );
  if (
    receipt?.version === useBookingStore.getState().bookingVersion &&
    receipt.key === key
  )
    return receipt.result;
  const response = await useJamaahStore.getState().createData(payload);
  if (!response) return null;
  const invoice = response.data?.invoice;
  if (
    !invoice?.id ||
    typeof invoice.invoice_number !== "string" ||
    !invoice.invoice_number ||
    invoice.currency !== payload.currency ||
    !useBookingStore.getState().registrationToken
  )
    throw Error(
      "Pendaftaran tersimpan tetapi sesi invoice belum lengkap. Hubungi operator sebelum mendaftar ulang.",
    );
  const result = {
    paymentPath:
      "/package-payment/" + encodeURIComponent(invoice.invoice_number),
  };
  receipt = {
    version: useBookingStore.getState().bookingVersion,
    packageId: payload.package_id,
    key,
    result,
  };
  return result;
}
