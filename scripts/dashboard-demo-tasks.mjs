import { open, readFile, writeFile, rename, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

export function demoTaskStore(seedPath, initialTasks) {
  const initial = initialTasks.map(task => ({ ...task, assignedTo: 900002, deadline: null, readAt: null, completedAt: null }));
  return demoJsonStore(seedPath + ".tasks.json", "synthetic-dashboard-tasks", "tasks", initial);
}

export function demoJsonStore(file, source, key, initial) {
  const read = async () => {
    try {
      const data = JSON.parse(await readFile(file, "utf8"));
      if (data.source !== source || !Array.isArray(data[key])) throw new Error("File demo tidak valid.");
      return data[key];
    } catch (error) { if (error.code === "ENOENT") return structuredClone(initial); throw error; }
  };
  const update = async operation => {
    // Shared demo JSON across separate Admin/Staff processes; serialize only this file.
    let lock;
    for (let attempt = 0; attempt < 40; attempt++) {
      try { lock = await open(file + ".lock", "wx"); break; }
      catch (error) { if (error.code !== "EEXIST") throw error; await delay(50); }
    }
    if (!lock) throw new Error("Tugas demo sedang diperbarui. Coba lagi.");
    const temporary = file + "." + randomUUID() + ".tmp";
    try {
      const tasks = await read();
      operation(tasks);
      await writeFile(temporary, JSON.stringify({ source, [key]: tasks }, null, 2));
      await rename(temporary, file);
      return tasks;
    } finally {
      await lock.close();
      await unlink(file + ".lock");
      await unlink(temporary).catch(error => { if (error.code !== "ENOENT") throw error; });
    }
  };
  return { read, update };
}

export async function handleDemoTasks(request, response, { role, port, store, date }) {
  const url = new URL(request.url, "http://127.0.0.1");
  const send = (data, status = 200) => { response.setHeader("Content-Type", "application/json"); response.statusCode = status; response.end(JSON.stringify(data)); };
  try {
    if (request.method === "GET" && url.pathname === "/__dashboard_demo/tasks") {
      const tasks = await store.read();
      return send({ tasks: role === "admin" ? tasks : tasks.filter(task => task.assignedTo === 900002) });
    }
    if (request.headers.origin && ![`http://127.0.0.1:${port}`, `http://localhost:${port}`].includes(request.headers.origin)) return send({ detail: "Origin preview ditolak." }, 403);
    if (request.method === "POST" && url.pathname === "/__dashboard_demo/tasks") {
      if (role !== "admin") return send({ detail: "Hanya Super Admin demo dapat memberi tugas." }, 403);
      let raw = "";
      for await (const chunk of request) { raw += chunk; if (raw.length > 8192) return send({ detail: "Payload terlalu besar." }, 413); }
      const body = JSON.parse(raw);
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const message = typeof body.message === "string" ? body.message.trim() : "";
      const deadline = body.deadline || null;
      if (!title || title.length > 120 || !message || message.length > 1000 || body.assignedTo !== 900002) return send({ detail: "Judul, instruksi, dan penerima Staff Demo wajib valid." }, 400);
      if (deadline && (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || !Number.isFinite(Date.parse(deadline)) || new Date(deadline).toISOString().slice(0, 10) !== deadline || deadline < date)) return send({ detail: "Tenggat harus tanggal valid dan tidak sebelum tanggal demo." }, 400);
      const task = { id: randomUUID(), title, message, assignedTo: 900002, assignedBy: "Super Admin Demo", createdAt: new Date().toISOString(), deadline, readAt: null, completedAt: null };
      await store.update(tasks => tasks.unshift(task));
      return send({ task }, 201);
    }
    const action = url.pathname.match(/^\/__dashboard_demo\/tasks\/([\w-]+)\/(read|complete)$/);
    if (request.method === "PATCH" && action) {
      if (role !== "staff") return send({ detail: "Aksi penerima khusus Staff Demo." }, 403);
      const tasks = await store.update(tasks => {
        const task = tasks.find(item => item.id === action[1] && item.assignedTo === 900002);
        if (!task) throw Object.assign(new Error("Tugas tidak ditemukan."), { status: 404 });
        if (action[2] === "complete" && !task.readAt) throw Object.assign(new Error("Buka tugas sebelum menandai selesai."), { status: 409 });
        if (action[2] === "read") task.readAt ||= new Date().toISOString();
        else task.completedAt ||= new Date().toISOString();
      });
      return send({ task: tasks.find(item => item.id === action[1]) });
    }
    return send({ detail: "Operasi tugas demo tidak tersedia." }, 405);
  } catch (error) { return send({ detail: error instanceof SyntaxError ? "Payload JSON tidak valid." : error.message }, error.status || (error instanceof SyntaxError ? 400 : 503)); }
}
