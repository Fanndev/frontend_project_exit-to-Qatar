export type FeedbackInput = { rating: number; comment: string; consent: boolean };
export type Feedback = FeedbackInput & {
  id: string; jamaahId: number; jamaahName: string; publicName: string;
  packageName: string; serviceLabel: string; createdAt: string; reviewed: boolean; published: boolean;
};
export type PublicTestimonial = Pick<Feedback, 'id' | 'publicName' | 'serviceLabel' | 'rating' | 'comment'>;

export function validateFeedback(input: FeedbackInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) errors.rating = 'Pilih rating 1 sampai 5.';
  if (typeof input.comment !== 'string' || input.comment.trim().length < 10 || input.comment.trim().length > 2000) errors.comment = 'Tuliskan pesan 10–2000 karakter.';
  if (typeof input.consent !== 'boolean') errors.consent = 'Persetujuan tidak valid.';
  return errors;
}

export function feedbackRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Response pesan dan kesan tidak valid.');
  return value as Record<string, unknown>;
}

function publicItem(value: unknown): PublicTestimonial {
  const item = feedbackRecord(value);
  for (const key of ['id', 'publicName', 'serviceLabel', 'comment']) if (typeof item[key] !== 'string' || !(item[key] as string).trim()) throw new Error('Data testimoni tidak lengkap.');
  if (Object.keys(validateFeedback({ rating: item.rating as number, comment: item.comment as string, consent: false })).length) throw new Error('Data testimoni tidak valid.');
  return { id: item.id as string, publicName: item.publicName as string, serviceLabel: item.serviceLabel as string, rating: item.rating as number, comment: item.comment as string };
}

export function readPublicTestimonials(value: unknown): PublicTestimonial[] {
  const items = feedbackRecord(value).testimonials;
  if (!Array.isArray(items)) throw new Error('Daftar testimoni tidak tersedia.');
  return items.map(publicItem);
}

export function readFeedbackList(value: unknown): Feedback[] {
  const items = feedbackRecord(value).feedback;
  if (!Array.isArray(items)) throw new Error('Daftar masukan tidak tersedia.');
  return items.map(value => {
    const item = feedbackRecord(value), visible = publicItem(item);
    if (!Number.isSafeInteger(item.jamaahId) || (item.jamaahId as number) <= 0 ||
      ['jamaahName', 'packageName', 'createdAt'].some(key => typeof item[key] !== 'string' || !(item[key] as string).trim()) ||
      !Number.isFinite(Date.parse(item.createdAt as string)) || ['consent', 'reviewed', 'published'].some(key => typeof item[key] !== 'boolean') ||
      (item.published && !item.consent)) throw new Error('Data masukan tidak lengkap.');
    return { ...visible, jamaahId: item.jamaahId as number, jamaahName: item.jamaahName as string, packageName: item.packageName as string, createdAt: item.createdAt as string, consent: item.consent as boolean, reviewed: item.reviewed as boolean, published: item.published as boolean };
  });
}
