import { reportTypes, validDate, type TeamRole } from "../teamData";
import type { AccountReportFormat } from "../../../utils/reportFormats";
export type Format = Exclude<keyof typeof reportTypes, "legacy">;
export const formats: Format[] = [
  "visa",
  "full_package",
  "hotel",
  "field_1",
  "field_2",
];
export const hotels = ["Ajwa Al Hutaim", "Zouq Al Khayal", "Zad Almajd"];
export type Currency = "SAR" | "IDR";
export type Room = {
  number: string;
  beds: string;
  people: string;
  names: string[];
  notes: string;
};
export type Expense = {
  item: string;
  basis: string;
  quantity: string;
  unit_price: string;
  currency: Currency;
};
export type Balance = {
  opening_balance: string;
  additional_funds: string;
  cash_on_hand: string;
  discrepancy_note: string;
};
export type FieldTransaction = {
  transaction_id: string;
  kind: "operational_expense" | "operational_funding" | "operational_return" | "payment_link" | "cash_payment";
  occurred_on: string;
  currency: Currency;
  description: string;
  item?: string;
  basis?: string;
  quantity?: string;
  unit_price?: string;
  amount?: string;
  invoice_id?: string;
  payment_history_id?: string;
  cash_payment_address?: string;
};
export type FieldFinanceDraft = {
  request_id: string;
  transactions: FieldTransaction[];
  opening_balances: { currency: Currency; amount: string; as_of: string }[];
  cash_checks: { currency: Currency; cash_on_hand: string; discrepancy_note: string }[];
};
export type Draft = {
  passport_al_hatim: string;
  passport_al_mudhef: string;
  activity_summary: string;
  issues: string;
  follow_up: string;
  notes: string;
  bus: string;
  hotel: string;
  rooms: Room[];
  expenses: Expense[];
  balances: Record<Currency, Balance>;
  finance?: FieldFinanceDraft;
};
export type Assignment = {
  id: number;
  package: number;
  report_type: Format;
  is_active: boolean;
};
export type ReportBus = {
  id: number;
  bus_number: number;
  capacity: number;
  status: string;
};
export type EditorPackage = {
  id: number;
  name: string;
  group: string;
  departure_date: string | null;
  is_archived: boolean;
  package_type?: string | null;
  variants: { id: number; name: string; variant_type: string }[];
};
export type SourceRow = {
  id: number;
  full_name: string;
  variant_id: number | null;
  variant__name: string | null;
  status: string;
  visa_status: string | null;
  is_checked_in: boolean;
};
export type SourceGroup = {
  variant_id: number | null;
  variant_name: string;
  is_unknown: boolean;
  count: number;
  jamaah: SourceRow[];
};
export type ReportContext = {
  package: EditorPackage;
  buses: ReportBus[];
  selected_bus: ReportBus | null;
  source_snapshot: {
    groups?: SourceGroup[];
    pending?: SourceRow[];
    unknown?: SourceRow[];
    jamaah?: SourceRow[];
  };
  result: Record<string, number>;
  quantity_basis: {
    jamaah_count: number;
    bus_count: number;
    scope: { package_id: number; bus_id: number | null };
    bus_definition: string;
  };
  preview_token: string;
  preview_expires_in: number;
};
export type StructuredInput = {
  package: number;
  report_type: Format;
  report_date: string;
  report_data: Record<string, unknown>;
  preview_token?: string;
  input_version?: 2;
  request_id?: string;
};
export type Errors = Record<string, string>;
export class FormFailure extends Error {
  fields: Errors;
  constructor(fields: Errors) {
    super("Periksa isian yang ditandai.");
    this.fields = fields;
  }
}
export const automatic = (kind: Format) =>
  ["visa", "field_1", "field_2"].includes(kind);
