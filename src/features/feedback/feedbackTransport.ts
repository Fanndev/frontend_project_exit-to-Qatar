import { feedbackRecord, readFeedbackList, readPublicTestimonials, type FeedbackInput } from './feedbackData';

export function feedbackPreviewEnabled() {
  return import.meta.env.DEV && import.meta.env.VITE_FEEDBACK_PREVIEW === 'true' && typeof window !== 'undefined' &&
    (window as Window & { __FEEDBACK_PREVIEW__?: boolean }).__FEEDBACK_PREVIEW__ === true;
}
export function feedbackFormUrl() {
  if (!feedbackPreviewEnabled()) return '/pesan-dan-kesan';
  const configured = (window as Window & { __FEEDBACK_FORM_URL__?: string }).__FEEDBACK_FORM_URL__;
  return typeof configured === 'string' && /^http:\/\/127\.0\.0\.1:\d+\/pesan-dan-kesan$/.test(configured) ? configured : '/pesan-dan-kesan';
}

async function request(path: string, body?: unknown, signal?: AbortSignal, method = 'POST') {
  if (!feedbackPreviewEnabled()) throw new Error('Layanan pesan dan kesan belum terhubung ke backend.');
  const response = await fetch('/__feedback_demo/' + path, {
    method: body === undefined ? 'GET' : method, signal,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const result = feedbackRecord(await response.json());
  if (!response.ok) throw new Error(typeof result.detail === 'string' ? result.detail : 'Permintaan gagal. Silakan coba lagi.');
  return result;
}

function requiredText(value: unknown) {
  if (typeof value !== 'string' || !value) throw new Error('Response verifikasi tidak lengkap.');
  return value;
}

export const feedbackTransport = {
  async list(signal?: AbortSignal) { return readFeedbackList(await request('internal', undefined, signal)); },
  async detail(id: string, signal?: AbortSignal) { return readFeedbackList({ feedback: [(await request('internal/' + encodeURIComponent(id), undefined, signal)).item] })[0]; },
  async requestCode(invoice: string, signal?: AbortSignal) {
    const result = await request('request-code', { invoice }, signal);
    return { challengeId: requiredText(result.challengeId), retryAt: requiredText(result.retryAt) };
  },
  async verifyCode(challengeId: string, code: string, signal?: AbortSignal) {
    const result = await request('verify-code', { challengeId, code }, signal);
    return { sessionToken: requiredText(result.sessionToken), jamaahName: requiredText(result.jamaahName), packageName: requiredText(result.packageName) };
  },
  async submit(sessionToken: string, input: FeedbackInput) {
    const result = await request('submit', { sessionToken, ...input });
    if (result.accepted !== true) throw new Error('Masukan belum dikonfirmasi tersimpan.');
  },
  async update(id: string, patch: { reviewed?: boolean; published?: boolean }) {
    return readFeedbackList({ feedback: [(await request('internal/' + encodeURIComponent(id), patch, undefined, 'PATCH')).item] })[0];
  },
  async publicList(signal?: AbortSignal) { return readPublicTestimonials(await request('public', undefined, signal)); },
};
