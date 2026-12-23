const bcrypt = require("bcrypt");
const { User } = require("../models");
const session = require("../services/session");
const requireInput = require("../services/authValidation");

function profile({ id_user, nama, email, role }) {
  return { id_user, nama, email, role };
}
function ok(res, message, data, status = 200) {
  return res.status(status).json({ status: "success", message, data });
}

exports.register = async (req, res) => {
  const { nama, email, password } = requireInput(req.body, ["nama", "email", "password", "confirmPassword"]);
  const user = await User.create({ nama, email, password: await bcrypt.hash(password, 12), role: "Mahasiswa" });
  ok(res, "Registrasi berhasil", profile(user), 201);
};

exports.login = async (req, res) => {
  const { email, password } = requireInput(req.body, ["email", "password"]);
  const user = await User.findOne({ where: { email } });
  if (!user || !await bcrypt.compare(password, user.password)) {
    return res.status(401).json({ status: "error", message: "Email atau kata sandi salah." });
  }
  ok(res, "Login berhasil", { ...profile(user), ...await session.issue(user) });
};

exports.refresh = async (req, res) => {
  const { refreshToken } = requireInput(req.body, ["refreshToken"]);
  ok(res, "Token berhasil diperbarui", await session.consume(refreshToken, true));
};

exports.logout = async (req, res) => {
  const { refreshToken } = requireInput(req.body, ["refreshToken"]);
  await session.consume(refreshToken, false);
  ok(res, "Logout berhasil");
};

exports.getProfile = (req, res) => ok(res, "Profil berhasil ditampilkan", profile(req.user));

exports.updateProfile = async (req, res) => {
  const { nama } = requireInput(req.body, ["nama"]);
  await req.user.update({ nama });
  ok(res, "Profil berhasil diperbarui", profile(req.user));
};