export const newRoom = (): Room => ({
  number: "",
  beds: "1",
  people: "1",
  names: [""],
  notes: "",
});
export const newBalance = (): Balance => ({
  opening_balance: "",
  additional_funds: "",
  cash_on_hand: "",
  discrepancy_note: "",
});
export const field1DefaultExpenses: Expense[] = [
  {
    item: "Bus Abu Ziad",
    basis: "bus",
    quantity: "",
    unit_price: "",
    currency: "SAR",
  },
  {
    item: "Bakhsis Supir",
    basis: "bus",
    quantity: "",
    unit_price: "",
    currency: "SAR",
  },
  {
    item: "Air Mineral",
    basis: "kardus",
    quantity: "",
    unit_price: "",
    currency: "SAR",
  },
  {
    item: "Nasi Qatar",
    basis: "pax",
    quantity: "",
    unit_price: "",
    currency: "SAR",
  },
  {
    item: "Snack",
    basis: "pax",
    quantity: "",
    unit_price: "",
    currency: "SAR",
  },
  {
    item: "Nasi Saudi",
    basis: "pax",
    quantity: "",
    unit_price: "",
    currency: "SAR",
  },
  {
    item: "Gaji Ketua Bus",
    basis: "orang",
    quantity: "",
    unit_price: "",
    currency: "IDR",
  },
  {
    item: "Kuota eSIM",
    basis: "orang",
    quantity: "",
    unit_price: "",
    currency: "IDR",
  },
  {
    item: "Kopi dan Rokok",
    basis: "manual",
    quantity: "",
    unit_price: "",
    currency: "SAR",
  },
];
// Display-only examples. Never inserted into payloads or treated as package tariffs.
export const field1ExampleRates: Record<string, string> = {
  "Bus Abu Ziad": "13000",
  "Bakhsis Supir": "500",
  "Air Mineral": "15",
  "Nasi Qatar": "25",
  Snack: "8",
  "Nasi Saudi": "15",
  "Gaji Ketua Bus": "1000000",
  "Kuota eSIM": "100000",
};

export const newDraft = (kind?: Format | ""): Draft => ({
  passport_al_hatim: "",
  passport_al_mudhef: "",
  activity_summary: "",
  issues: "",
  follow_up: "",
  notes: "",
  bus: "",
  hotel: "",
  rooms: [newRoom()],
  expenses:
    kind === "field_1" ? field1DefaultExpenses.map((e) => ({ ...e })) : [],
  balances: { SAR: newBalance(), IDR: newBalance() },
});
function fieldDefaults(kind: Format | "", date: string): FieldFinanceDraft {
  return { request_id: "", opening_balances: [], cash_checks: [], transactions: kind === "field_1"
    ? field1DefaultExpenses.map(row => ({ ...row, transaction_id: "", kind: "operational_expense",
        occurred_on: date, description: row.item })) : [] };
}
export function newFieldDraft(kind: Format | "", date: string): Draft {
  const draft = newDraft(kind);
  if (kind === "field_1" || kind === "field_2") {
    draft.finance = fieldDefaults(kind, date);
    draft.finance.request_id = crypto.randomUUID();
    draft.finance.transactions = draft.finance.transactions.map(row => ({ ...row, transaction_id: crypto.randomUUID() }));
  }
  return draft;
}
export function dirtyDraft(draft: Draft, kind?: Format | "", date = "") {
  const baseline = newDraft(kind);
  if (!draft.finance) return JSON.stringify(draft) !== JSON.stringify(baseline);
  baseline.finance = fieldDefaults(kind || "", date);
  const normalised = { ...draft, finance: { ...draft.finance, request_id: "",
    transactions: draft.finance.transactions.map(row => ({ ...row, transaction_id: "" })) } };
  return JSON.stringify(normalised) !== JSON.stringify(baseline);
}

