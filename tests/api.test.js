const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const SwaggerParser = require("@apidevtools/swagger-parser");
require("dotenv").config({ quiet: true });
const target = new URL(process.env.DATABASE_URL);
if (target.hostname !== "127.0.0.1" || target.port !== "55461" || target.username !== "lablog") {
  throw new Error("Gunakan cluster demo dari npm run local untuk tes ini.");
}
const app = require("../app");
const db = require("../config/database");
const { User } = require("../models");
const emails = [randomUUID() + "@example.com", randomUUID() + "@example.com"];
const password = randomUUID();
let server, base, a, b;

async function api(method, route, expected, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch(base + "/api/" + route, { method, headers, body: JSON.stringify(body) });
  const json = await res.json();
  assert.equal(res.status, expected, method + " " + route + " " + json.message);
  assert.equal(json.status, expected < 400 ? "success" : "error");
  return json.data;
}
async function account(email) {
  const body = { nama: "Penguji", email, password, confirmPassword: password };
  const user = await api("POST", "auth/register", 201, body);
  assert.equal(user.role, "Mahasiswa");
  assert.equal(user.password, undefined);
  const login = await api("POST", "auth/login", 200, { email, password });
  assert.ok(login.accessToken && login.refreshToken);
  return login;
}
before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port;
  a = await account(emails[0]);
  b = await account(emails[1]);
});
after(async () => {
  server?.close();
  await User.destroy({ where: { email: emails } });
  await db.close();
});

test("Kesehatan, UI, berkas Swagger dan semua operasi OpenAPI", async () => {
  await api("GET", "health", 200);
  for (const url of ["/", "/chat.js", "/chat.css", "/lab-pattern.svg", "/api-docs", "/swagger-init.js",
    "/swagger-assets/swagger-ui.css", "/swagger-assets/swagger-ui-bundle.js"]) {
    assert.equal((await fetch(base + url)).status, 200, url);
  }
  const spec = await SwaggerParser.validate(await (await fetch(base + "/openapi.json")).json());
  const operations = Object.values(spec.paths).flatMap(path =>
    Object.entries(path).filter(([method]) => ["get", "put", "post", "delete", "patch"].includes(method))
  );
  assert.equal(operations.length, 42);
  assert.equal(new Set(operations.map(([, op]) => op.operationId)).size, 42);
});

test("Validasi akun, profil, JWT, dan pembatasan role", async () => {
  const body = { nama: "Ika", email: emails[0].toUpperCase(), password, confirmPassword: password };
  await api("POST", "auth/register", 409, body);
  await api("POST", "auth/register", 400, { ...body, role: "Admin" });
  await api("POST", "auth/register", 400, { ...body, email: "salah" });
  await api("POST", "auth/login", 401, { email: emails[0], password: "sandiKeliru" });
  await api("GET", "auth/profile", 401);
  await api("GET", "auth/profile", 401, undefined, a.refreshToken);
  await api("POST", "chatbot", 401, { message: "Halo" });
  const get = (route, code) => api("GET", route, code, undefined, a.accessToken);
  await api("PUT", "auth/profile", 200, { nama: "Aulia" }, a.accessToken);
  assert.equal((await get("auth/profile", 200)).nama, "Aulia");
  await User.update({ role: "Nonaktif" }, { where: { id_user: a.id_user } });
  try { await get("mata-praktikum", 403); }
  finally { await User.update({ role: "Mahasiswa" }, { where: { id_user: a.id_user } }); }
});

