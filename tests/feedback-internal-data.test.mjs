import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire, Module } from 'node:module';
import path from 'node:path';
import { invitation, invitationDetail, response, responseDetail, note, summary, page, attempt } from './fixtures/feedback-internal.mjs';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const bundle = await build({ entryPoints: ['src/features/feedback/feedbackInternalData.ts'], bundle: true, write: false, platform: 'node', format: 'esm' });
const data = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

test('internal records retain server snapshots and omit tokens, links, identity documents and finance', () => {
  const extras = { token: 'secret', token_seed: 'secret', phone: 'private', passport_number: 'private', invoice: { amount: 99 } };
  assert.deepEqual(data.readInvitation({ ...invitation, ...extras }), invitation);
  assert.deepEqual(data.readResponse({ ...response, ...extras }), response);
  assert.deepEqual(data.readInvitationDetail({ ...invitationDetail, ...extras }), invitationDetail);
  assert.deepEqual(data.readResponseDetail({ ...responseDetail, ...extras }), responseDetail);
});
test('nullable historical actor/package IDs retain their server names and original text', () => {
  assert.equal(data.readResponse({ ...response, package: null, reviewed_at: '2026-10-14T01:00:00Z', reviewed_by: null, reviewed_by_name: 'Petugas lama' }).reviewed_by_name, 'Petugas lama');
  assert.deepEqual(data.readNote({ ...note, author: null }), { ...note, author: null });
  assert.equal(data.readResponse(response).message, response.message);
});
test('malformed records, false-success envelopes, duplicate IDs and invalid counters are errors', () => {
  for (const value of [{ ...invitation, delivery_status: 'delivered' }, { ...invitation, jamaah: 0 }, { ...invitation, expires_at: 'broken' }]) assert.throws(() => data.readInvitation(value));
  for (const value of [{ ...response, overall_rating: '5' }, { ...response, allow_follow_up: null }, { ...response, reviewed_at: 'bad' }]) assert.throws(() => data.readResponse(value));
  for (const value of [{}, { ...page([invitation]), status: false }, page([invitation, invitation]), page([], 9), { ...page([invitation]), pagination: { count: '1', num_pages: 1 } }]) assert.throws(() => data.readFeedbackPage(value, data.readInvitation));
  for (const value of [{}, { ...summary, invitations_count: -1 }, { ...summary, unreviewed_count: 8 }]) assert.throws(() => data.readFeedbackSummary(value));
});
test('summary and pagination use server totals rather than current page length', () => {
  const result = data.readFeedbackPage(page([invitation], 26, 2), data.readInvitation);
  assert.equal(result.count, 26); assert.equal(result.pages, 2); assert.equal(result.items.length, 1);
  assert.deepEqual(data.readFeedbackSummary(summary), summary);
  assert.equal(data.readFeedbackPage(page([]), data.readInvitation).count, 0);
});
test('typed filters trim search, preserve explicit false, and omit invitation-only state on response queries', () => {
  const filters = { search: '  Jamaah  ', service_type: 'visa_only', package_id: '101', date_from: '2026-10-01', date_to: '2026-10-14', reviewed: 'false', delivery_status: 'failed' };
  assert.deepEqual(data.feedbackQuery(filters, 'invitations', 2), { page: 2, page_size: 25, search: 'Jamaah', service_type: 'visa_only', package_id: 101, date_from: '2026-10-01', date_to: '2026-10-14', reviewed: 'false', delivery_status: 'failed' });
  const responses = data.feedbackQuery(filters, 'responses', 1); assert.equal(responses.delivery_status, undefined); assert.equal(responses.reviewed, 'false');
  for (const change of [{ search: '😀'.repeat(201) }, { service_type: 'unknown' }, { package_id: '0' }, { reviewed: 'maybe' }, { date_from: '2026-02-30' }, { date_from: '2026-10-20', date_to: '2026-10-01' }, { delivery_status: 'delivered' }]) assert.throws(() => data.feedbackQuery({ ...filters, ...change }, 'invitations', 1));
});
test('retry candidates exclude nonfailed, answered, consumed, expired and exhausted records', () => {
  const now = Date.parse('2026-10-14T00:00:00Z');
  assert.equal(data.retryCandidate(invitationDetail, now), true);
  for (const change of [{ delivery_status: 'accepted' }, { delivery_status: 'pending' }, { delivery_status: 'unknown' }, { response_id: response.id }, { consumed_at: '2026-10-13T00:00:00Z' }, { expires_at: '2026-10-14T00:00:00Z' }, { delivery_attempts: [attempt, attempt, attempt] }]) assert.equal(data.retryCandidate({ ...invitationDetail, ...change }, now), false);
});
test('note payload is textual, nonblank, counts Unicode and excludes client actors', () => {
  assert.deepEqual(data.feedbackNoteInput(' \u0085 <b>Catatan</b> '), { body: '<b>Catatan</b>' });
  assert.equal(data.feedbackNoteInput('😀'.repeat(1000)).body.length, 2000);
  for (const value of ['', '\u0085\u001f', '😀'.repeat(1001), null]) assert.throws(() => data.feedbackNoteInput(value));
});

test('existing table keeps default selection but can hide it for feedback', async () => {
  const result = await build({ stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import { MemoryRouter } from 'react-router-dom'; import MyTable from './src/components/MyTable'; export const render = props => renderToStaticMarkup(<MemoryRouter><MyTable columns={[{ key: 'name', label: 'Nama' }]} data={[{id: 1, name: 'Fixture'}]} showAddButton={false} {...props} /></MemoryRouter>);` }, jsx: 'automatic', bundle: true, write: false, platform: 'node', format: 'cjs' });
  const module = new Module(path.resolve('tests/feedback-table-fixture.cjs')); module.filename = path.resolve('tests/feedback-table-fixture.cjs'); module.paths = Module._nodeModulePaths(process.cwd()); module._compile(result.outputFiles[0].text, module.filename);
  assert.match(module.exports.render({}), /role="checkbox"/);
  assert.doesNotMatch(module.exports.render({ showSelection: false }), /role="checkbox"/);
});
