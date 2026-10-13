import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const bundle = await build({ entryPoints: ['src/features/feedback/feedbackData.ts'], bundle: true, write: false, platform: 'node', format: 'esm' });
const { validateFeedback, readFeedbackList, readPublicTestimonials } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('feedback validates rating and trimmed comment boundaries without requiring publication consent', () => {
  for (const rating of [0, 6, 1.5, NaN]) assert.ok(validateFeedback({ rating, comment: 'Perjalanan nyaman.', consent: false }).rating);
  for (const n of [9, 2001]) assert.ok(validateFeedback({ rating: 5, comment: 'x'.repeat(n), consent: false }).comment);
  for (const n of [10, 2000]) assert.deepEqual(validateFeedback({ rating: 5, comment: ' '+ 'x'.repeat(n) +' ', consent: false }), {});
});
test('feedback response rejects malformed data and projects only allowed public keys', () => {
  assert.throws(() => readFeedbackList({}));
  assert.throws(() => readFeedbackList({ feedback: [{ id: 'broken' }] }));
  const publicItem = { id: 'one', publicName: 'Dini M.', serviceLabel: 'Exit Qatar', rating: 5, comment: '<script>alert(1)</script>', invoice: 'PRIVATE', jamaahId: 9 };
  assert.deepEqual(readPublicTestimonials({ testimonials: [publicItem] }), [{ id: 'one', publicName: 'Dini M.', serviceLabel: 'Exit Qatar', rating: 5, comment: '<script>alert(1)</script>' }]);
  assert.throws(() => readPublicTestimonials({ testimonials: [{ ...publicItem, rating: 0 }] }));
});
