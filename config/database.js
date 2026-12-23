const { Sequelize } = require("sequelize");
const pg = require("pg");

const raw = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!raw) throw new Error("Siapkan DATABASE_URL atau POSTGRES_URL untuk LabLog.");
const url = new URL(raw);
const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
if (!["postgres:", "postgresql:"].includes(url.protocol)) throw new Error("Gunakan URL PostgreSQL.");
// URL Marketplace memuat opsi pg. Atur TLS di satu tempat agar verifikasi server tetap aktif.
url.search = "";
const useSSL = !local || process.env.DB_SSL === "true";
const ca = process.env.DB_CA?.replace(/\\n/g, "\n");

module.exports = new Sequelize(url.toString(), {
  dialect: "postgres",
  dialectModule: pg,
  logging: false,
  pool: { max: process.env.VERCEL ? 2 : 5, min: 0, idle: 5000, acquire: 15000 },
  dialectOptions: {
    connectionTimeoutMillis: 8000,
    ssl: useSSL ? { rejectUnauthorized: true, ...(ca && { ca }) } : false,
  },
});
