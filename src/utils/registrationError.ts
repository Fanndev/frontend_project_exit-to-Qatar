/**
 * Utility untuk parsing dan memetakan error pendaftaran (Guest & Admin)
 * Menangani kasus:
 * 1. Data Duplikat / Sudah Terdaftar (Anti-Duplikasi: NIK, Paspor, HP, Email)
 * 2. Blacklist / Daftar Hitam
 * 3. Kuota / Bus Penuh
 * 4. Paket Tidak Aktif
 * 5. Error Validasi Field Lainnya
 */

export interface ParsedRegistrationError {
  title: string;
  message: string;
  isDuplicate: boolean;
  isBlacklist: boolean;
  isQuotaFull: boolean;
  isInactive: boolean;
  duplicateField?: string;
  rawDetails?: string;
}

const FIELD_LABELS: Record<string, string> = {
  ktp_number: "NIK / No. KTP",
  passport_number: "Nomor Paspor",
  phone: "Nomor WhatsApp / HP",
  phone_number: "Nomor WhatsApp / HP",
  email: "Alamat Email",
  full_name: "Nama Lengkap",
  ktp_photo: "Foto KTP",
  passport_photo: "Foto Paspor",
  gender: "Jenis Kelamin",
  date_of_birth: "Tanggal Lahir",
  place_of_birth: "Tempat Lahir",
  emergency_contact_indonesia: "Kontak Darurat",
  domicile: "Domisili",
  profession_saudi: "Profesi di Saudi",
  package: "Paket",
  package_id: "Paket",
  variant: "Varian Paket",
  variant_id: "Varian Paket",
  service_type: "Tipe Layanan",
};

