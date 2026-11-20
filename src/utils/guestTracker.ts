const DAY = 86_400_000;

export interface TrackerTiming {
  service_type?: string;
  type?: string;
  status?: string;
  status_display?: string;
  invoice_status?: string | null;
  package_stage?: string | null;
  package_stage_display?: string | null;
  visa_status?: string | null;
  departure_information_stage?: string | null;
  departure_information_stage_display?: string | null;
  hayya_verified_at?: string | null;
  departure_completed_at?: string | null;
  duration_of_stay_ends_at?: string | null;
  scheduled_departure_date?: string | null;
  departure_date?: string | null;
  visa_expiry_date?: string | null;
  visa_days_remaining?: number | null;
  tracking_timezone?: string | null;
  server_time?: string | null;
}

export type TrackerTone =
  | "safe"
  | "warning"
  | "urgent"
  | "critical"
  | "today"
  | "expired"
  | "neutral";

export interface TrackerCountdown {
  kind: "stay" | "visa" | "departure" | "unavailable" | "inactive";
  remaining: number | null;
  total: number | null;
  percent: number;
  tone: TrackerTone;
  title: string;
  warningLabel: string;
  description: string;
  endsAt: string | null;
  startedAt: string | null;
  zone: string;
}

export function trackerTimezone(zone?: string | null) {
  try {
    if (!zone) return "UTC";
    new Intl.DateTimeFormat("id", { timeZone: zone }).format();
    return zone;
  } catch {
    return "UTC";
  }
}

function dateNumber(value?: string | null): number | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const number = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(number) &&
    new Date(number).toISOString().slice(0, 10) === value
    ? number
    : null;
}

function instant(value?: string | null): number | null {
  if (
    !value ||
    !/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value) ||
    dateNumber(value.slice(0, 10)) === null
  )
    return null;
  const number = Date.parse(value);
  return Number.isFinite(number) ? number : null;
}

function localDateNumber(now: number, zone: string) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return Date.parse(`${values.year}-${values.month}-${values.day}T00:00:00Z`);
}

function computeStayWarnings(
  remaining: number,
  total: number = 90,
): {
  tone: TrackerTone;
  title: string;
  warningLabel: string;
  description: string;
} {
  const remainingDetail =
    total > 0
      ? `${remaining} hari tersisa dari ${total} hari`
      : `${remaining} hari tersisa`;
  if (remaining < 0) {
    const passed = Math.abs(remaining);
    return {
      tone: "expired",
      title: "Masa Berlaku Visa Telah Kedaluwarsa!",
      warningLabel: `Batas Terlewati ${passed} Hari`,
      description: `Tanggal akhir visa yang tercatat telah terlewati ${passed} hari. Periksa dokumen resmi dan segera hubungi tim layanan untuk memastikan langkah berikutnya.`,
    };
  }
  if (remaining === 0) {
    return {
      tone: "today",
      title: "Hari Ini Batas Terakhir Masa Berlaku Visa!",
      warningLabel: "Batas Terakhir (Hari H)",
      description:
        "Hari ini adalah tanggal akhir visa yang tercatat. Segera periksa dokumen resmi dan konfirmasikan rencana perjalanan kepada tim layanan.",
    };
  }
  if (remaining <= 7) {
    return {
      tone: "critical",
      title: `Peringatan Kritis: Sisa ${remaining} Hari Menuju Batas Visa!`,
      warningLabel: `Kritis - Sisa ${remaining} Hari`,
      description: `PERINGATAN KRITIS: Masa berlaku visa Anda hanya tersisa ${remaining} hari lagi! Segera selesaikan jadwal exit menuju Qatar atau hubungi tim MisyKat sekarang juga sebelum masa izin tinggal habis.`,
    };
  }
  if (remaining <= 14) {
    return {
      tone: "urgent",
      title: `Waspada: Sisa ${remaining} Hari Menuju Batas Visa`,
      warningLabel: `Waspada - Sisa ${remaining} Hari`,
      description: `Peringatan Mendekati Batas: Masa tinggal Anda tersisa ${remaining} hari lagi (kurang dari 2 minggu). Pastikan tiket perjalanan dan dokumen kepulangan Anda telah terkonfirmasi dengan aman.`,
    };
  }
  if (remaining <= 30) {
    return {
      tone: "warning",
      title: `Peringatan: Masa Tinggal Tersisa ${remaining} Hari`,
      warningLabel: `Perlu Persiapan (Sisa ${remaining} Hari)`,
      description: `Masa tinggal Anda memasuki 30 hari terakhir (${remainingDetail}). Mulai persiapkan dokumen perjalanan, tiket exit, atau hubungi tim MisyKat untuk perencanaan kepulangan.`,
    };
  }
  return {
    tone: "safe",
    title: "Masa berlaku visa aktif",
    warningLabel: "Masa Tinggal Aman",
    description: `Tanggal akhir visa yang tercatat masih ${remainingDetail}. Tetap periksa tanggal pada dokumen resmi dan pantau pembaruan secara berkala.`,
  };
}

