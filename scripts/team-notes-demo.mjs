import { randomUUID } from "node:crypto";

export async function handleDemoNotes(request, response, { role, port, store }) {
  const send = (data, status = 200) => { response.setHeader("Content-Type", "application/json"); response.statusCode = status; response.end(JSON.stringify(data)); };
  try {
    if (request.method === "GET") { const notes = await store.read(); return send({ notes: role === "admin" ? notes : notes.filter(note => note.authorId === 900002) }); }
    if (request.headers.origin && ![`http://127.0.0.1:${port}`, `http://localhost:${port}`].includes(request.headers.origin)) return send({ detail: "Origin preview ditolak." }, 403);
    if (request.method !== "POST") return send({ detail: "Operasi catatan tidak tersedia." }, 405);
    if (role !== "staff") return send({ detail: "Catatan lapangan dibuat oleh Staff demo." }, 403);
    let raw = ""; for await (const chunk of request) { raw += chunk; if (raw.length > 32768) return send({ detail: "Catatan terlalu panjang." }, 413); }
    const input = JSON.parse(raw);
    const title = typeof input.title === "string" ? input.title.trim() : "";
    const body = typeof input.body === "string" ? input.body.trim() : "";
    if (!title || title.length > 120 || !body || body.length > 8000) return send({ detail: "Judul dan isi catatan wajib diisi." }, 400);
    if (typeof input.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !Number.isFinite(Date.parse(input.date)) || new Date(input.date).toISOString().slice(0, 10) !== input.date) return send({ detail: "Tanggal catatan tidak valid." }, 400);
    if (!Array.isArray(input.transactions) || input.transactions.length > 20 || input.transactions.some(item => !item || !["in", "out"].includes(item.direction) || !["IDR", "SAR"].includes(item.currency) || !Number.isSafeInteger(item.amountMinor) || item.amountMinor <= 0 || item.amountMinor > 1000000000000 || typeof item.category !== "string" || !item.category.trim() || item.category.length > 60)) return send({ detail: "Transaksi tidak valid. Gunakan nominal positif dan mata uang IDR/SAR." }, 400);
    const note = { id: randomUUID(), authorId: 900002, authorName: "Staff Demo", title, body, date: input.date, packageName: typeof input.packageName === "string" ? input.packageName.trim().slice(0, 120) : "", transactions: input.transactions.map(item => ({ direction: item.direction, category: item.category.trim(), currency: item.currency, amountMinor: item.amountMinor })), createdAt: new Date().toISOString() };
    await store.update(notes => notes.unshift(note));
    return send({ note }, 201);
  } catch (error) { return send({ detail: error instanceof SyntaxError ? "JSON catatan tidak valid." : error.message }, error instanceof SyntaxError ? 400 : 503); }
}
