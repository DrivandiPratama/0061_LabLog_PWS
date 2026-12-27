// PostgreSQL khusus demo. Tidak mengubah service maupun kata sandi PostgreSQL sistem.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync, spawnSync } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const dotenv = require("dotenv");
process.chdir(path.join(__dirname, ".."));

const root = path.resolve(".local");
const data = path.join(root, "postgres");
const secret = () => randomBytes(36).toString("hex");
const base = path.join(process.env.ProgramFiles || "C:\\Program Files", "PostgreSQL");
const version = fs.existsSync(base) && fs.readdirSync(base).filter(v => /^\d+$/.test(v))
  .sort((a, b) => Number(b) - Number(a))[0];
const bin = process.env.PG_BIN || (version ? path.join(base, version, "bin") : "");
const exe = name => path.join(bin, name + (process.platform === "win32" ? ".exe" : ""));
function pg(name, args, options = {}) {
  return execFileSync(exe(name), args, { stdio: "inherit", windowsHide: true, ...options });
}

async function main() {
  const action = process.argv[2];
  if (action === "stop") {
    if (fs.existsSync(path.join(data, "postmaster.pid"))) pg("pg_ctl", ["-D", data, "-m", "fast", "stop"]);
    return;
  }
  const port = 55461;
  const prefix = "postgresql://lablog:";
  const suffix = "@127.0.0.1:" + port + "/postgres";
  const isDemo = url => url?.startsWith(prefix) && url.endsWith(suffix);
  const external = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.VERCEL;
  // predev dan prestart hanya menyiapkan demo Windows. Konfigurasi manual tetap dikelola pengguna.
  if (action === "auto") {
    if (process.platform !== "win32" || external || process.env.NODE_ENV === "production") return;
    if (fs.existsSync(".env") && !isDemo(dotenv.parse(fs.readFileSync(".env")).DATABASE_URL)) return;
  }
  if (external) {
    throw new Error("Mode demo harus memakai .env khusus lokal. Untuk database eksternal pakai npm start.");
  }
  if (!fs.existsSync(".env")) {
    if (fs.existsSync(path.join(data, "PG_VERSION"))) {
      throw new Error("Database demo sudah ada. Pulihkan .env asli agar kata sandinya sesuai.");
    }
    fs.writeFileSync(".env", [
      "PORT=3000", "DATABASE_URL=" + prefix + secret() + suffix, "DB_SSL=false",
      "JWT_ACCESS_SECRET=" + secret(), "JWT_REFRESH_SECRET=" + secret(),
      "JWT_ACCESS_EXPIRES=15m", "JWT_REFRESH_EXPIRES=7d", ""
    ].join("\n"), { flag: "wx", mode: 0o600 });
  }
  const env = dotenv.parse(fs.readFileSync(".env"));
  if (!isDemo(env.DATABASE_URL)) {
    throw new Error("Ada .env berbeda. Gunakan npm run db:init lalu npm start untuk konfigurasi sendiri.");
  }
  fs.mkdirSync(root, { recursive: true });
  if (!fs.existsSync(path.join(data, "PG_VERSION"))) {
    const pwFile = path.join(root, "init.pw");
    fs.writeFileSync(pwFile, new URL(env.DATABASE_URL).password + "\n", { mode: 0o600 });
    try {
      pg("initdb", ["-D", data, "-U", "lablog", "-A", "scram-sha-256", "--pwfile=" + pwFile,
        "--encoding=UTF8", "--locale=C", "--no-instructions"]);
      fs.appendFileSync(path.join(data, "postgresql.conf"),
        "\nlisten_addresses = '127.0.0.1'\nport = " + port + "\n");
    } finally { fs.unlinkSync(pwFile); }
  }
  const status = spawnSync(exe("pg_ctl"), ["status", "-D", data], { windowsHide: true });
  if (status.status !== 0) pg("pg_ctl", ["-D", data, "-l", path.join(root, "postgres.log"), "-w", "start"]);
  execFileSync(process.execPath, ["scripts/init-db.js"], { stdio: "inherit" });
  if (action !== "init" && action !== "auto") require("../server").start();
}
main().catch(error => {
  console.error(error.code === "ENOENT" ? "Periksa instalasi PostgreSQL atau PG_BIN." : error.message);
  process.exitCode = 1;
});
