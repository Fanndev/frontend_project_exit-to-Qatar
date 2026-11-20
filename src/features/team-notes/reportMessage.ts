import {
  reportDate,
  reportTypes,
  validDate,
  type TeamReport,
} from "./teamData";
import { reportAmount } from "./reportAmount";
import {
  expensePreview,
  decimal,
  moneyMinor,
  type Draft,
  type EditorPackage,
  type Format,
  type ReportBus,
  type ReportContext,
} from "./report-editor/editorData";

export type ReportMessage = {
  text: string;
  parts: { key: string; label: string; text: string }[];
};
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const rows = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const value = (input: unknown, empty = "Tidak tersimpan") =>
  typeof input === "string" || typeof input === "number"
    ? String(input) || empty
    : empty;
const numbered = (items: unknown) =>
  !Array.isArray(items)
    ? "Daftar nama tidak tersimpan."
    : items.length
      ? items
          .map(
            (item, i) =>
              `${i + 1}. ${value(typeof item === "string" ? item : object(item).full_name, "Nama tidak tersimpan")}`,
          )
          .join("\n")
      : "Tidak ada nama pada sumber ini.";
const paragraph = (label: string, input: unknown) =>
  typeof input === "string" && input.trim() ? `\n${label}\n${input}` : "";

// Templates are the agreed recommendation, not an asserted copy of a client sample.
// Saved counts and money come only from result/snapshot, never live APIs or recalculation.
export function formatReportMessage(
  report: TeamReport,
  unsaved = false,
): ReportMessage {
  const kind = report.report_type || "legacy";
  const data = object(report.report_data),
    result = object(report.result),
    source = object(report.source_snapshot);
  const fieldFinance = (kind === "field_1" || kind === "field_2") && report.schema_version === 2;
  const finance = object(result.finance);
  const context = object(report.context_snapshot),
    pkg = object(context.package);
  const bus = object(context.selected_bus || pkg.bus);
  const header = [
    unsaved
      ? "⚠️ Belum disimpan · pratinjau sementara"
      : "✅ Laporan tersimpan",
    `📋 ${reportTypes[kind]}`,
    report.title,
    `Paket: ${report.package_label || "Tidak terkait paket"}`,
    `Tanggal laporan: ${report.report_date ? reportDate(report.report_date) : "Belum diisi"}`,
    `Staff: ${report.author_name}`,
    ...(pkg.departure_date
      ? [`${kind === "visa" && report.schema_version === 2 ? "Tanggal paket" : "Keberangkatan"}: ${reportDate(value(pkg.departure_date))}`]
      : []),
    ...(bus.bus_number !== undefined ? [`Bus: ${value(bus.bus_number)}`] : []),
    ...(!unsaved && report.id ? [`ID laporan: ${report.id}`] : []),
  ].join("\n");
  const parts: ReportMessage["parts"] = [];
  let body = "";
  if (kind === "legacy") body = report.body;
  else if (kind === "hotel" && report.schema_version === 2) {
    const dated = (input: unknown) =>
      typeof input === "string" && validDate(input)
        ? reportDate(input)
        : "Tidak tersimpan";
    const reference = `Acuan sisa hari: ${dated(context.reference_date)} · ${value(context.timezone)}`;
    body = `🏨 Jumlah kamar: ${value(result.room_count)}\nPenghuni tercatat: ${value(result.people_count)}\nPenghuni baru: ${value(result.added_people_count)}\n${reference}`;
    rows(data.rooms).forEach((input, i) => {
      const room = object(input),
        label = `${value(room.hotel)} · Kamar ${value(room.number)}`;
      const section =
        `🏨 ${label}\nKasur: ${value(room.beds)}\nOrang: ${value(room.people)}\nPenghuni baru: ${value(room.added_people)}\nPeriode sewa: ${dated(room.rental_start_date)} – ${dated(room.rental_end_date)}\n` +
        rows(room.occupants)
          .map((input, n) => {
            const person = object(input);
            return `${n + 1}. ${value(person.name)}\n   Stay: ${dated(person.start_date)} – ${dated(person.end_date)}\n   Sisa saat simpan: ${value(person.days_remaining)} hari`;
          })
          .join("\n");
      parts.push({
        key: `room-${i}`,
        label,
        text: `${header}\n${reference}\n\n${section}`,
      });
      body += `\n\n${section}`;
    });
  } else if (kind === "visa" && report.schema_version === 2) {
    const updateDate =
      report.report_date && validDate(report.report_date)
        ? new Date(report.report_date + "T12:00:00Z").toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })
        : "Belum diisi";

    const pendingRows = rows(source.pending);
    const totalCount = value(result.pending_count);

    // Group by the saved date only; a report date is not a departure date.
    const groupsByDate = new Map<string, unknown[]>();
    if (pendingRows.length > 0) {
      for (const r of pendingRows) {
        const item = object(r);
        const rowDate =
          typeof item.departure_date === "string" && validDate(item.departure_date)
            ? item.departure_date
            : typeof pkg.departure_date === "string" && validDate(pkg.departure_date)
              ? pkg.departure_date
              : "";
        const groupKey = rowDate || "Tanggal paket belum tersedia";
        if (!groupsByDate.has(groupKey)) groupsByDate.set(groupKey, []);
        groupsByDate.get(groupKey)!.push(r);
      }
    }

    const formatVisaStatus = (status: unknown): string => {
      if (typeof status !== "string" || !status.trim()) return "Periksa status";
      const s = status.trim().toLowerCase();
      const map: Record<string, string> = {
        visa_processing: "Status Proses",
        form_filled: "Formulir terisi",
        payment_confirmed: "Pembayaran dikonfirmasi",
        doc_verified: "Dokumen diverifikasi",
        data_inputted: "Data diinput",
        visa_issued: "Visa Terbit",
      };
      return map[s] || status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    };

    let jamaahSections = "";
    if (groupsByDate.size > 0) {
      const sections: string[] = [];
      for (const [dateKey, items] of groupsByDate.entries()) {
        const headerDate = validDate(dateKey)
          ? new Date(dateKey + "T12:00:00Z")
              .toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })
              .toUpperCase()
          : dateKey;
        const list = items
          .map((item, i) => {
            const rowObj = object(item);
            const name = value(rowObj.full_name, "Nama tidak tersimpan");
            const rawStatus =
              typeof rowObj.visa_status === "string" && rowObj.visa_status
                ? rowObj.visa_status
                : typeof rowObj.status === "string"
                  ? rowObj.status
                  : "";
            const statusLabel = formatVisaStatus(rawStatus);
            return `${i + 1}. ${name} — ${statusLabel}`;
          })
          .join("\n");
        sections.push(`🗓️ ${validDate(dateKey) ? "Tanggal paket: " : ""}${headerDate}\n\n${list}`);
      }
      jamaahSections = sections.join("\n\n");
    }

    const passportDeposit =
      data.passport_al_hatim !== undefined || data.passport_al_mudhef !== undefined
        ? `\n\n🛂 JUMLAH SETOR PASPOR\nAl Hatim: ${value(data.passport_al_hatim, "Belum diisi")} jamaah\nAl Mudhef: ${value(data.passport_al_mudhef, "Belum diisi")} jamaah`
        : "";

    body = [
      `📋 LAPORAN VISA BELUM TERBIT`,
      `📅 Update: ${updateDate}`,
      ``,
      `📊 TOTAL VISA BELUM TERBIT: ${totalCount} JAMAAH`,
      `Periksa status: ${value(result.unknown_count)}`,
      ...(!pendingRows.length && !validDate(value(pkg.departure_date,"")) ? ["Tanggal paket belum tersedia"] : []),
      ...(jamaahSections ? [``, jamaahSections] : []),
      ...(rows(source.unknown).length ? [`\n⚠️ STATUS PERLU DIPERIKSA\n${numbered(source.unknown)}`] : []),
      passportDeposit,
      paragraph("Catatan:", data.notes),
      ``,
      `EXIT QATAR BY MISYKAT`,
    ]
      .filter((s) => s !== null && s !== undefined)
      .join("\n");
  } else if (report.schema_version !== 1 && !fieldFinance)
    body =
      "Versi laporan belum didukung. Buka rincian laporan; jangan menganggap angka yang tidak tersedia sebagai nol.";
  else if (kind === "hotel") {
    body = `🏨 ${value(data.hotel)}\nJumlah kamar: ${value(result.room_count)}\nJumlah orang: ${value(result.people_count)}\nJumlah kasur: ${value(result.bed_count)}`;
    rows(data.rooms).forEach((input, i) => {
      const room = object(input),
        label = `Kamar ${value(room.number)}`;
      const section = `🏨 ${value(data.hotel)}\n${label}\nKasur: ${value(room.beds)}\nOrang: ${value(room.people)}\n${numbered(room.names)}${paragraph("Catatan kamar:", room.notes)}`;
      parts.push({ key: `room-${i}`, label, text: `${header}\n\n${section}` });
      body += `\n\n${section}`;
    });
  } else if (kind === "visa" || kind === "full_package") {
    body =
      paragraph("📝 Ringkasan kegiatan:", data.activity_summary) +
      paragraph("Kendala:", data.issues) +
      paragraph("Tindak lanjut:", data.follow_up);
    if (kind === "visa")
      body += `\n\n🛂 Visa\nBelum terbit: ${value(result.pending_count)}\n${numbered(source.pending)}\n\nStatus visa belum tersedia: ${value(result.unknown_count)}\n${numbered(source.unknown)}`;
    else
      body += `\n\n👥 Jamaah pada waktu snapshot: ${value(result.jamaah_count)}\nSudah check-in: ${value(result.checked_in_count)}\n${numbered(source.jamaah)}`;
  } else if (kind === "field_2") {
    body = `👥 Total jamaah: ${value(result.jamaah_count)}`;
    rows(source.groups).forEach((input, i) => {
      const group = object(input),
        label = value(group.variant_name);
      const section = `📦 ${label}\nSubtotal: ${value(group.count)}\n${numbered(group.jamaah)}`;
      parts.push({
        key: `variant-${i}`,
        label: `Varian ${label}`,
        text: `${header}\n\n${section}`,
      });
      body += `\n\n${section}`;
    });
  } else if (kind === "field_1") {
    // Template WhatsApp Klien untuk Format Lapangan 1 (Laporan Keberangkatan)
    const reportDateUpper =
      report.report_date && validDate(report.report_date)
        ? new Date(report.report_date + "T12:00:00Z")
            .toLocaleDateString("id-ID", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            })
            .toUpperCase()
        : "BELUM DIISI";
    const busLabel =
      bus.bus_number !== undefined
        ? `BUS ${bus.bus_number}`
        : data.bus
          ? "BUS: IDENTITAS TIDAK TERSIMPAN"
          : "SELURUH PAKET / SEMUA BUS";

    const expenses = fieldFinance
      ? rows(finance.transactions).filter((row) => object(row).kind === "operational_expense")
      : rows(result.expenses);
    let expensesList = "";
    if (expenses.length) {
      expensesList = expenses
        .map((input, i) => {
          const item = object(input);
          const currency =
            item.currency === "SAR" || item.currency === "IDR"
              ? item.currency
              : "Mata uang tidak tersimpan";
          return `${i + 1}. ${value(item.item)} — ${reportAmount(fieldFinance ? item.amount : item.line_total)} ${currency}\n   ${value(item.quantity)} ${value(item.basis)} × ${reportAmount(item.unit_price)} ${currency}${fieldFinance ? `\n   ${value(item.occurred_on)} · ${value(item.description)} · ${value(item.status)}` : ""}`;
        })
        .join("\n");
    } else if (fieldFinance || Array.isArray(result.expenses)) {
      expensesList = "Tidak ada pengeluaran tercatat.";
    } else {
      expensesList = "Rincian pengeluaran tidak tersimpan.";
    }

    const currencies = object(result.currencies);
    const sarBalance = object(currencies.SAR);
    const idrBalance = object(currencies.IDR);

    body = [
      `📊 LAPORAN KEBERANGKATAN EXIT QATAR`,
      `📅 ${reportDateUpper}`,
      `🚌 ${busLabel}`,
      ``,
      `💵 PENGELUARAN`,
      expensesList,
      ...(!fieldFinance ? [
        ``,
        `-------------------------`,
        `SALDO SEBELUMNYA: ${reportAmount(sarBalance.opening_balance)} SAR`,
        `SALDO HARI INI: ${reportAmount(sarBalance.additional_funds)} SAR`,
        `TOTAL UANG REAL: ${reportAmount(sarBalance.cash_on_hand, "Tidak dicatat")} SAR`,
        ...(sarBalance.remaining !== undefined ? [`Sisa dana hitungan: ${reportAmount(sarBalance.remaining)} SAR`] : []),
      ] : []),
    ].join("\n");

    if (!fieldFinance && currencies.IDR) {
      body += `\n\n💰 Saldo IDR\nSaldo sebelumnya: ${reportAmount(idrBalance.opening_balance)} IDR\nDana masuk tambahan: ${reportAmount(idrBalance.additional_funds)} IDR\nTotal pengeluaran: ${reportAmount(idrBalance.expenses_total)} IDR\nSisa dana hitungan: ${reportAmount(idrBalance.remaining)} IDR\nUang fisik akhir: ${reportAmount(idrBalance.cash_on_hand, "Tidak dicatat")} IDR`;
    }

    for (const currency of Object.keys(currencies)) {
      const note = rows(data.balances)
        .map(object)
        .find((row) => row.currency === currency);
      body += paragraph(
        `Keterangan saldo ${currency}:`,
        note?.discrepancy_note,
      );
    }
  }
  if (fieldFinance) {
    const labels: Record<string, string> = {
      operational_expense: "Pengeluaran operasional", operational_funding: "Dana operasional diterima",
      operational_return: "Dana operasional dikembalikan", payment_link: "Payment tertaut", cash_payment: "Pembayaran cash jamaah",
    };
    const transactions = rows(finance.transactions).map(object)
      .filter((row) => kind !== "field_1" || row.kind !== "operational_expense");
    if (transactions.length) body += `\n\nTRANSAKSI PENUGASAN\n` + transactions.map((row, i) => {
      const currency = row.currency === "SAR" || row.currency === "IDR" ? row.currency : "Mata uang tidak tersimpan";
      return `${i + 1}. ${labels[value(row.kind)] || value(row.kind)} · ${value(row.occurred_on)}\n   ${value(row.description)} — ${reportAmount(row.amount)} ${currency}`
        + (row.kind === "operational_expense" ? `\n   ${value(row.item)} · ${value(row.quantity)} ${value(row.basis)} × ${reportAmount(row.unit_price)} ${currency}` : "")
        + `\n   Status saat simpan: ${value(row.status)}`
        + (row.invoice_id ? ` · Invoice: ${value(row.invoice_id)} · Payment: ${value(row.payment_history_id)}` : "");
    }).join("\n");
    for (const currency of ["SAR", "IDR"]) {
      const totals = object(object(finance.by_currency)[currency]);
      const balance = object(object(finance.cash_balances)[currency]);
      body += `\n\nKeuangan ${currency} saat simpan\nPengeluaran operasional: ${reportAmount(totals.operational_expenses, "Tidak tersimpan")} ${currency}`
        + `\nDana operasional diterima: ${reportAmount(totals.internal_transfer_in, "Tidak tersimpan")} ${currency}`
        + `\nDana operasional dikembalikan: ${reportAmount(totals.internal_transfer_out, "Tidak tersimpan")} ${currency}`
        + `\nSaldo kas petugas: ${balance.amount == null ? "Belum lengkap" : `${reportAmount(balance.amount)} ${currency}`} · ${value(balance.status)}`
        + (balance.amount == null && balance.known_amount != null ? `\nNilai diketahui: ${reportAmount(balance.known_amount)} ${currency} (belum final)` : "")
        + `\nUang fisik akhir: ${reportAmount(balance.cash_on_hand, "Tidak dicatat")} ${currency}`
        + (rows(balance.reasons).length ? `\nAlasan saldo belum lengkap: ${rows(balance.reasons).map((reason) => value(reason)).join(", ")}` : "");
      const opening = rows(data.opening_balances).map(object).find((row) => row.currency === currency);
      if (opening) body += `\nSaldo awal dicatat sekali: ${reportAmount(opening.amount)} ${currency} · ${value(opening.as_of)}`;
      const check = rows(data.cash_checks).map(object).find((row) => row.currency === currency);
      body += paragraph(`Keterangan kas ${currency}:`, check?.discrepancy_note);
    }
    body += `\nAcuan snapshot keuangan: ${value(finance.calculated_at)}\nDana operasional dan saldo kas petugas bukan profit perusahaan. Status payment terkini tersedia pada detail sumber.`;
  }
  if (kind !== "legacy" && !(kind === "visa" && report.schema_version === 2))
    body += paragraph("Catatan:", data.notes);
  if (
    (kind === "field_1" && (report.schema_version === 1 || fieldFinance)) ||
    (kind === "visa" && report.schema_version === 2)
  )
    return {
      text: `${unsaved ? "⚠️ Belum disimpan · pratinjau sementara\n" : ""}${body.trim()}\n\nPaket: ${report.package_label || "Tidak terkait paket"}\nStaff: ${report.author_name}${!unsaved && report.id ? `\nID laporan: ${report.id}` : ""}`,
      parts,
    };
  return { text: `${header}\n\n${body.trim()}`, parts };
}