export function visaValidityCountdown(
  data: TrackerTiming,
  now: number,
): TrackerCountdown | null {
  const expiry = dateNumber(data.visa_expiry_date);
  const zone = trackerTimezone(data.tracking_timezone);

  if (expiry === null) {
    return null;
  }

  const remaining = Math.round((expiry - localDateNumber(now, zone)) / DAY);

  const departure = dateNumber(data.departure_date);
  const total =
    departure !== null && expiry !== null && expiry > departure
      ? Math.round((expiry - departure) / DAY)
      : null;

  const warn = computeStayWarnings(remaining, total ?? 0);

  return {
    kind: "visa",
    remaining,
    total,
    percent: total
      ? Math.min(100, Math.max(0, (remaining / total) * 100))
      : 100,
    tone: warn.tone,
    title: warn.title,
    warningLabel: warn.warningLabel,
    description: warn.description,
    endsAt: data.visa_expiry_date ?? null,
    startedAt: data.departure_date ?? null,
    zone,
  };
}

export function trackerCountdown(
  data: TrackerTiming,
  now: number,
): TrackerCountdown {
  const zone = trackerTimezone(data.tracking_timezone);
  const empty = {
    remaining: null,
    total: null,
    percent: 0,
    tone: "neutral" as const,
    warningLabel: "Informasi Perjalanan",
    endsAt: null,
    startedAt: null,
    zone,
  };

  if (
    ["cancelled", "rejected", "blacklist", "inactive"].includes(
      data.status ?? "",
    )
  ) {
    return {
      ...empty,
      kind: "inactive",
      title: "Pendaftaran Tidak Aktif",
      warningLabel: "Tidak Aktif",
      description:
        "Hubungi tim layanan MisyKat untuk informasi status pendaftaran ini.",
    };
  }

  const fullPackage = (data.type ?? data.service_type) === "full_package";
  const isCompleted =
    fullPackage &&
    (data.package_stage === "journey_completed" ||
      data.departure_information_stage === "journey_completed" ||
      Boolean(data.departure_completed_at));
  const started = instant(data.departure_completed_at);
  const end = instant(data.duration_of_stay_ends_at);
  if (fullPackage && started !== null && end !== null && end > started) {
    const remaining = Math.ceil((end - now) / DAY);
    const total = Math.ceil((end - started) / DAY);
    const warn = computeStayWarnings(remaining, total ?? 0);
    return {
      kind: "stay",
      remaining,
      total,
      percent: Math.min(
        100,
        Math.max(0, ((end - now) / (end - started)) * 100),
      ),
      ...warn,
      tone: now >= end ? "expired" : warn.tone,
      title: "Masa tinggal setelah perjalanan",
      description:
        now >= end
          ? "Masa tinggal paket telah berakhir. Segera hubungi tim layanan untuk tindak lanjut."
          : remaining <= 14
            ? "Batas masa tinggal sudah dekat. Segera konfirmasikan jadwal exit atau perjalanan Anda."
            : remaining <= 30
              ? "Masa tinggal memasuki 30 hari terakhir. Mulai persiapkan dokumen dan jadwal perjalanan berikutnya."
              : `Perjalanan selesai. Masa tinggal ${total} hari dihitung sejak waktu selesai yang dicatat admin.`,
      endsAt: data.duration_of_stay_ends_at!,
      startedAt: data.departure_completed_at!,
      zone,
    };
  }
  if (isCompleted && !visaValidityCountdown(data, now)) {
    return {
      ...empty,
      kind: "unavailable",
      title: "Perjalanan selesai",
      description:
        "Tanggal awal dan akhir masa tinggal belum tersedia. Hubungi tim layanan untuk memeriksa data perjalanan.",
    };
  }
  // CASE 2: VISA VALIDITY COUNTDOWN (Jika ada data visa aktif)
  const visa = visaValidityCountdown(data, now);
  if (visa) return visa;

  // CASE 3: COUNTDOWN MENUJU KEBERANGKATAN
  const departureValue = data.scheduled_departure_date ?? data.departure_date;
  const departure = dateNumber(departureValue);
  if (departure !== null) {
    const remaining = Math.round(
      (departure - localDateNumber(now, zone)) / DAY,
    );

    let tone: TrackerTone = "neutral";
    let warningLabel = "Menuju Keberangkatan";
    let title = "Menuju Keberangkatan";
    let description =
      "Lengkapi dokumen dan pantau informasi persiapan dari tim layanan.";

    if (remaining < 0) {
      tone = "neutral";
      title = "Jadwal Keberangkatan Telah Lewat";
      warningLabel = "Jadwal Terlewat";
      description =
        "Tanggal keberangkatan yang tercatat telah berlalu. Hubungi tim layanan jika ada perubahan jadwal.";
    } else if (remaining === 0) {
      tone = "critical";
      title = "Hari Keberangkatan Telah Tiba (Hari H)!";
      warningLabel = "Hari H Berangkat";
      description =
        "Hari ini adalah jadwal keberangkatan! Pastikan Anda telah hadir di titik kumpul basecamp dan menyiapkan dokumen fisik.";
    } else if (remaining <= 7) {
      tone = "warning";
      title = `Keberangkatan Dalam ${remaining} Hari (H-${remaining})`;
      warningLabel = `H-${remaining} Keberangkatan`;
      description = `Keberangkatan tinggal ${remaining} hari lagi! Segera lengkapi checklist kesiapan keberangkatan Anda.`;
    } else {
      tone = "safe";
      title = `Menuju Keberangkatan (${remaining} Hari Lagi)`;
      warningLabel = `${remaining} Hari Lagi`;
      description =
        data.status === "pending_approval"
          ? "Pendaftaran masih menunggu persetujuan admin. Pantau status dan siapkan dokumen perjalanan Anda."
          : "Persiapkan dokumen paspor dan keperluan perjalanan Anda.";
    }

    return {
      ...empty,
      kind: "departure",
      remaining,
      endsAt: departureValue!,
      tone,
      title,
      warningLabel,
      description,
    };
  }

  return {
    ...empty,
    kind: "unavailable",
    title: "Jadwal Belum Tersedia",
    warningLabel: "Menunggu Jadwal",
    description:
      "Tanggal perjalanan atau masa tinggal belum dicatat. Periksa kembali setelah tim layanan memperbarui data.",
  };
}

