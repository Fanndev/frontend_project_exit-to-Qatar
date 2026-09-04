import { toast } from "react-toastify";

const FIELD_LABELS: Record<string, string> = {
  ktp_number: "NIK / KTP",
  passport_number: "Nomor Paspor",
  phone: "Nomor WhatsApp / HP",
  email: "Email",
  full_name: "Nama Lengkap",
  package: "Paket",
  variant: "Varian",
  service_type: "Layanan",
  seat_number: "Nomor Kursi",
  bus: "Bus",
  amount: "Nominal",
  proof: "Bukti Transfer",
  photo: "Foto",
};

const translateMessage = (msg: string, fieldKey?: string): string => {
  const lower = msg.toLowerCase();
  const label = (fieldKey && FIELD_LABELS[fieldKey]) || fieldKey || "Data";

  if (lower.includes("already exist") || lower.includes("sudah terdaftar") || lower.includes("duplicate")) {
    return `${label} sudah terdaftar di sistem sebelumnya.`;
  }
  if (lower.includes("this field is required") || lower.includes("wajib diisi")) {
    return `${label} wajib diisi.`;
  }
  if (lower.includes("invalid") || lower.includes("tidak valid")) {
    return `Format ${label} tidak valid.`;
  }
  if (lower.includes("blacklist")) {
    return `Identitas ${label} terdaftar dalam sistem blacklist.`;
  }
  return msg;
};

export const handleApiError = (e: any, defaultMessage: string = "Terjadi kesalahan pada server") => {
  console.error("API Error:", e);

  const errorData = e.response?.data;

  if (typeof errorData === "string" && errorData.trim()) {
    toast.error(errorData);
    return;
  }

  if (typeof errorData === "object" && errorData !== null && Object.keys(errorData).length > 0) {
    Object.entries(errorData).forEach(([key, value]) => {
      const isGenericKey = key === "detail" || key === "non_field_errors" || key === "message" || key === "error";

      if (Array.isArray(value)) {
        value.forEach((msg) => {
          if (typeof msg === "string") {
            const translated = translateMessage(msg, isGenericKey ? undefined : key);
            toast.error(translated);
          } else {
            toast.error(defaultMessage);
          }
        });
      } else if (typeof value === "string") {
        const translated = translateMessage(value, isGenericKey ? undefined : key);
        toast.error(translated);
      } else {
        toast.error(defaultMessage);
      }
    });
  } else {
    toast.error(defaultMessage);
  }
};
