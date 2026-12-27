const { UniqueConstraintError, ForeignKeyConstraintError, ConnectionError } = require("sequelize");

module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const fail = (code, message) => res.status(code).json({ status: "error", message });
  if (err.type === "entity.parse.failed") return fail(400, "JSON tidak valid.");
  if (err.status === 413) return fail(413, "Ukuran permintaan terlalu besar.");
  if (err.status === 415) return fail(415, "Format permintaan tidak didukung.");
  if (err instanceof URIError) return fail(400, "URL tidak valid.");
  if (err instanceof UniqueConstraintError) return fail(409, "Data sudah terdaftar.");
  if (err instanceof ForeignKeyConstraintError) return fail(404, "Data induk tidak ditemukan.");
  if (err instanceof ConnectionError) return fail(503, "Database belum tersedia.");
  if ([400, 401, 403, 404, 429, 503].includes(err.status)) return fail(err.status, err.message);
  console.error("Kesalahan server", err.name, err.original?.code || "");
  return fail(500, "Terjadi kesalahan pada server.");
};