export function previewReportMessage(
  pkg: EditorPackage,
  kind: Format,
  date: string,
  draft: Draft,
  context?: ReportContext,
  buses?: ReportBus[],
): ReportMessage {
  const data: Record<string, unknown> = {
    ...draft,
    balances: Object.entries(draft.balances).map(([currency, balance]) => ({
      currency,
      ...balance,
    })),
    rooms: draft.rooms.map((room) => ({
      ...room,
      names: room.names.map((name) => name || "Belum diisi"),
    })),
  };
  let result: Record<string, unknown> = { ...context?.result };
  if (draft.finance && (kind === "field_1" || kind === "field_2")) {
    const totals = { SAR: { operational_expenses: "0.00", internal_transfer_in: "0.00", internal_transfer_out: "0.00" },
      IDR: { operational_expenses: "0.00", internal_transfer_in: "0.00", internal_transfer_out: "0.00" } };
    const transactions = draft.finance.transactions.map(row => {
      let amount = "Belum lengkap";
      try {
        amount = row.kind === "operational_expense" && /^\d+$/.test(row.quantity || "") && +row.quantity! > 0
          ? decimal(BigInt(row.quantity!) * moneyMinor(row.unit_price || "")) : decimal(moneyMinor(row.amount || ""));
      } catch { /* Incomplete input stays explicit. */ }
      const key = row.kind === "operational_expense" ? "operational_expenses" : row.kind === "operational_funding"
        ? "internal_transfer_in" : row.kind === "operational_return" ? "internal_transfer_out" : undefined;
      if (key && (row.currency === "SAR" || row.currency === "IDR")) {
        try { totals[row.currency][key] = decimal(moneyMinor(totals[row.currency][key]) + moneyMinor(amount)); }
        catch { totals[row.currency][key] = "Belum lengkap"; }
      }
      return { ...row, amount, status: row.kind === "cash_payment" || row.kind === "payment_link" ? "Belum diverifikasi" : "Pratinjau sementara" };
    });
    data.opening_balances = draft.finance.opening_balances;
    data.cash_checks = draft.finance.cash_checks;
    result = { ...result, finance: { transactions, by_currency: totals,
      cash_balances: Object.fromEntries(["SAR", "IDR"].map(currency => [currency, { amount: null, status: "Belum lengkap",
        cash_on_hand: draft.finance?.cash_checks.find(row => row.currency === currency)?.cash_on_hand || null,
        reasons: ["Saldo akhir dan pembayaran divalidasi server saat simpan"] }])), calculated_at: "Belum disimpan" } };
  } else if (kind === "hotel") {
    const count = (key: "people" | "beds") =>
      draft.rooms.every((room) => /^\d+$/.test(room[key]) && +room[key] > 0)
        ? draft.rooms.reduce((sum, room) => sum + +room[key], 0)
        : "Belum lengkap";
    result = {
      room_count: draft.rooms.length,
      people_count: count("people"),
      bed_count: count("beds"),
    };
  } else if (kind === "field_1") {
    try {
      const preview = expensePreview(draft);
      result = {
        ...result,
        expenses: draft.expenses.map((row, i) => ({
          ...row,
          line_total: preview.lines[i],
        })),
        currencies: Object.fromEntries(
          Object.entries(preview.currencies).map(([currency, balance]) => [
            currency,
            {
              ...draft.balances[currency as "SAR" | "IDR"],
              ...balance,
              cash_on_hand:
                draft.balances[currency as "SAR" | "IDR"].cash_on_hand || null,
            },
          ]),
        ),
      };
    } catch {
      result = {
        ...result,
        expenses: draft.expenses.map((row) => ({
          ...row,
          quantity: row.quantity || "Belum lengkap",
          unit_price: row.unit_price || "Belum lengkap",
          line_total: "Belum lengkap",
        })),
      };
    }
  }
  const report: TeamReport = {
    id: "",
    title: [reportTypes[kind], pkg.name, pkg.group, date]
      .filter(Boolean)
      .join(" · "),
    body: "",
    package_label: [pkg.name, pkg.group].filter(Boolean).join(" · "),
    report_date: date,
    author: null,
    author_name: "Akun aktif · ditetapkan server saat simpan",
    created_at: "",
    report_type: kind,
    schema_version: kind === "visa" || ((kind === "field_1" || kind === "field_2") && draft.finance) ? 2 : 1,
    report_data: data,
    result,
    source_snapshot: context?.source_snapshot || {},
    context_snapshot: {
      package: context?.package || pkg,
      selected_bus:
        context?.selected_bus ||
        buses?.find((bus) => String(bus.id) === draft.bus),
    },
  };
  return formatReportMessage(report, true);
}
