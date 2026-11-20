import { feedbackRecord } from './feedbackData';

export const feedbackAnswerFields = ['overall_rating', 'staff_rating', 'message', 'suggestion', 'allow_follow_up'] as const;
export type AnswerField = typeof feedbackAnswerFields[number];
export type FeedbackDraft = { overall_rating: number | null; staff_rating: number | null; message: string; suggestion: string; allow_follow_up: boolean | null };
export type FeedbackAnswers = { overall_rating: number; staff_rating: number; message: string; suggestion: string; allow_follow_up: boolean };
export type FeedbackErrors = Partial<Record<AnswerField | 'non_field_errors', string>>;
type RatingField = { name: 'overall_rating' | 'staff_rating'; type: 'integer'; label: string; required: true; min: number; max: number };
type TextField = { name: 'message' | 'suggestion'; type: 'text'; label: string; required: boolean; max_length: number };
type ConsentField = { name: 'allow_follow_up'; type: 'boolean'; label: string; required: true };
export type PublicFeedbackForm = {
  service_type: 'full_package' | 'visa_only';
  context: { package_name: string; package_group: string; departure_date: string | null };
  expires_at: string;
  form: { version: 1; fields: (RatingField | TextField | ConsentField)[] };
};

export function readFeedbackToken(hash: string): string | null {
  return /^#token=([0-9a-f]{64})$/.exec(hash)?.[1] ?? null;
}

export function readPublicFeedbackForm(value: unknown): PublicFeedbackForm {
  const item = feedbackRecord(value), context = feedbackRecord(item.context), form = readFeedbackDefinition(item.form);
  const date = context.departure_date;
  if (!['full_package', 'visa_only'].includes(item.service_type as string) ||
      typeof item.expires_at !== 'string' || !Number.isFinite(Date.parse(item.expires_at)) ||
      typeof context.package_name !== 'string' || typeof context.package_group !== 'string' ||
      (date !== null && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date))) throw new Error('Formulir tidak sesuai kontrak.');
  return {
    service_type: item.service_type as PublicFeedbackForm['service_type'], expires_at: item.expires_at,
    context: { package_name: context.package_name, package_group: context.package_group, departure_date: date as string | null }, form,
  };
}

export function readFeedbackDefinition(value: unknown): PublicFeedbackForm['form'] {
  const form = feedbackRecord(value);
  if (form.version !== 1 || !Array.isArray(form.fields) || form.fields.length !== 5) throw new Error('Formulir tidak sesuai kontrak.');
  const names = new Set<string>();
  const fields = form.fields.map(value => {
    const field = feedbackRecord(value), name = field.name;
    if (!feedbackAnswerFields.includes(name as AnswerField) || names.has(name as string) ||
        typeof field.label !== 'string' || !field.label.trim() || typeof field.required !== 'boolean') throw new Error('Pertanyaan formulir tidak tersedia.');
    names.add(name as string);
    const base = { label: field.label, required: field.required };
    if (name === 'overall_rating' || name === 'staff_rating') {
      if (field.type !== 'integer' || field.required !== true || field.min !== 1 || field.max !== 5) throw new Error('Rating formulir tidak valid.');
      return { ...base, name, type: 'integer', required: true, min: 1, max: 5 } as RatingField;
    }
    if (name === 'message' || name === 'suggestion') {
      if (field.type !== 'text' || field.required !== (name === 'message') || !Number.isSafeInteger(field.max_length) ||
          (field.max_length as number) < 1 || (field.max_length as number) > 2000) throw new Error('Batas teks formulir tidak valid.');
      return { ...base, name, type: 'text', max_length: field.max_length as number } as TextField;
    }
    if (field.type !== 'boolean' || field.required !== true) throw new Error('Pilihan izin tidak valid.');
    return { ...base, name: 'allow_follow_up', type: 'boolean', required: true } as ConsentField;
  });
  return { version: 1, fields };
}

export function trimFeedbackText(value: string): string {
  // Match Python str.strip(), including NEL/control whitespace and excluding the BOM.
  // eslint-disable-next-line no-control-regex -- These control characters are whitespace in backend Python validation.
  return value.replace(/^[\u0009-\u000d\u001c-\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+|[\u0009-\u000d\u001c-\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+$/gu, '');
}

export function prepareFeedbackAnswers(input: FeedbackDraft, form: PublicFeedbackForm): { errors: FeedbackErrors; data: FeedbackAnswers | null } {
  const errors: FeedbackErrors = {};
  for (const field of form.form.fields) {
    const value = input[field.name];
    if (field.type === 'integer' && (typeof value !== 'number' || !Number.isInteger(value) || value < field.min || value > field.max)) errors[field.name] = 'Pilih rating 1 sampai 5.';
    if (field.type === 'boolean' && typeof value !== 'boolean') errors[field.name] = 'Pilih apakah Anda bersedia dihubungi.';
    if (field.type === 'text') {
      if (typeof value !== 'string') errors[field.name] = 'Isian harus berupa teks.';
      else {
        const text = trimFeedbackText(value);
        if (field.required && !text) errors[field.name] = 'Tuliskan pesan dan kesan Anda.';
        else if (Array.from(text).length > field.max_length) errors[field.name] = `Maksimal ${field.max_length} karakter.`;
      }
    }
  }
  if (Object.keys(errors).length) return { errors, data: null };
  return { errors, data: {
    overall_rating: input.overall_rating!, staff_rating: input.staff_rating!,
    message: trimFeedbackText(input.message), suggestion: trimFeedbackText(input.suggestion), allow_follow_up: input.allow_follow_up!,
  } };
}
