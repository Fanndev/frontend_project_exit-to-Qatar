import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { publicForm, feedbackToken, answers } from './fixtures/feedback-public.mjs';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const bundle = await build({ entryPoints: ['src/features/feedback/feedbackPublicData.ts'], bundle: true, write: false, platform: 'node', format: 'esm' });
const { readFeedbackToken, readPublicFeedbackForm, prepareFeedbackAnswers } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

test('only the complete opaque token fragment authorizes the form', () => {
  assert.equal(readFeedbackToken('#token=' + feedbackToken), feedbackToken);
  for (const hash of ['', '?token=' + feedbackToken, '#token=bad', '#token=' + feedbackToken + '&token=' + feedbackToken, '#token=' + feedbackToken.toUpperCase()]) assert.equal(readFeedbackToken(hash), null);
});

test('public projection keeps server context and questions but omits identity, tokens, and internal data', () => {
  assert.deepEqual(readPublicFeedbackForm({ ...publicForm, jamaah_name: 'PRIVATE', phone: 'PRIVATE', token: feedbackToken, notes: ['PRIVATE'], context: { ...publicForm.context, passport_number: 'PRIVATE' } }), publicForm);
  const visa = { ...publicForm, service_type: 'visa_only', context: { package_name: '', package_group: '', departure_date: null } };
  assert.deepEqual(readPublicFeedbackForm(visa), visa);
});

test('malformed, duplicate, unsupported, or incomplete questions fail closed', () => {
  for (const change of [{ service_type: 'other' }, { expires_at: null }, { context: { ...publicForm.context, departure_date: '2026-02-30' } }, { form: { version: 2, fields: publicForm.form.fields } }, { form: { version: 1, fields: publicForm.form.fields.slice(1) } }, { form: { version: 1, fields: [...publicForm.form.fields.slice(0, 4), publicForm.form.fields[0]] } }, { form: { version: 1, fields: publicForm.form.fields.map(f => f.name === 'message' ? { ...f, max_length: -1 } : f) } }]) assert.throws(() => readPublicFeedbackForm({ ...publicForm, ...change }));
});

test('submission trims like backend Python, counts Unicode code points, and projects only five answer fields', () => {
  assert.deepEqual(prepareFeedbackAnswers({ ...answers, message: '\u0085\u001c Terima kasih \u3000', jamaah_id: 99, token: feedbackToken }, publicForm), { errors: {}, data: answers });
  for (const message of ['x', '\ufeff', '😀'.repeat(2000)]) assert.ok(prepareFeedbackAnswers({ ...answers, message }, publicForm).data);
  for (const message of [' ', '\u0085\u001c\u001f', '😀'.repeat(2001)]) assert.ok(prepareFeedbackAnswers({ ...answers, message }, publicForm).errors.message);
  assert.ok(prepareFeedbackAnswers({ ...answers, suggestion: '😀'.repeat(2001) }, publicForm).errors.suggestion);
  assert.equal(prepareFeedbackAnswers({ ...answers, suggestion: '\u0085\u001c' }, publicForm).data.suggestion, '');
});

test('rating types, bounds, and explicit boolean consent match backend requirements', () => {
  for (const key of ['overall_rating', 'staff_rating']) {
    for (const value of [null, true, '5', 0, 6, 1.5, NaN, Infinity]) assert.ok(prepareFeedbackAnswers({ ...answers, [key]: value }, publicForm).errors[key]);
    for (const value of [1, 5]) assert.ok(prepareFeedbackAnswers({ ...answers, [key]: value }, publicForm).data);
  }
  for (const value of [null, undefined, 'false', 0]) assert.ok(prepareFeedbackAnswers({ ...answers, allow_follow_up: value }, publicForm).errors.allow_follow_up);
  for (const value of [true, false]) assert.equal(prepareFeedbackAnswers({ ...answers, allow_follow_up: value }, publicForm).data.allow_follow_up, value);
});

test('text validation uses limits supplied by the resolved form', () => {
  const form = readPublicFeedbackForm({ ...publicForm, form: { ...publicForm.form, fields: publicForm.form.fields.map(field => field.type === 'text' ? { ...field, max_length: 2 } : field) } });
  assert.ok(prepareFeedbackAnswers({ ...answers, message: '😀😀' }, form).data);
  assert.ok(prepareFeedbackAnswers({ ...answers, message: '😀😀😀' }, form).errors.message);
});
