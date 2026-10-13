import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { demoJsonStore } from '../scripts/dashboard-demo-tasks.mjs';
import { createFeedbackDemo, feedbackFixtures } from '../scripts/feedback-demo.mjs';

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'exit-feedback-'));
  const store = demoJsonStore(path.join(directory, 'feedback.json'), 'synthetic-jamaah-feedback', 'feedback', feedbackFixtures());
  let time = Date.parse('2026-10-12T10:00:00Z');
  const servers = [], clients = {};
  for (const role of ['admin', 'staff', 'guest']) {
    const server = createServer();
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    server.on('request', createFeedbackDemo({ role, port, store, now: () => time }));
    servers.push(server);
    clients[role] = async (route, body, method = 'POST') => {
      const response = await fetch(`http://127.0.0.1:${port}/__feedback_demo/${route}`, { method: body === undefined ? 'GET' : method, headers: { Origin: `http://127.0.0.1:${port}`, 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      return { status: response.status, body: await response.json() };
    };
  }
  t.after(() => Promise.all(servers.map(server => new Promise(resolve => server.close(resolve)))));
  return { ...clients, store, advance(ms) { time += ms; } };
}
test('demo rejects guest internal access, Staff publication, null JSON and forged roles', async t => {
  const f = await fixture(t);
  assert.equal((await f.guest('internal')).status, 403);
  assert.equal((await f.staff('internal/feedback-1', { published: false, role: 'admin' }, 'PATCH')).status, 403);
  assert.equal((await f.guest('request-code', null)).status, 400);
  assert.equal((await f.guest('submit', { sessionToken: 'fake', rating: 5, comment: 'Perjalanan nyaman.', consent: true })).status, 401);
  assert.equal((await f.admin('internal/missing')).status, 404);
});
test('demo verification enforces wrong-code attempts, expiry, cooldown and travel eligibility', async t => {
  const f = await fixture(t);
  const code = await f.guest('request-code', { invoice: 'DEMO-SELESAI-001' });
  assert.equal(code.status, 200);
  assert.deepEqual(Object.keys(code.body).sort(), ['challengeId', 'retryAt']);
  assert.equal((await f.guest('request-code', { invoice: 'DEMO-SELESAI-001' })).status, 429);
  for (let i = 0; i < 5; i++) assert.equal((await f.guest('verify-code', { challengeId: code.body.challengeId, code: '000000' })).status, 400);
  assert.equal((await f.guest('verify-code', { challengeId: code.body.challengeId, code: '123456' })).status, 429);
  f.advance(31000);
  const expired = await f.guest('request-code', { invoice: 'DEMO-SELESAI-001' });
  f.advance(301000);
  assert.equal((await f.guest('verify-code', { challengeId: expired.body.challengeId, code: '123456' })).status, 410);
  for (const [invoice, status] of [['DEMO-BELUM-002', 403], ['DEMO-SUDAH-003', 409]]) {
    const challenge = await f.guest('request-code', { invoice });
    assert.equal((await f.guest('verify-code', { challengeId: challenge.body.challengeId, code: '123456' })).status, status);
  }
});
test('demo saves one review atomically and derives identity instead of accepting forged publication', async t => {
  const f = await fixture(t);
  const challenge = await f.guest('request-code', { invoice: 'DEMO-SELESAI-001' });
  const verified = await f.guest('verify-code', { challengeId: challenge.body.challengeId, code: '123456' });
  const payload = { sessionToken: verified.body.sessionToken, rating: 5, comment: 'Perjalanan sangat nyaman.', consent: false, jamaahId: 1, published: true, role: 'admin' };
  assert.equal((await f.guest('submit', { ...payload, rating: 6 })).status, 400);
  const results = await Promise.all([f.guest('submit', payload), f.guest('submit', payload)]);
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
  const records = (await f.admin('internal')).body.feedback.filter(item => item.jamaahId === 900101);
  assert.equal(records.length, 1);
  assert.equal(records[0].published, false);
  assert.equal((await f.admin('internal/' + records[0].id, { published: true }, 'PATCH')).status, 400);
});
test('public response exposes only curated consented testimonials and unpublish preserves internal comments', async t => {
  const f = await fixture(t);
  assert.equal((await f.guest('public')).body.testimonials.length, 1);
  const item = (await f.guest('public')).body.testimonials[0];
  assert.deepEqual(Object.keys(item).sort(), ['comment', 'id', 'publicName', 'rating', 'serviceLabel']);
  assert.equal((await f.admin('internal/feedback-1', { published: false }, 'PATCH')).status, 200);
  assert.equal((await f.guest('public')).body.testimonials.length, 0);
  assert.equal((await f.admin('internal')).body.feedback.length, 3);
  await f.store.update(items => { items[0].published = true; items[0].consent = false; });
  assert.equal((await f.guest('public')).body.testimonials.length, 0);
});
