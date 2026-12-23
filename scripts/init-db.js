require("dotenv").config({ quiet: true });
const db = require("../config/database");
require("../models");

async function init() {
  await db.transaction(async transaction => {
    await db.sync({ transaction });
    // Layanan mengakses tabel lewat koneksi server. Tutup akses langsung Data API.
    if (process.argv.includes("--supabase")) {
      for (const model of Object.values(db.models)) {
        const table = db.getQueryInterface().quoteIdentifier(model.getTableName());
        await db.query('ALTER TABLE ' + table + ' ENABLE ROW LEVEL SECURITY', { transaction });
        await db.query('REVOKE ALL ON TABLE ' + table + ' FROM anon, authenticated', { transaction });
      }
    }
  });
  console.log("Tabel LabLog siap.");
}
init().catch(error => {
  console.error("Inisialisasi database gagal.", error.name, error.original?.code || "");
  process.exitCode = 1;
}).finally(() => db.close());