const PACKAGE_STAGES = [
  {
    key: "preparation",
    label: "Persiapan",
    description: "Pendaftaran dan kebutuhan perjalanan disiapkan.",
  },
  {
    key: "data_verification",
    label: "Verifikasi Data",
    description: "Tim memeriksa data serta kelengkapan dokumen paspor.",
  },
  {
    key: "departure_preparation",
    label: "Persiapan Keberangkatan",
    description: "Jadwal, transportasi, dan checklist keberangkatan H-7 aktif.",
  },
  {
    key: "in_journey",
    label: "Dalam Perjalanan",
    description: "Perjalanan rombongan sedang berlangsung menuju Qatar.",
  },
  {
    key: "journey_completed",
    label: "Selesai",
    description:
      "Perjalanan selesai. Countdown masa tinggal 90 hari aktif dipantau.",
  },
];

const DEPARTURE_INFORMATION_STAGES = [
  { key: "registration", label: "Masa Pendaftaran", description: "Pendaftaran dan data jamaah sedang dihimpun." },
  { key: "hayya_checklist", label: "Verifikasi Hayya", description: "Dokumen dan checklist Hayya diperiksa oleh petugas." },
  { key: "meeting_point", label: "Titik Kumpul", description: "Informasi lokasi berkumpul disiapkan untuk jamaah." },
  { key: "itinerary", label: "Itinerary", description: "Rincian perjalanan dan waktu keberangkatan diumumkan." },
  { key: "journey_completed", label: "Perjalanan Selesai", description: "Perjalanan telah dinyatakan selesai oleh admin." },
];

