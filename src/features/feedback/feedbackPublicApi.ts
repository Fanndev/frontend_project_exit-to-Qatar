import axios from 'axios';
import { publicApi } from '../../services/axios';
import { feedbackAnswerFields, readPublicFeedbackForm, type FeedbackAnswers, type FeedbackErrors } from './feedbackPublicData';

export class FeedbackPublicError extends Error {
  code: string;
  fieldErrors: FeedbackErrors;
  retryAfter: number;
  constructor(code: string, message: string, fieldErrors: FeedbackErrors = {}, retryAfter = 0) {
    super(message);
    this.code = code; this.fieldErrors = fieldErrors; this.retryAfter = retryAfter;
  }
}

function safeError(error: unknown): FeedbackPublicError {
  if (error instanceof FeedbackPublicError) return error;
  if (!axios.isAxiosError(error)) return new FeedbackPublicError('invalid_response', 'Formulir belum dapat diproses. Silakan coba lagi.');
  if (!error.response) return new FeedbackPublicError('network_error', 'Koneksi jaringan bermasalah. Jawaban Anda belum dikonfirmasi tersimpan. Silakan coba lagi.');
  const body = error.response.data;
  const codes = ['invalid_token', 'expired_token', 'used_token', 'validation_error', 'rate_limited', 'save_failed', 'internal_error', 'request_error'];
  const code = body && codes.includes(body.code) ? body.code as string : 'request_error';
  const message = body && codes.includes(body.code) && typeof body.message === 'string' ? body.message : 'Permintaan belum berhasil. Silakan coba lagi.';
  const fields: FeedbackErrors = {};
  for (const name of [...feedbackAnswerFields, 'non_field_errors'] as const) {
    const messages = body?.errors?.[name];
    if (Array.isArray(messages) && messages.every(value => typeof value === 'string')) fields[name] = messages.join(' ');
  }
  const retryHeader = error.response.headers['retry-after'];
  const retryAfter = typeof retryHeader === 'string' && /^\d+$/.test(retryHeader) && Number.isSafeInteger(Number(retryHeader)) ? Number(retryHeader) : 0;
  // Do not retain the Axios error/config: it contains the bearer token and answers.
  return new FeedbackPublicError(code, message, fields, retryAfter);
}

function config(token: string, signal: AbortSignal) {
  if (!/^[0-9a-f]{64}$/.test(token)) throw new FeedbackPublicError('invalid_token', 'Undangan tidak tersedia.');
  return { signal, timeout: 15000, headers: { 'X-Feedback-Token': token } };
}

export const feedbackPublicApi = {
  async resolve(token: string, signal: AbortSignal) {
    try {
      const result = await publicApi.get('/v1/feedback/form/', config(token, signal));
      return readPublicFeedbackForm(result.data);
    } catch (error) { throw safeError(error); }
  },
  async submit(token: string, input: FeedbackAnswers, signal: AbortSignal) {
    try {
      const result = await publicApi.post('/v1/feedback/responses/', input, config(token, signal));
      if (result.status !== 201 || result.data?.status !== true) throw new FeedbackPublicError('invalid_response', 'Penyimpanan belum dikonfirmasi. Jawaban tetap tersedia untuk dicoba kembali.');
    } catch (error) { throw safeError(error); }
  },
};
