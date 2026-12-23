require("dotenv").config({ quiet: true });
const express = require("express");
const cors = require("cors");
const path = require("node:path");
const db = require("./config/database");
const authorize = require("./middleware/authMiddleware");
const spec = require("./docs/openapi");
const ui = path.join(__dirname, "public");

const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "DENY");
  res.set("Referrer-Policy", "no-referrer");
  next();
});
const origins = (process.env.CORS_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
if (origins.length) app.use(cors({ origin: origins }));
app.use(express.static(ui));
app.get("/api-docs", (req, res) => res.sendFile(path.join(ui, "swagger.html")));
app.get("/openapi.json", (req, res) => res.json(spec));
// Rujukan literal membuat kedua aset ikut dalam bundel fungsi Vercel.
app.get("/swagger-assets/swagger-ui.css", (req, res) =>
  res.sendFile(require.resolve("swagger-ui-dist/swagger-ui.css")));
app.get("/swagger-assets/swagger-ui-bundle.js", (req, res) =>
  res.sendFile(require.resolve("swagger-ui-dist/swagger-ui-bundle.js")));

app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
}, express.json({ limit: "256kb" }));
app.get("/api/health", async (req, res) => {
  try {
    await db.authenticate();
    res.json({ status: "success", message: "API LabLog dan database berjalan dengan baik" });
  } catch {
    res.status(503).json({ status: "error", message: "Database tidak dapat terhubung" });
  }
});
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/chatbot", authorize, require("./routes/chatbotRoutes"));
app.use("/api", authorize, require("./routes/resources"));
app.use((req, res) => res.status(404).json({ status: "error", message: "Rute tidak ditemukan." }));
app.use(require("./middleware/errors"));
module.exports = app;
