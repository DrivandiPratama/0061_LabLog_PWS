const app = require("./app");

function start() {
  const port = Number(process.env.PORT || 3000);
  return app.listen(port, process.env.HOST || "127.0.0.1", () => {
    console.log("LabLog berjalan di http://127.0.0.1:" + port);
    console.log("Swagger UI di http://127.0.0.1:" + port + "/api-docs");
  });
}

if (require.main === module) start();
module.exports = app;
module.exports.start = start;
