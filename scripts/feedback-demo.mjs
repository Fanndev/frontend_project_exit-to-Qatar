import { randomUUID } from 'node:crypto';

const registrations = [
  { invoice: 'DEMO-SELESAI-001', id: 900101, name: 'Siti Rahma', publicName: 'Siti R.', packageName: 'Exit Qatar — Oktober', serviceLabel: 'Exit Qatar', finished: true },
  { invoice: 'DEMO-BELUM-002', id: 900102, name: 'Budi Hasan', publicName: 'Budi H.', packageName: 'Exit Qatar — November', serviceLabel: 'Exit Qatar', finished: false },
  { invoice: 'DEMO-SUDAH-003', id: 900103, name: 'Dini Maharani', publicName: 'Dini M.', packageName: 'Exit Qatar — September', serviceLabel: 'Exit Qatar', finished: true },
  { invoice: 'DEMO-SELESAI-004', id: 900104, name: 'Ahmad Fikri', publicName: 'Ahmad F.', packageName: 'Paket LA — Oktober', serviceLabel: 'Paket LA', finished: true },
];
export function feedbackFixtures() {
  return [
    { id: 'feedback-1', jamaahId: 900103, jamaahName: 'Dini Maharani', publicName: 'Dini M.', packageName: 'Exit Qatar — September', serviceLabel: 'Exit Qatar', createdAt: '2026-10-11T08:00:00Z', rating: 5, comment: 'Perjalanan nyaman dan tim sangat membantu. Terima kasih atas pelayanan yang hangat.', consent: true, reviewed: true, published: true },
    { id: 'feedback-2', jamaahId: 900105, jamaahName: 'Muhammad Rizaldi', publicName: 'Muhammad R.', packageName: 'Paket LA — September', serviceLabel: 'Paket LA', createdAt: '2026-10-10T08:00:00Z', rating: 4, comment: 'Tim lapangan sigap membantu. Mohon jadwal kumpul diinformasikan lebih awal.', consent: false, reviewed: false, published: false },
    { id: 'feedback-3', jamaahId: 900106, jamaahName: 'Nur Aisyah', publicName: 'Nur A.', packageName: 'Exit Qatar — September', serviceLabel: 'Exit Qatar', createdAt: '2026-10-09T08:00:00Z', rating: 2, comment: 'Waktu menunggu bus cukup lama. Semoga koordinasi keberangkatan bisa ditingkatkan.', consent: true, reviewed: false, published: false },
  ];
}
const publicItem = ({ id, publicName, serviceLabel, rating, comment }) => ({ id, publicName, serviceLabel, rating, comment });
const fail = (status, detail) => { throw Object.assign(new Error(detail), { status }); };