export function availableFormats(
  pkg: EditorPackage,
  assignments: Assignment[],
  role: TeamRole,
  accountFormat?: AccountReportFormat | null,
): Format[] {
  if (pkg.is_archived) return [];
  return formats.filter((kind) => {
    if (
      role === "staff" &&
      (kind !== accountFormat ||
        !assignments.some((a) => a.package === pkg.id && a.is_active))
    )
      return false;
    if (kind === "visa") return pkg.package_type === "visa_only";
    return kind === "full_package"
      ? pkg.variants.some((v) =>
          ["full_package", "plane_bus"].includes(v.variant_type),
        )
      : true;
  });
}
const moneyMax = 999999999999999n;
export function moneyMinor(text: string): bigint {
  if (!/^\d+(?:\.\d{1,2})?$/.test(text.trim()))
    throw new Error(
      "Nominal wajib nonnegatif dengan maksimal 2 desimal, tanpa pemisah ribuan.",
    );
  const [whole, fraction = ""] = text.trim().split(".");
  if (whole.replace(/^0+/, "").length > 13)
    throw new Error("Nominal melebihi batas 13 digit sebelum desimal.");
  const value = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (value > moneyMax) throw new Error("Nominal melebihi batas.");
  return value;
}
export function decimal(value: bigint): string {
  if (value > moneyMax || value < -moneyMax)
    throw new Error("Hasil perhitungan melebihi batas nominal.");
  const n = value < 0n ? -value : value;
  return `${value < 0n ? "-" : ""}${n / 100n}.${String(n % 100n).padStart(2, "0")}`;
}
export function expensePreview(draft: Draft) {
  const totals: Partial<Record<Currency, bigint>> = {};
  const lines = draft.expenses.map((expense) => {
    if (
      !/^\d+$/.test(expense.quantity) ||
      +expense.quantity < 1 ||
      +expense.quantity > 1000000
    )
      throw new Error("Kuantitas wajib bilangan bulat positif.");
    const amount = BigInt(expense.quantity) * moneyMinor(expense.unit_price);
    totals[expense.currency] = (totals[expense.currency] || 0n) + amount;
    return decimal(amount);
  });
  const currencies: Partial<
    Record<
      Currency,
      { expenses_total: string; remaining: string; discrepancy: string | null }
    >
  > = {};
  for (const currency of ["SAR", "IDR"] as const)
    if (totals[currency] !== undefined) {
      const balance = draft.balances[currency];
      const remaining =
        moneyMinor(balance.opening_balance) +
        moneyMinor(balance.additional_funds) -
        totals[currency]!;
      currencies[currency] = {
        expenses_total: decimal(totals[currency]!),
        remaining: decimal(remaining),
        discrepancy: balance.cash_on_hand.trim()
          ? decimal(moneyMinor(balance.cash_on_hand) - remaining)
          : null,
      };
    }
  return { lines, currencies };
}
export function structuredInput(
  packageId: number,
  kind: Format,
  date: string,
  draft: Draft,
  token?: string,
): StructuredInput {
  const errors: Errors = {};
  const text = (value: string, path: string, max = 2000, required = false) => {
    const trimmed = value.trim();
    if ((required && !trimmed) || [...trimmed].length > max)
      errors[path] = `Wajib sesuai isian; maksimal ${max} karakter.`;
    return trimmed;
  };
  const number = (value: string, path: string, max = 1000000) => {
    if (!/^\d+$/.test(value) || +value < 1 || +value > max)
      errors[path] = `Isi bilangan bulat 1–${max}.`;
    return +value;
  };
  const money = (value: string, path: string) => {
    try {
      return decimal(moneyMinor(value));
    } catch (e) {
      errors[path] = (e as Error).message;
      return "";
    }
  };
  if (!Number.isSafeInteger(packageId) || packageId < 1)
    errors.package = "Pilih paket nyata.";
  if (!formats.includes(kind))
    errors.report_type = "Pilih format yang tersedia.";
  if (!validDate(date)) errors.report_date = "Isi tanggal laporan yang valid.";
  if (automatic(kind) && !token)
    errors.preview_token = "Muat dan periksa sumber backend sebelum menyimpan.";
  const data: Record<string, unknown> = {
    notes: text(draft.notes, "report_data.notes"),
  };
  const finance = kind === "field_1" || kind === "field_2" ? draft.finance : undefined;
  if (finance) {
    const uuid = (value: string, path: string) => {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))
        errors[path] = "Identitas transaksi tidak valid. Muat kembali draft yang sama.";
      return value;
    };
    const dated = (value: string, path: string) => {
      if (!validDate(value) || value > date)
        errors[path] = "Tanggal wajib valid dan tidak melewati tanggal laporan.";
      return value;
    };
    const currency = (value: Currency, path: string) => {
      if (!["SAR", "IDR"].includes(value)) errors[path] = "Pilih SAR atau IDR.";
      return value;
    };
    const positiveMoney = (value: string | undefined, path: string) => {
      const amount = money(value || "", path);
      if (amount === "0.00") errors[path] = "Nominal harus lebih besar dari nol.";
      return amount;
    };
    uuid(finance.request_id, "request_id");
    if (finance.transactions.length > 200) errors["report_data.transactions"] = "Maksimal 200 transaksi.";
    const identities = new Set<string>(), histories = new Set<number>();
    data.transactions = finance.transactions.map((row, index) => {
      const p = `report_data.transactions.${index}`;
      const id = uuid(row.transaction_id, `${p}.transaction_id`).toLowerCase();
      if (identities.has(id)) errors[`${p}.transaction_id`] = "Identitas transaksi tidak boleh berulang.";
      identities.add(id);
      const item: Record<string, unknown> = {
        transaction_id: row.transaction_id, kind: row.kind,
        occurred_on: dated(row.occurred_on, `${p}.occurred_on`),
        currency: currency(row.currency, `${p}.currency`),
        description: text(row.description, `${p}.description`, 500, true),
      };
      if (row.kind === "operational_expense") {
        item.item = text(row.item || "", `${p}.item`, 150, true);
        item.basis = text(row.basis || "", `${p}.basis`, 150, true);
        item.quantity = number(row.quantity || "", `${p}.quantity`);
        item.unit_price = positiveMoney(row.unit_price, `${p}.unit_price`);
        if (!errors[`${p}.quantity`] && !errors[`${p}.unit_price`])
          try { decimal(BigInt(item.quantity as number) * moneyMinor(item.unit_price as string)); }
          catch (error) { errors[`${p}.unit_price`] = (error as Error).message; }
      } else if (["operational_funding", "operational_return", "payment_link", "cash_payment"].includes(row.kind)) {
        item.amount = positiveMoney(row.amount, `${p}.amount`);
        if (row.kind === "payment_link" || row.kind === "cash_payment")
          item.invoice_id = number(row.invoice_id || "", `${p}.invoice_id`, Number.MAX_SAFE_INTEGER);
        if (row.kind === "payment_link") {
          item.payment_history_id = number(row.payment_history_id || "", `${p}.payment_history_id`, Number.MAX_SAFE_INTEGER);
          if (histories.has(item.payment_history_id as number)) errors[`${p}.payment_history_id`] = "Payment hanya boleh ditautkan sekali.";
          histories.add(item.payment_history_id as number);
        }
        if (row.kind === "cash_payment") {
          if (row.currency !== "SAR") errors[`${p}.currency`] = "Pembayaran cash jamaah hanya SAR.";
          item.payment_type = "full";
          item.cash_payment_address = text(row.cash_payment_address || "", `${p}.cash_payment_address`, 1000, true);
        }
      } else errors[`${p}.kind`] = "Pilih jenis transaksi yang tersedia.";
      return item;
    });
    for (const key of ["opening_balances", "cash_checks"] as const) {
      const seen = new Set<Currency>();
      if (finance[key].length > 2) errors[`report_data.${key}`] = "Maksimal satu isian per mata uang.";
      data[key] = finance[key].map((row, index) => {
        const p = `report_data.${key}.${index}`;
        currency(row.currency, `${p}.currency`);
        if (seen.has(row.currency)) errors[`${p}.currency`] = "Mata uang tidak boleh berulang.";
        seen.add(row.currency);
        return "amount" in row
          ? { currency: row.currency, amount: money(row.amount, `${p}.amount`), as_of: dated(row.as_of, `${p}.as_of`) }
          : { currency: row.currency, cash_on_hand: row.cash_on_hand.trim() ? money(row.cash_on_hand, `${p}.cash_on_hand`) : null,
              discrepancy_note: text(row.discrepancy_note, `${p}.discrepancy_note`) };
      });
    }
    if (![finance.transactions, finance.opening_balances, finance.cash_checks].some((rows) => rows.length))
      errors.report_data = "Isi transaksi, saldo awal, atau pemeriksaan kas.";
  }
  if (kind === "visa") {
    for (const field of ["passport_al_hatim", "passport_al_mudhef"] as const) {
      const raw = draft[field];
      if (!/^\d+$/.test(raw) || +raw > 1000000)
        errors[`report_data.${field}`] = "Isi bilangan bulat 0–1000000.";
      data[field] = +raw;
    }
  }
  if (kind === "full_package") {
    data.activity_summary = text(
      draft.activity_summary,
      "report_data.activity_summary",
      2000,
      true,
    );
    data.issues = text(draft.issues, "report_data.issues");
    if (kind === "full_package")
      data.follow_up = text(draft.follow_up, "report_data.follow_up");
  }
  if (["full_package", "field_1", "field_2"].includes(kind) && draft.bus)
    data.bus = number(draft.bus, "report_data.bus");
  if (kind === "hotel") {
    data.hotel = draft.hotel;
    if (!hotels.includes(draft.hotel))
      errors["report_data.hotel"] = "Pilih hotel yang tersedia.";
    if (draft.rooms.length < 1 || draft.rooms.length > 100)
      errors["report_data.rooms"] = "Isi 1–100 kamar.";
    const seen = new Set<string>();
    data.rooms = draft.rooms.map((room, index) => {
      const p = `report_data.rooms.${index}`;
      const numberText = text(room.number, `${p}.number`, 50, true);
      if (seen.has(numberText.toLocaleLowerCase()))
        errors[`${p}.number`] = "Nomor kamar harus unik.";
      seen.add(numberText.toLocaleLowerCase());
      const people = number(room.people, `${p}.people`, 200);
      if (room.names.length !== people)
        errors[`${p}.names`] =
          "Jumlah nama harus sesuai jumlah orang, bukan kasur.";
      return {
        number: numberText,
        beds: number(room.beds, `${p}.beds`),
        people,
        names: room.names.map((name, n) =>
          text(name, `${p}.names.${n}`, 150, true),
        ),
        notes: text(room.notes, `${p}.notes`),
      };
    });
  }
  if (kind === "field_1" && !finance) {
    if (draft.expenses.length > 200)
      errors["report_data.expenses"] = "Maksimal 200 pengeluaran.";
    data.expenses = draft.expenses.map((expense, index) => {
      const p = `report_data.expenses.${index}`;
      if (!["SAR", "IDR"].includes(expense.currency))
        errors[`${p}.currency`] = "Pilih SAR atau IDR.";
      return {
        item: text(expense.item, `${p}.item`, 150, true),
        basis: text(expense.basis, `${p}.basis`, 150, true),
        quantity: number(expense.quantity, `${p}.quantity`),
        unit_price: money(expense.unit_price, `${p}.unit_price`),
        currency: expense.currency,
      };
    });
    const used = (["SAR", "IDR"] as const).filter((currency) =>
      draft.expenses.some((e) => e.currency === currency),
    );
    data.balances = used.map((currency, index) => {
      const b = draft.balances[currency],
        p = `report_data.balances.${index}`;
      return {
        currency,
        opening_balance: money(b.opening_balance, `${p}.opening_balance`),
        additional_funds: money(b.additional_funds, `${p}.additional_funds`),
        cash_on_hand: b.cash_on_hand.trim()
          ? money(b.cash_on_hand, `${p}.cash_on_hand`)
          : null,
        discrepancy_note: text(b.discrepancy_note, `${p}.discrepancy_note`),
      };
    });
    if (!Object.keys(errors).length)
      try {
        const preview = expensePreview(draft);
        used.forEach((currency, index) => {
          const c = preview.currencies[currency]!;
          if (
            (moneyMinorSigned(c.remaining) < 0n ||
              (c.discrepancy !== null &&
                moneyMinorSigned(c.discrepancy) !== 0n)) &&
            !draft.balances[currency].discrepancy_note.trim()
          )
            errors[`report_data.balances.${index}.discrepancy_note`] =
              "Jelaskan sisa dana negatif atau selisih uang fisik.";
        });
      } catch (e) {
        errors["report_data.expenses"] = (e as Error).message;
      }
  }
  if (Object.keys(errors).length) throw new FormFailure(errors);
  return {
    package: packageId,
    report_type: kind,
    report_date: date,
    report_data: data,
    ...(finance ? { input_version: 2 as const, request_id: finance.request_id } : {}),
    ...(automatic(kind) ? { preview_token: token } : {}),
  };
}
const moneyMinorSigned = (value: string) =>
  value.startsWith("-") ? -moneyMinor(value.slice(1)) : moneyMinor(value);
