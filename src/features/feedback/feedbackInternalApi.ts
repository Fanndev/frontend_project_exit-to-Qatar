import axios from 'axios';
import api from '../../services/axios';
import { useAuthStore } from '../../stores/authStore';
import { feedbackQuery, feedbackNoteInput, readFeedbackPage, readInvitation, readResponse, readInvitationDetail, readResponseDetail, readFeedbackSummary, readNote, readPackageChoice, type FeedbackFilters, type FeedbackTab, type PackageChoice } from './feedbackInternalData';

const base = '/v1/feedback/internal/';
export function feedbackInternalError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 403) return 'Akses pengelolaan feedback ditolak.';
    if (!error.response) return 'Koneksi jaringan bermasalah. Silakan coba lagi.';
    const message = error.response.data?.message;
    return typeof message === 'string' ? message : 'Permintaan feedback belum berhasil.';
  }
  return error instanceof Error ? error.message : 'Data feedback belum dapat dimuat.';
}
export function createFeedbackInternalApi(token: string, role: 'admin' | 'staff') {
  const active = (signal: AbortSignal) => !signal.aborted && useAuthStore.getState().accessToken === token && useAuthStore.getState().role === role;
  async function request(method: 'get' | 'post', url: string, signal: AbortSignal, data?: unknown, params?: Record<string, string | number>) {
    if (!active(signal)) throw new Error('Sesi berubah. Buka kembali halaman feedback.');
    const result = await api.request({ method, url, signal, data, params, headers: { Authorization: `Bearer ${token}` } });
    if (!active(signal)) throw new Error('Sesi berubah. Buka kembali halaman feedback.');
    return result;
  }
  return {
    active,
    async invitations(filters: FeedbackFilters, page: number, signal: AbortSignal) {
      return readFeedbackPage((await request('get', base + 'invitations/', signal, undefined, feedbackQuery(filters, 'invitations', page))).data, readInvitation);
    },
    async responses(filters: FeedbackFilters, page: number, signal: AbortSignal) {
      return readFeedbackPage((await request('get', base + 'responses/', signal, undefined, feedbackQuery(filters, 'responses', page))).data, readResponse);
    },
    async summary(filters: FeedbackFilters, tab: FeedbackTab, signal: AbortSignal) {
      const params = feedbackQuery(filters, tab, 1); delete params.page; delete params.page_size;
      return readFeedbackSummary((await request('get', base + 'summary/', signal, undefined, params)).data);
    },
    async invitation(id: string, signal: AbortSignal) {
      const item = readInvitationDetail((await request('get', base + `invitations/${encodeURIComponent(id)}/`, signal)).data);
      if (item.id !== id) throw new Error('Detail undangan tidak sesuai. Muat ulang data.'); return item;
    },
    async response(id: string, signal: AbortSignal) {
      const item = readResponseDetail((await request('get', base + `responses/${encodeURIComponent(id)}/`, signal)).data);
      if (item.id !== id) throw new Error('Detail respons tidak sesuai. Muat ulang data.'); return item;
    },
    async review(id: string, signal: AbortSignal) {
      const item = readResponseDetail((await request('post', base + `responses/${encodeURIComponent(id)}/review/`, signal, {})).data);
      if (item.id !== id || !item.reviewed_at) throw new Error('Peninjauan belum dikonfirmasi server. Muat ulang detail.'); return item;
    },
    async note(id: string, body: string, signal: AbortSignal) {
      const result = await request('post', base + `responses/${encodeURIComponent(id)}/notes/`, signal, feedbackNoteInput(body));
      if (result.status !== 201) throw new Error('Penyimpanan catatan belum dikonfirmasi server. Muat ulang detail.'); return readNote(result.data);
    },
    async retry(id: string, signal: AbortSignal) {
      const result = await request('post', base + `invitations/${encodeURIComponent(id)}/retry/`, signal, {});
      if (result.status !== 202 || result.data?.status !== true) throw new Error('Penjadwalan ulang belum dikonfirmasi server. Muat ulang detail.');
    },
    async packages(signal: AbortSignal): Promise<PackageChoice[]> {
      try {
        const response = await request('get', '/v1/paket/', signal, undefined, { page_size: 100 });
        const raw = response.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
            ? raw.data
            : Array.isArray(raw?.results)
              ? raw.results
              : [];
        return list
          .map((item: any) => ({
            id: Number(item.id),
            name: String(item.name || ''),
            group: String(item.group || ''),
          }))
          .filter((item: PackageChoice) => Boolean(item.id && item.name));
      } catch (err) {
        if (!active(signal)) throw err;
        return [];
      }
    },
  };
}
export type FeedbackInternalApi = ReturnType<typeof createFeedbackInternalApi>;