test("CRUDS, relasi induk, isolasi dua akun, chatbot dan CASCADE", async t => {
  const records = [
    ["mata-praktikum", "id_mata_praktikum", { nama_mata_praktikum: "Kimia Titrasi" }],
    ["sesi-praktikum", "id_sesi", { judul_sesi: "Titrasi 1", tanggal: "2099-10-12", pertemuan: 1 }, 0, "mata-praktikum"],
    ["log-praktikum", "id_log", { judul_kegiatan: "Titrasi NaOH" }, 1, "sesi"],
    ["alat-bahan", "id_alat_bahan", { nama: "Buret titrasi", jenis: "Alat", jumlah: 2 }, 1, "sesi"],
    ["dokumentasi", "id_dokumentasi", { judul: "Titrasi", nama_file: "uji.jpg", lokasi_file: "https://example.com/uji.jpg" }, 2, "log"]
  ];
  const ids = [];
  for (const [route, key, input, parent, parentRoute] of records) {
    await t.test(route, async () => {
      const owner = (method, suffix, status, body) => api(method, route + suffix, status, body, a.accessToken);
      const other = (method, suffix, status, body) => api(method, route + suffix, status, body, b.accessToken);
      const fk = parentRoute ? { [records[parent][1]]: ids[parent] } : {};
      const payload = { ...input, ...fk };
      const id = (await owner("POST", "", 201, payload))[key];
      ids.push(id);
      const path = "/" + id;
      assert.equal((await owner("GET", path, 200))[key], id);
      assert.equal((await owner("GET", "", 200)).length, 1);
      assert.equal((await owner("GET", "/search?q=TiTrAsI", 200)).length, 1);
      assert.equal((await owner("GET", "?q=%25", 200)).length, 0);
      await owner("GET", "/search", 400);
      await owner("PUT", path, 400, { id_user: b.id_user });
      const field = Object.keys(input)[0];
      const change = { [field]: input[field] + " selesai" };
      assert.equal((await owner("PUT", path, 200, change))[field], change[field]);
      await other("GET", path, 404);
      await other("PUT", path, 404, change);
      await other("DELETE", path, 404);
      assert.deepEqual(await other("GET", "/search?q=titrasi", 200), []);
      if (parentRoute) {
        await other("POST", "", 404, payload);
        const nested = "/" + parentRoute + "/" + ids[parent];
        assert.equal((await owner("GET", nested, 200)).length, 1);
        await other("GET", nested, 404);
      }
      const copy = await owner("POST", "", 201, payload);
      await owner("DELETE", "/" + copy[key], 200);
      await owner("GET", "/" + copy[key], 404);
    });
  }
  const chat = (message, token = a.accessToken) => api("POST", "chatbot", 200, { message }, token);
  assert.match((await chat("Jadwal berikutnya")).reply, /Titrasi 1/);
  assert.match((await chat("Cari titrasi")).reply, /Buret/);
  assert.doesNotMatch((await chat("Cari titrasi", b.accessToken)).reply, /Buret/);
  assert.match((await chat("Ringkasan")).reply, /Log +— 1/);
  await api("POST", "chatbot", 400, { message: " " }, a.accessToken);
  await api("DELETE", "mata-praktikum/" + ids[0], 200, undefined, a.accessToken);
  for (const [route] of records) assert.deepEqual(await api("GET", route, 200, undefined, a.accessToken), []);
});

test("Mode AI wajib login, input dibatasi, mode data tetap berjalan tanpa kunci AI", async () => {
  const key = process.env.GROQ_API_KEY;
  const body = { message: "Apa itu hipotesis?", mode: "groq" };
  try {
    process.env.GROQ_API_KEY = "";
    await api("POST", "chatbot", 401, body);
    await api("POST", "chatbot", 400, { ...body, mode: "lain" }, a.accessToken);
    await api("POST", "chatbot", 400, { ...body, id_user: b.id_user }, a.accessToken);
    await api("POST", "chatbot", 503, body, a.accessToken);
    await api("POST", "chatbot", 503, { ...body, message: "Apa itu Kotlin?" }, a.accessToken);
    const ask = message => api("POST", "chatbot", 200, { ...body, message }, a.accessToken);
    assert.equal((await ask("Resep nasi goreng")).intent, "di_luar_konteks");
    assert.equal((await ask("Jadwal praktikum saya")).intent, "arahan_data");
    const result = await api("POST", "chatbot", 200, { message: "Ringkasan", mode: "lablog" }, a.accessToken);
    assert.equal(result.intent, "ringkasan");
  } finally {
    if (key === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = key;
  }
});

test("Hanya satu refresh serentak berhasil dan logout mencabut token baru", async () => {
  const body = { refreshToken: a.refreshToken };
  const refresh = () => fetch(base + "/api/auth/refresh", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  const pair = await Promise.all([refresh(), refresh()]);
  assert.deepEqual(pair.map(r => r.status).sort(), [200, 401]);
  const { data } = await pair.find(r => r.ok).json();
  await api("GET", "auth/profile", 200, undefined, data.accessToken);
  const fresh = { refreshToken: data.refreshToken };
  await api("POST", "auth/logout", 200, fresh);
  await api("POST", "auth/refresh", 401, fresh);
});
