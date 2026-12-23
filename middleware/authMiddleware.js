const { read, invalid } = require("../services/session");
const { User } = require("../models");

module.exports = async function authorize(req, res, next) {
  const token = /^Bearer (\S+)$/i.exec(req.get("authorization") || "")?.[1];
  if (!token) throw invalid();
  const { id_user, role } = read(token, "access");
  const user = await User.findByPk(id_user, { attributes: ["id_user", "nama", "email", "role"] });
  if (!user) throw invalid();
  if (user.role !== "Mahasiswa" || role !== user.role) {
    return res.status(403).json({ status: "error", message: "Peran pengguna tidak memiliki akses." });
  }
  req.user = user;
  next();
};