const VISA_STAGES = [
  {
    key: "form_filled",
    label: "Formulir Diisi",
    description: "Data permohonan visa berhasil disimpan di sistem.",
  },
  {
    key: "payment_confirmed",
    label: "Pembayaran Dikonfirmasi",
    description: "Pembayaran telah diverifikasi oleh tim keuangan.",
  },
  {
    key: "doc_verified",
    label: "Dokumen Diverifikasi",
    description: "Berkas paspor dan kelengkapan telah lengkap & valid.",
  },
  {
    key: "data_inputted",
    label: "Data Diinput",
    description: "Data telah didaftarkan ke portal resmi pengajuan visa.",
  },
  {
    key: "visa_processing",
    label: "Proses Visa",
    description: "Pengajuan visa sedang diproses oleh pihak otoritas terkait.",
  },
  {
    key: "visa_issued",
    label: "Visa Terbit (Selesai)",
    description:
      "Visa telah terbit. Periksa tanggal berlaku pada dokumen resmi Anda.",
  },
];

export function trackerStageProgress(data: TrackerTiming) {
  const visa = (data.type ?? data.service_type) === "visa_only";
  const informationStage = !visa && (data.departure_completed_at || data.package_stage === "journey_completed")
    ? "journey_completed"
    : data.departure_information_stage;
  const hasInformationStage = !visa && DEPARTURE_INFORMATION_STAGES.some(
    (item) => item.key === informationStage,
  );
  const steps = visa ? VISA_STAGES : hasInformationStage ? DEPARTURE_INFORMATION_STAGES : PACKAGE_STAGES;
  const stage = visa ? data.visa_status : hasInformationStage ? informationStage : data.package_stage;
  const informationIndex = DEPARTURE_INFORMATION_STAGES.findIndex((item) => item.key === informationStage);
  const informationCompleted = hasInformationStage ? [
    true,
    Boolean(data.hayya_verified_at),
    informationIndex >= 2,
    informationIndex >= 3,
    informationIndex >= 4,
  ] : [];
  const firstIncomplete = informationCompleted.findIndex((done) => !done);
  const current = hasInformationStage
    ? firstIncomplete === -1 ? 4 : firstIncomplete
    : steps.findIndex((item) => item.key === stage);
  const stepStates: ("completed" | "active" | "upcoming")[] = hasInformationStage
    ? informationCompleted.map((done, index) => done ? "completed" : index === firstIncomplete ? "active" : "upcoming")
    : steps.map((_, index) => index < current ? "completed" : index === current ? "active" : "upcoming");
  return {
    steps,
    current,
    stepStates,
    source: visa ? "visa" : hasInformationStage ? "information" : "operational",
    title: visa
      ? "Tahapan & Progres Pembuatan Visa"
      : hasInformationStage ? "Tahapan Informasi Keberangkatan" : "Tahapan & Progres Keberangkatan Paket",
  };
}
