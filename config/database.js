const { Sequelize } = require("sequelize");
const pg = require("pg");

const url = new URL(process.env.DATABASE_URL);
const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
if (!["postgres:", "postgresql:"].includes(url.protocol) || url.searchParams.has("sslmode")) {
  throw new Error("Gunakan URL PostgreSQL tanpa sslmode. Atur DB_SSL dan DB_CA terpisah.");
}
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