export function createFeedbackDemo({ role, port, store, now = Date.now }) {
  const challenges = new Map(), sessions = new Map(), cooldowns = new Map();
  return async (request, response) => {
    const send = (body, status = 200) => { response.setHeader('Content-Type', 'application/json'); response.setHeader('Cache-Control', 'no-store'); response.statusCode = status; response.end(JSON.stringify(body)); };
    try {
      const route = new URL(request.url, 'http://127.0.0.1').pathname.replace('/__feedback_demo/', '');
      const time = now();
      for (const [key, item] of challenges) if (item.expiresAt + 1800000 < time) challenges.delete(key);
      for (const [key, item] of sessions) if (item.expiresAt < time) sessions.delete(key);
      for (const [key, expiry] of cooldowns) if (expiry < time) cooldowns.delete(key);
      if (request.method === 'GET' && route === 'public') return send({ testimonials: (await store.read()).filter(item => item.consent && item.published).map(publicItem) });
      if (route === 'internal' || route.startsWith('internal/')) {
        if (role === 'guest') fail(403, 'Masukan internal hanya untuk tim.');
        const id = route.slice('internal/'.length);
        if (request.method === 'GET') {
          const items = await store.read();
          if (route === 'internal') return send({ feedback: items });
          const item = items.find(item => item.id === id);
          if (!item) fail(404, 'Masukan tidak ditemukan.');
          return send({ item });
        }
        if (role !== 'admin') fail(403, 'Kurasi hanya oleh Super Admin.');
      }
      if (request.headers.origin && ![`http://127.0.0.1:${port}`, `http://localhost:${port}`].includes(request.headers.origin)) fail(403, 'Origin preview ditolak.');
      if (!['POST', 'PATCH'].includes(request.method)) fail(405, 'Operasi tidak tersedia.');
      let raw = '';
      for await (const chunk of request) { raw += chunk; if (Buffer.byteLength(raw) > 16384) fail(413, 'Pesan terlalu panjang.'); }
      const input = JSON.parse(raw);
      if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'JSON masukan tidak valid.');
      if (route.startsWith('internal/') && request.method === 'PATCH') {
        if (!Object.keys(input).length || Object.keys(input).some(key => !['published', 'reviewed'].includes(key) || typeof input[key] !== 'boolean')) fail(400, 'Perubahan kurasi tidak valid.');
        let updated;
        await store.update(items => {
          const item = items.find(item => item.id === route.slice('internal/'.length));
          if (!item) fail(404, 'Masukan tidak ditemukan.');
          if (input.published && !item.consent) fail(400, 'Jamaah tidak menyetujui publikasi.');
          Object.assign(item, input); updated = { ...item };
        });
        return send({ item: updated });
      }
      if (role !== 'guest' || request.method !== 'POST') fail(403, 'Pengisian melalui form jamaah demo.');
      if (route === 'request-code') {
        if (typeof input.invoice !== 'string' || !input.invoice.trim() || input.invoice.length > 80) fail(400, 'Isi nomor invoice yang valid.');
        const invoice = input.invoice.trim().toUpperCase();
        if (cooldowns.has(invoice)) fail(429, 'Tunggu 30 detik sebelum meminta kode lagi.');
        for (const [key, item] of challenges) if (item.invoice === invoice) challenges.delete(key);
        const challengeId = randomUUID();
        challenges.set(challengeId, { invoice, expiresAt: time + 300000, attempts: 0 });
        cooldowns.set(invoice, time + 30000);
        return send({ challengeId, retryAt: new Date(time + 30000).toISOString() });
      }
      if (route === 'verify-code') {
        const challenge = challenges.get(input.challengeId);
        if (!challenge) fail(400, 'Verifikasi tidak valid. Minta kode kembali.');
        if (time >= challenge.expiresAt) fail(410, 'Kode kedaluwarsa. Minta kode kembali.');
        if (challenge.attempts >= 5) fail(429, 'Batas percobaan tercapai. Minta kode kembali.');
        challenge.attempts++;
        const registration = registrations.find(item => item.invoice === challenge.invoice);
        if (input.code !== '123456' || !registration) fail(400, 'Kode atau data verifikasi tidak sesuai.');
        if (!registration.finished) fail(403, 'Perjalanan belum selesai. Form belum dapat diisi.');
        if ((await store.read()).some(item => item.jamaahId === registration.id)) fail(409, 'Pesan dan kesan untuk perjalanan ini sudah diterima.');
        const sessionToken = randomUUID();
        sessions.set(sessionToken, { registration, expiresAt: time + 900000 });
        challenges.delete(input.challengeId);
        return send({ sessionToken, jamaahName: registration.name, packageName: registration.packageName });
      }
      if (route === 'submit') {
        const session = sessions.get(input.sessionToken);
        if (!session || time >= session.expiresAt) fail(401, 'Sesi verifikasi berakhir. Silakan verifikasi kembali.');
        const comment = typeof input.comment === 'string' ? input.comment.trim() : '';
        if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5 || comment.length < 10 || comment.length > 2000 || typeof input.consent !== 'boolean') fail(400, 'Pilih rating 1–5 dan tulis pesan 10–2000 karakter.');
        const r = session.registration;
        await store.update(items => {
          if (items.some(item => item.jamaahId === r.id)) fail(409, 'Pesan dan kesan untuk perjalanan ini sudah diterima.');
          items.unshift({ id: randomUUID(), jamaahId: r.id, jamaahName: r.name, publicName: r.publicName, packageName: r.packageName, serviceLabel: r.serviceLabel, createdAt: new Date(time).toISOString(), rating: input.rating, comment, consent: input.consent, reviewed: false, published: false });
        });
        return send({ accepted: true }, 201);
      }
      fail(404, 'Endpoint preview tidak tersedia.');
    } catch (error) { send({ detail: error instanceof SyntaxError ? 'JSON masukan tidak valid.' : error.status ? error.message : 'Preview belum dapat memproses permintaan. Coba lagi.' }, error instanceof SyntaxError ? 400 : error.status || 503); }
  };
}
