import { publicApi } from "./axios";

export async function askGuestSupport(
  message: string,
  signal: AbortSignal,
): Promise<string> {
  const text = message.trim();
  if (!text || text.length > 1000)
    throw Error("Tuliskan pertanyaan 1–1000 karakter.");
  const response = await publicApi.post(
    "/v1/chatbot/",
    { message: text },
    { signal, timeout: 15000 },
  );
  if (
    response.data?.status !== true ||
    typeof response.data.response !== "string" ||
    !response.data.response.trim()
  )
    throw Error(
      "Jawaban layanan belum tersedia. Silakan coba lagi atau hubungi kontak petugas.",
    );
  return response.data.response;
}
