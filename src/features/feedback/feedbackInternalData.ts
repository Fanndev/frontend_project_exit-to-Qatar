import { feedbackRecord } from './feedbackData';
import { readFeedbackDefinition, trimFeedbackText, type PublicFeedbackForm } from './feedbackPublicData';
import { validDate } from '../team-notes/teamData';

export const deliveryLabels = { pending: 'Menunggu pengiriman', sending: 'Sedang dikirim', accepted: 'Diterima provider', failed: 'Gagal', unknown: 'Hasil belum diketahui', skipped: 'Pengiriman dilewati' } as const;
export type DeliveryStatus = keyof typeof deliveryLabels;
export type FeedbackTab = 'invitations' | 'responses';
type Context = { id: string; jamaah: number; jamaah_name: string; service_type: 'full_package' | 'visa_only'; package: number | null; package_name: string; package_group: string; departure_date: string | null };
export type Invitation = Context & { context_key: string; completed_at: string; send_after: string; expires_at: string; consumed_at: string | null; delivery_status: DeliveryStatus; created_at: string; response_id: string | null };
type Attempt = { attempt_number: number; status: DeliveryStatus; provider_reference: string; failure_code: string; started_at: string; finished_at: string | null };
export type InvitationDetail = Invitation & { delivery_attempts: Attempt[] };
export type FeedbackResponse = Context & { invitation: string; overall_rating: number; staff_rating: number; message: string; suggestion: string; allow_follow_up: boolean; submitted_at: string; reviewed_at: string | null; reviewed_by: number | null; reviewed_by_name: string };
export type FeedbackNote = { id: string; body: string; author: number | null; author_name: string; created_at: string };
export type ResponseDetail = FeedbackResponse & { form: PublicFeedbackForm['form']; notes: FeedbackNote[] };
export type FeedbackPage<T> = { items: T[]; count: number; pages: number; next: string | null; previous: string | null };
export type FeedbackSummary = { invitations_count: number; responses_count: number; unreviewed_count: number };
export type FeedbackFilters = { search?: string; service_type?: string; package_id?: string; date_from?: string; date_to?: string; reviewed?: string; delivery_status?: string };
export type PackageChoice = { id: number; name: string; group: string };

