import { publicApi } from "./axios";
import { useBookingStore } from "../stores/bookingStore";
export type PrivateDocumentType = "passport" | "ticket" | "previous_visa";
export function privateDocumentTypes(
  jamaahId: number,
  serviceType: string,
): PrivateDocumentType[] {
  const context = useBookingStore.getState();
  if (
    !jamaahId ||
    context.currentJamaah?.id !== jamaahId ||
    !context.registrationToken ||
    context.currentJamaah.service_type !== serviceType
  )
    return [];
  return serviceType === "visa_only"
    ? ["passport", "ticket"]
    : serviceType === "reactivation_visa"
      ? ["passport", "ticket", "previous_visa"]
      : [];
}
export function documentFilename(
  disposition: string | undefined,
  fallback: string,
) {
  const encoded = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(disposition ?? "");
  const regular = /filename\s*=\s*(?:"([^"]+)"|([^;]+))/i.exec(
    disposition ?? "",
  );
  let name = regular?.[1] ?? regular?.[2] ?? fallback;
  if (encoded)
    try {
      name = decodeURIComponent(encoded[1].trim());
    } catch {
      /* Keep the plain filename when encoding is malformed. */
    }
  name =
    name
      .replace(/[\\/]/g, "/")
      .split("/")
      .pop()
      ?.split("")
      .filter(
        (character) =>
          character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127,
      )
      .join("")
      .trim() || fallback;
  return name === "." || name === ".." ? fallback : name;
}
export function saveDocumentBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
export async function requestRegistrationDocument(
  jamaahId: number,
  type: PrivateDocumentType,
  signal?: AbortSignal,
) {
  const owner = useBookingStore.getState();
  if (
    !privateDocumentTypes(
      jamaahId,
      owner.currentJamaah?.service_type ?? "",
    ).includes(type)
  )
    throw Error("Dokumen privat memerlukan sesi registrasi pemilik yang sah.");
  try {
    const response = await publicApi.get<Blob>(
      `/v1/jamaah/${jamaahId}/registration-documents/${type}/`,
      {
        headers: { "X-Registration-Token": owner.registrationToken! },
        responseType: "blob",
        signal,
      },
    );
    const current = useBookingStore.getState();
    if (
      signal?.aborted ||
      current.bookingVersion !== owner.bookingVersion ||
      current.currentJamaah?.id !== jamaahId ||
      current.registrationToken !== owner.registrationToken
    )
      return null;
    const extension =
      type === "passport"
        ? response.data.type === "image/png"
          ? "png"
          : "jpg"
        : "pdf";
    return {
      blob: response.data,
      filename: documentFilename(
        response.headers["content-disposition"],
        `${type}.${extension}`,
      ),
    };
  } catch (error) {
    if (signal?.aborted) return null;
    const status = (error as { response?: { status?: number } }).response
      ?.status;
    throw Error(
      status === 404
        ? "Dokumen tidak tersedia atau sesi registrasi tidak lagi sah."
        : "Gagal mengunduh dokumen. Periksa koneksi dan coba lagi.",
    );
  }
}
export async function requestIssuedTravelDocument(
  passportNumber: string,
  type: "visa" | "ticket",
  signal?: AbortSignal,
) {
  const response = await publicApi.post<Blob>(
    "/v1/jamaah/guest-download-document/",
    { passport_number: passportNumber, doc_type: type },
    { responseType: "blob", signal },
  );
  return {
    blob: response.data,
    filename: documentFilename(
      response.headers["content-disposition"],
      `${type}_document.pdf`,
    ),
  };
}