export function fieldErrors(error: unknown): Errors {
  if (error instanceof FormFailure) return error.fields;
  const response = (error as { response?: { data?: unknown } })?.response?.data;
  if (!response || typeof response !== "object")
    return {
      __all__:
        error instanceof Error ? error.message : "Layanan gagal. Coba lagi.",
    };
  const result: Errors = {};
  const visit = (value: unknown, path: string) => {
    if (typeof value === "string") {
      result[path || "__all__"] = value;
      return;
    }
    if (Array.isArray(value) && value.every((v) => typeof v === "string")) {
      if (value.length) result[path || "__all__"] = value.join(" ");
      return;
    }
    if (value && typeof value === "object")
      Object.entries(value).forEach(([key, child]) => {
        if (key !== "code")
          visit(
            child,
            ["detail", "non_field_errors"].includes(key)
              ? path
              : path
                ? `${path}.${key}`
                : key,
          );
      });
  };
  visit(response, "");
  // Calculation validation emits dotted paths without the serializer envelope.
  for (const path of Object.keys(result)) {
    if (/^(expenses|balances|transactions|opening_balances|cash_checks)(\.|$)/.test(path)) {
      result[`report_data.${path}`] = result[path];
      delete result[path];
    }
  }
  return Object.keys(result).length
    ? result
    : { __all__: "Respons gagal tidak lengkap. Coba lagi." };
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Respons editor tidak valid.");
  return value as Record<string, unknown>;
}
function string(value: unknown): string {
  if (typeof value !== "string") throw new Error("Teks sumber tidak lengkap.");
  return value;
}
function integer(value: unknown, min = 0): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min)
    throw new Error("Angka sumber tidak valid.");
  return value;
}
function array(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error("Daftar sumber tidak lengkap.");
  return value;
}
export function readEditorPackage(value: unknown): EditorPackage {
  const d = object(value);
  if (d.departure_date !== null && !validDate(string(d.departure_date)))
    throw new Error("Tanggal paket tidak valid.");
  return {
    id: integer(d.id, 1),
    name: string(d.name),
    group: string(d.group),
    departure_date: d.departure_date as string | null,
    is_archived: d.is_archived === true,
    package_type: typeof d.package_type === "string" ? d.package_type : null,
    variants: array(d.variants).map((v) => {
      const row = object(v);
      return {
        id: integer(row.id, 1),
        name: string(row.name),
        variant_type: string(row.variant_type),
      };
    }),
  };
}
export function readAssignment(value: unknown): Assignment {
  const d = object(value);
  if (
    !formats.includes(d.report_type as Format) ||
    typeof d.is_active !== "boolean"
  )
    throw new Error("Penugasan tidak valid.");
  return {
    id: integer(d.id, 1),
    package: integer(d.package, 1),
    report_type: d.report_type as Format,
    is_active: d.is_active,
  };
}
export function readBus(value: unknown): ReportBus {
  const d = object(value);
  return {
    id: integer(d.id, 1),
    bus_number: integer(d.bus_number, 1),
    capacity: integer(d.capacity, 1),
    status: string(d.status),
  };
}
function readRows(value: unknown): SourceRow[] {
  return array(value).map((v) => {
    const d = object(v);
    if (typeof d.is_checked_in !== "boolean")
      throw new Error("Status sumber tidak lengkap.");
    return {
      id: integer(d.id, 1),
      full_name: string(d.full_name),
      variant_id: d.variant_id === null ? null : integer(d.variant_id, 1),
      variant__name: d.variant__name === null ? null : string(d.variant__name),
      status: string(d.status),
      visa_status: d.visa_status === null ? null : string(d.visa_status),
      is_checked_in: d.is_checked_in,
    };
  });
}
export function readContext(
  value: unknown,
  packageId: number,
  kind: Format,
  bus: string,
): ReportContext {
  const d = object(value),
    pkg = readEditorPackage(d.package),
    source = object(d.source_snapshot),
    rawResult = object(d.result),
    basis = object(d.quantity_basis),
    scope = object(basis.scope);
  const buses = array(d.buses).map(readBus),
    selected = d.selected_bus === null ? null : readBus(d.selected_bus);
  if (
    pkg.id !== packageId ||
    scope.package_id !== packageId ||
    scope.bus_id !== (bus ? +bus : null) ||
    (selected?.id || null) !== (bus ? +bus : null)
  )
    throw new Error("Sumber tidak sesuai konteks yang dipilih.");
  const result = Object.fromEntries(
    Object.entries(rawResult).map(([key, n]) => [key, integer(n)]),
  );
  let rows: SourceRow[];
  const saved: ReportContext["source_snapshot"] = {};
  if (kind === "visa") {
    saved.pending = readRows(source.pending);
    saved.unknown = readRows(source.unknown);
    rows = [...saved.pending, ...saved.unknown];
    if (
      result.pending_count !== saved.pending.length ||
      result.unknown_count !== saved.unknown.length ||
      buses.length ||
      selected
    )
      throw new Error("Rekap Visa tidak konsisten.");
  } else if (kind === "field_2") {
    saved.groups = array(source.groups).map((v) => {
      const g = object(v),
        jamaah = readRows(g.jamaah),
        count = integer(g.count);
      if (count !== jamaah.length || typeof g.is_unknown !== "boolean")
        throw new Error("Subtotal varian tidak sesuai daftar sumber.");
      return {
        variant_id: g.variant_id === null ? null : integer(g.variant_id, 1),
        variant_name: string(g.variant_name),
        is_unknown: g.is_unknown,
        count,
        jamaah,
      };
    });
    rows = saved.groups.flatMap((g) => g.jamaah);
    if (result.jamaah_count !== rows.length)
      throw new Error("Total varian tidak konsisten.");
  } else {
    saved.jamaah = readRows(source.jamaah);
    rows = saved.jamaah;
    if (result.jamaah_count !== rows.length)
      throw new Error("Total sumber tidak konsisten.");
  }
  if (new Set(rows.map((r) => r.id)).size !== rows.length)
    throw new Error("Sumber berisi jamaah ganda.");
  const quantity_basis = {
    jamaah_count: integer(basis.jamaah_count),
    bus_count: integer(basis.bus_count),
    scope: { package_id: packageId, bus_id: bus ? +bus : null },
    bus_definition: string(basis.bus_definition),
  };
  if (
    quantity_basis.jamaah_count !==
      (kind === "visa" ? result.pending_count : result.jamaah_count) ||
    quantity_basis.bus_count !== (selected ? 1 : buses.length)
  )
    throw new Error("Dasar kuantitas tidak sesuai sumber.");
  const preview_token = string(d.preview_token);
  if (!preview_token) throw new Error("Token pratinjau belum tersedia.");
  return {
    package: pkg,
    buses,
    selected_bus: selected,
    source_snapshot: saved,
    result,
    quantity_basis,
    preview_token,
    preview_expires_in: integer(d.preview_expires_in, 1),
  };
}