function text(value: unknown): string { if (typeof value !== 'string') throw new Error('Data feedback tidak lengkap.'); return value; }
function integer(value: unknown, min = 0): number { if (!Number.isSafeInteger(value) || (value as number) < min) throw new Error('Angka feedback tidak valid.'); return value as number; }
function actor(value: unknown) { return value === null ? null : integer(value, 1); }
function uuid(value: unknown): string { const id = text(value); if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) throw new Error('ID feedback tidak valid.'); return id; }
function timestamp(value: unknown): string { const date = text(value); if (!Number.isFinite(Date.parse(date))) throw new Error('Waktu feedback tidak valid.'); return date; }
function nullableTime(value: unknown) { return value === null ? null : timestamp(value); }
function delivery(value: unknown): DeliveryStatus { const status = text(value); if (!Object.hasOwn(deliveryLabels, status)) throw new Error('Status pengiriman tidak valid.'); return status as DeliveryStatus; }
function context(value: Record<string, unknown>): Context {
  if (value.service_type !== 'full_package' && value.service_type !== 'visa_only') throw new Error('Jenis layanan tidak valid.');
  const date = value.departure_date === null ? null : text(value.departure_date);
  if (date !== null && !validDate(date)) throw new Error('Tanggal perjalanan tidak valid.');
  return { id: uuid(value.id), jamaah: integer(value.jamaah, 1), jamaah_name: text(value.jamaah_name), service_type: value.service_type,
    package: actor(value.package), package_name: text(value.package_name), package_group: text(value.package_group), departure_date: date };
}
export function readInvitation(value: unknown): Invitation {
  const row = feedbackRecord(value);
  return { ...context(row), context_key: text(row.context_key), completed_at: timestamp(row.completed_at), send_after: timestamp(row.send_after), expires_at: timestamp(row.expires_at),
    consumed_at: nullableTime(row.consumed_at), delivery_status: delivery(row.delivery_status), created_at: timestamp(row.created_at), response_id: row.response_id === null ? null : uuid(row.response_id) };
}
export function readInvitationDetail(value: unknown): InvitationDetail {
  const row = feedbackRecord(value);
  if (!Array.isArray(row.delivery_attempts)) throw new Error('Riwayat pengiriman tidak tersedia.');
  const attempts = row.delivery_attempts.map(value => {
    const item = feedbackRecord(value);
    return { attempt_number: integer(item.attempt_number, 1), status: delivery(item.status), provider_reference: text(item.provider_reference), failure_code: text(item.failure_code), started_at: timestamp(item.started_at), finished_at: nullableTime(item.finished_at) };
  });
  if (new Set(attempts.map(item => item.attempt_number)).size !== attempts.length) throw new Error('Riwayat pengiriman tidak valid.');
  return { ...readInvitation(row), delivery_attempts: attempts };
}
export function readResponse(value: unknown): FeedbackResponse {
  const row = feedbackRecord(value), overall = integer(row.overall_rating, 1), staff = integer(row.staff_rating, 1);
  if (overall > 5 || staff > 5 || typeof row.allow_follow_up !== 'boolean') throw new Error('Jawaban feedback tidak valid.');
  const reviewedAt = nullableTime(row.reviewed_at), reviewedBy = actor(row.reviewed_by), reviewedName = text(row.reviewed_by_name);
  if (!reviewedAt && (reviewedBy !== null || reviewedName !== '')) throw new Error('Status peninjauan tidak valid.');
  return { ...context(row), invitation: uuid(row.invitation), overall_rating: overall, staff_rating: staff, message: text(row.message), suggestion: text(row.suggestion),
    allow_follow_up: row.allow_follow_up, submitted_at: timestamp(row.submitted_at), reviewed_at: reviewedAt, reviewed_by: reviewedBy, reviewed_by_name: reviewedName };
}
export function readNote(value: unknown): FeedbackNote {
  const row = feedbackRecord(value);
  return { id: uuid(row.id), body: text(row.body), author: actor(row.author), author_name: text(row.author_name), created_at: timestamp(row.created_at) };
}
export function readResponseDetail(value: unknown): ResponseDetail {
  const row = feedbackRecord(value);
  if (!Array.isArray(row.notes)) throw new Error('Catatan internal tidak tersedia.');
  const notes = row.notes.map(readNote);
  if (new Set(notes.map(item => item.id)).size !== notes.length) throw new Error('Catatan internal tidak valid.');
  return { ...readResponse(row), form: readFeedbackDefinition(row.form), notes };
}
export function readFeedbackPage<T extends { id: string | number }>(value: unknown, read: (value: unknown) => T): FeedbackPage<T> {
  const row = feedbackRecord(value), pagination = feedbackRecord(row.pagination);
  if (row.status !== true || !Array.isArray(row.data)) throw new Error('Daftar feedback tidak valid.');
  const items = row.data.map(read), count = integer(pagination.count), pages = integer(pagination.num_pages, 1);
  if (items.length > count || (!items.length && count > 0) || new Set(items.map(item => item.id)).size !== items.length) throw new Error('Daftar feedback tidak lengkap.');
  return { items, count, pages, next: pagination.next === null ? null : text(pagination.next), previous: pagination.previous === null ? null : text(pagination.previous) };
}
export function readFeedbackSummary(value: unknown): FeedbackSummary {
  const row = feedbackRecord(value), invitations = integer(row.invitations_count), responses = integer(row.responses_count), unreviewed = integer(row.unreviewed_count);
  if (responses > invitations || unreviewed > responses) throw new Error('Ringkasan feedback tidak valid.');
  return { invitations_count: invitations, responses_count: responses, unreviewed_count: unreviewed };
}
export function readPackageChoice(value: unknown): PackageChoice {
  const row = feedbackRecord(value);
  return { id: integer(row.id, 1), name: text(row.name), group: text(row.group) };
}
export function feedbackQuery(filters: FeedbackFilters, tab: FeedbackTab, page: number): Record<string, string | number> {
  const query: Record<string, string | number> = { page: integer(page, 1), page_size: 25 };
  const search = trimFeedbackText(filters.search ?? '');
  if (Array.from(search).length > 200) throw new Error('Pencarian maksimal 200 karakter.');
  if (search) query.search = search;
  if (filters.service_type) { if (!['full_package', 'visa_only'].includes(filters.service_type)) throw new Error('Filter layanan tidak valid.'); query.service_type = filters.service_type; }
  if (filters.package_id) { if (!/^\d+$/.test(filters.package_id)) throw new Error('Filter paket tidak valid.'); query.package_id = integer(Number(filters.package_id), 1); }
  for (const key of ['date_from', 'date_to'] as const) if (filters[key]) { if (!validDate(filters[key])) throw new Error('Tanggal filter tidak valid.'); query[key] = filters[key]; }
  if (filters.date_from && filters.date_to && filters.date_from > filters.date_to) throw new Error('Tanggal mulai tidak boleh setelah tanggal akhir.');
  if (filters.reviewed) { if (!['true', 'false'].includes(filters.reviewed)) throw new Error('Filter peninjauan tidak valid.'); query.reviewed = filters.reviewed; }
  if (tab === 'invitations' && filters.delivery_status) query.delivery_status = delivery(filters.delivery_status);
  return query;
}
export function retryCandidate(item: InvitationDetail, now: number): boolean {
  return item.delivery_status === 'failed' && item.response_id === null && item.consumed_at === null && Date.parse(item.expires_at) > now && item.delivery_attempts.length < 3;
}
export function feedbackNoteInput(value: string): { body: string } {
  if (typeof value !== 'string') throw new Error('Catatan harus berupa teks.');
  const body = trimFeedbackText(value);
  if (!body || Array.from(body).length > 1000) throw new Error('Catatan wajib diisi, maksimal 1000 karakter.');
  return { body };
}
