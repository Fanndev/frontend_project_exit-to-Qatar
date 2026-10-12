export type NoteCurrency = "IDR" | "SAR";
export interface NoteTransaction { direction: "in" | "out"; category: string; currency: NoteCurrency; amountMinor: number }
export interface TeamNote { id: string; authorId: number; authorName: string; title: string; body: string; date: string; packageName: string; createdAt: string; transactions: NoteTransaction[] }
export type NoteInput = Pick<TeamNote, "title" | "body" | "date" | "packageName" | "transactions">;
export function parseNoteAmount(value: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error("Nominal harus positif, tanpa pemisah ribuan. Gunakan titik untuk desimal.");
  const [whole, fraction = ""] = value.split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 1000000000000) throw new Error("Nominal di luar batas yang didukung.");
  return amount;
}
export function formatNoteMoney(amountMinor: number, currency: NoteCurrency) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency, minimumFractionDigits: currency === "SAR" ? 2 : 0, maximumFractionDigits: 2 }).format(amountMinor / 100);
}
export function summarizeNotes(notes: TeamNote[]) {
  const totals = { IDR: { incoming: 0, outgoing: 0 }, SAR: { incoming: 0, outgoing: 0 } };
  for (const note of notes) for (const row of note.transactions) {
    const key = row.direction === "in" ? "incoming" : "outgoing";
    const next = totals[row.currency][key] + row.amountMinor;
    if (!Number.isSafeInteger(next)) throw new Error("Jumlah catatan melebihi batas nominal aman.");
    totals[row.currency][key] = next;
  }
  return totals;
}
export function readTeamNotes(value: unknown): TeamNote[] {
  const notes = (value as { notes?: unknown })?.notes;
  if (!Array.isArray(notes)) throw new Error("Data catatan tidak lengkap.");
  for (const note of notes) {
    if (!note || typeof note.id !== "string" || !Number.isSafeInteger(note.authorId) || ["authorName", "title", "body", "date", "packageName", "createdAt"].some(key => typeof note[key] !== "string") || !/^\d{4}-\d{2}-\d{2}$/.test(note.date) || !Number.isFinite(Date.parse(note.date)) || new Date(note.date).toISOString().slice(0, 10) !== note.date || !Array.isArray(note.transactions)) throw new Error("Data catatan tidak valid.");
    for (const row of note.transactions) if (!row || !["in", "out"].includes(row.direction) || !["IDR", "SAR"].includes(row.currency) || typeof row.category !== "string" || !Number.isSafeInteger(row.amountMinor) || row.amountMinor <= 0 || row.amountMinor > 1000000000000) throw new Error("Data transaksi catatan tidak valid.");
  }
  summarizeNotes(notes);
  return notes;
}