export const parseRegistrationError = (err: any): ParsedRegistrationError => {
  const responseData = err?.response?.data;
  const status = err?.response?.status;
  const rawMsg = err?.message || "";

  // Kumpulkan seluruh teks error dari response
  // Proteksi error 500 / HTML traceback (mencegah false-positive blacklist)
  if ((status && status >= 500) || (typeof responseData === 'string' && (responseData.includes('<!DOCTYPE') || responseData.includes('<html')))) {
    return {
      title: 'Kendala Server',
      message: 'Terjadi kendala pada server saat memproses pendaftaran. Silakan hubungi admin atau periksa kembali paket yang dipilih.',
      isDuplicate: false,
      isBlacklist: false,
      isQuotaFull: false,
      isInactive: false,
    };
  }

  const collectedTexts: string[] = [];
  const foundFields: string[] = [];

  if (typeof responseData === "string") {
    collectedTexts.push(responseData);
  } else if (typeof responseData === "object" && responseData !== null) {
    // Traverse object
    Object.entries(responseData).forEach(([key, val]) => {
      foundFields.push(key);
      if (Array.isArray(val)) {
        val.forEach((item) => collectedTexts.push(typeof item === "string" ? item : JSON.stringify(item)));
      } else if (typeof val === "string") {
        collectedTexts.push(val);
      } else if (typeof val === "object" && val !== null) {
        collectedTexts.push(JSON.stringify(val));
      }
    });
  }

  const allText = (collectedTexts.join(" ") + " " + rawMsg).toLowerCase();

  // ── 1. DETEKSI BLACKLIST ───────────────────────────────────────────────────
  const isBlacklist =
    allText.includes("blacklist") ||
    allText.includes("daftar hitam") ||
    allText.includes("diblokir") ||
    allText.includes("blocked");

  if (isBlacklist) {
    const customMsg =
      responseData?.detail ||
      responseData?.ktp_number?.[0] ||
      responseData?.passport_number?.[0] ||
      "Identitas Anda (NIK / Paspor) terdaftar dalam sistem blacklist kami. Anda tidak dapat melakukan pendaftaran paket.";
    return {
      title: "Pendaftaran Ditolak",
      message: typeof customMsg === "string" ? customMsg : "Identitas Anda terdaftar dalam sistem blacklist.",
      isBlacklist: true,
      isDuplicate: false,
      isQuotaFull: false,
      isInactive: false,
    };
  }

  // ── 2. DETEKSI DATA DUPLIKAT (ANTI-DUPLIKASI) ──────────────────────────────
  const duplicateKeywords = [
    "already exist",
    "already registered",
    "already been registered",
    "already has",
    "sudah terdaftar",
    "telah terdaftar",
    "sudah ada",
    "duplikat",
    "duplicate",
    "unique",
    "exists",
    "terdaftar",
  ];

  const hasDuplicateKeyword = duplicateKeywords.some((kw) => allText.includes(kw));

  // Cek duplikasi spesifik field
  const isKtpDuplicate =
    foundFields.includes("ktp_number") ||
    (allText.includes("ktp") && (allText.includes("terdaftar") || allText.includes("exist") || allText.includes("duplicate") || allText.includes("sudah")));

  const isPassportDuplicate =
    foundFields.includes("passport_number") ||
    (allText.includes("paspor") || allText.includes("passport")) && (allText.includes("terdaftar") || allText.includes("exist") || allText.includes("duplicate") || allText.includes("sudah"));

  const isPhoneDuplicate =
    foundFields.includes("phone") ||
    foundFields.includes("phone_number") ||
    (allText.includes("phone") || allText.includes("nomor") || allText.includes("wa")) && (allText.includes("terdaftar") || allText.includes("exist") || allText.includes("duplicate"));

  const isEmailDuplicate =
    foundFields.includes("email") &&
    (allText.includes("terdaftar") || allText.includes("exist") || allText.includes("duplicate") || allText.includes("already"));

  const isDuplicate =
    hasDuplicateKeyword ||
    isKtpDuplicate ||
    isPassportDuplicate ||
    isPhoneDuplicate ||
    isEmailDuplicate ||
    status === 409;

  if (isDuplicate) {
    let duplicateField = "";
    let message = "Data jamaah ini sudah terdaftar di sistem sebelumnya.";

    if (isKtpDuplicate) {
      duplicateField = "NIK / No. KTP";
      message = "NIK / KTP ini sudah terdaftar di sistem sebelumnya. Sistem otomatis membatasi pendaftaran ulang untuk mencegah duplikasi data.";
    } else if (isPassportDuplicate) {
      duplicateField = "Nomor Paspor";
      message = "Nomor Paspor ini sudah terdaftar di sistem sebelumnya. Sistem otomatis membatasi pendaftaran ulang untuk mencegah duplikasi data.";
    } else if (isPhoneDuplicate) {
      duplicateField = "Nomor WhatsApp";
      message = "Nomor WhatsApp ini sudah pernah didaftarkan sebelumnya di sistem kami.";
    } else if (isEmailDuplicate) {
      duplicateField = "Alamat Email";
      message = "Alamat Email ini sudah pernah didaftarkan sebelumnya di sistem kami.";
    } else {
      duplicateField = "Data Identitas";
      message = "Data jamaah ini sudah terdaftar di sistem sebelumnya. Sistem otomatis menolak pendaftaran ulang karena data sudah ada.";
    }

    return {
      title: "Data Jamaah Sudah Terdaftar",
      message,
      isDuplicate: true,
      isBlacklist: false,
      isQuotaFull: false,
      isInactive: false,
      duplicateField,
      rawDetails: collectedTexts.join(", "),
    };
  }

  // ── 3. DETEKSI KUOTA & BUS ────────────────────────────────────────────────
  const isQuotaFull =
    allText.includes("kuota") ||
    allText.includes("quota") ||
    allText.includes("penuh") ||
    allText.includes("full") ||
    (allText.includes("bus") && allText.includes("penuh"));

  if (isQuotaFull) {
    let msg = "Kuota paket ini sudah penuh. Silakan pilih paket keberangkatan lain.";
    if (allText.includes("bus")) {
      msg = "Kapasitas bus untuk paket ini sudah penuh. Silakan pilih bus atau paket lain.";
    }
    return {
      title: "Kuota Paket Penuh",
      message: msg,
      isDuplicate: false,
      isBlacklist: false,
      isQuotaFull: true,
      isInactive: false,
    };
  }

  // ── 4. DETEKSI STATUS PAKET INAKTIF ───────────────────────────────────────
  const isInactive =
    allText.includes("aktif") ||
    allText.includes("active") ||
    allText.includes("inactive") ||
    allText.includes("closed") ||
    allText.includes("tutup");

  if (isInactive) {
    return {
      title: "Pendaftaran Ditutup",
      message: "Pendaftaran untuk paket ini sedang tidak aktif atau telah ditutup. Silakan pilih jadwal lainnya.",
      isDuplicate: false,
      isBlacklist: false,
      isQuotaFull: false,
      isInactive: true,
    };
  }

  // ── 5. DETEKSI BATAS USIA ────────────────────────────────────────────────
  if (allText.includes("usia") || allText.includes("age") || allText.includes("50")) {
    return {
      title: "Batas Usia",
      message: "Pendaftaran gagal: Batas usia maksimal jamaah adalah 50 tahun.",
      isDuplicate: false,
      isBlacklist: false,
      isQuotaFull: false,
      isInactive: false,
    };
  }

  // ── 6. FORMAT VALIDASI UMUM / FIELD ERRORS ────────────────────────────────
  if (responseData && typeof responseData === "object") {
    const errorMessages: string[] = [];
    Object.entries(responseData).forEach(([field, value]) => {
      const fieldLabel = FIELD_LABELS[field] || field;
      if (Array.isArray(value)) {
        value.forEach((msg) => {
          if (typeof msg === "string") {
            // Translate common DRF messages
            let translated = msg;
            if (msg.includes("required") || msg.includes("wajib") || msg.includes("blank")) {
              translated = `${fieldLabel} wajib diisi.`;
            } else if (msg.includes("already exist") || msg.includes("sudah terdaftar")) {
              translated = `${fieldLabel} sudah terdaftar di sistem.`;
            } else if (msg.includes("valid") || msg.includes("invalid")) {
              translated = `Format ${fieldLabel} tidak valid.`;
            }
            errorMessages.push(field === "detail" || field === "non_field_errors" || field === "message" ? msg : `${fieldLabel}: ${translated}`);
          }
        });
      } else if (typeof value === "string") {
        errorMessages.push(field === "detail" || field === "message" ? value : `${fieldLabel}: ${value}`);
      }
    });

    if (errorMessages.length > 0) {
      return {
        title: "Pendaftaran Belum Berhasil",
        message: errorMessages.join(" | "),
        isDuplicate: false,
        isBlacklist: false,
        isQuotaFull: false,
        isInactive: false,
      };
    }
  }

  // Fallback umum
  const defaultMsg =
    typeof responseData?.detail === "string"
      ? responseData.detail
      : typeof responseData?.message === "string"
      ? responseData.message
      : "Pendaftaran belum dapat diproses. Silakan periksa kembali data Anda atau coba beberapa saat lagi.";

  return {
    title: "Pendaftaran Gagal",
    message: defaultMsg,
    isDuplicate: false,
    isBlacklist: false,
    isQuotaFull: false,
    isInactive: false,
  };
};

/**
 * Helper ringkas yang mengembalikan string pesan untuk backward-compatibility
 */
export const mapRegistrationError = (err: any): string => {
  const parsed = parseRegistrationError(err);
  return parsed.message;
};
