const { randomUUID, createHash } = require("node:crypto");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const { User, RefreshToken } = require("../models");
const db = require("../config/database");

const keys = { access: process.env.JWT_ACCESS_SECRET, refresh: process.env.JWT_REFRESH_SECRET };
if (Object.values(keys).some(k => !k || k.length < 32) || keys.access === keys.refresh) {
  throw new Error("Siapkan dua JWT secret yang berbeda, minimal 32 karakter per secret.");
}
const invalid = () => Object.assign(new Error("Token tidak valid atau sudah kedaluwarsa."), { status: 401 });
const digest = token => createHash("sha256").update(token).digest("hex");

function read(token, type) {
  try {
    return jwt.verify(token, keys[type], {
      algorithms: ["HS256"], issuer: "lablog", audience: type
    });
  } catch {
    throw invalid();
  }
}

async function issue(user, transaction) {
  const sign = (type, expiresIn) => jwt.sign(
    { id_user: user.id_user, role: user.role }, keys[type],
    { algorithm: "HS256", expiresIn, issuer: "lablog", audience: type, jwtid: randomUUID() }
  );
  const accessToken = sign("access", process.env.JWT_ACCESS_EXPIRES || "15m");
  const refreshToken = sign("refresh", process.env.JWT_REFRESH_EXPIRES || "7d");
  await RefreshToken.create({
    id_user: user.id_user, token_hash: digest(refreshToken),
    expires_at: new Date(jwt.decode(refreshToken).exp * 1000)
  }, { transaction });
  return { accessToken, refreshToken };
}

async function consume(token, rotate) {
  const { id_user } = read(token, "refresh");
  return db.transaction(async transaction => {
    // UPDATE bersyarat membuat satu refresh token hanya dapat dipakai sekali.
    const now = new Date();
    const [count] = await RefreshToken.update({ revoked_at: now }, {
      where: { id_user, token_hash: digest(token), revoked_at: null, expires_at: { [Op.gt]: now } },
      transaction
    });
    if (count !== 1) throw invalid();
    if (!rotate) return;
    const user = await User.findByPk(id_user, { transaction });
    if (!user) throw invalid();
    return issue(user, transaction);
  });
}
module.exports = { read, issue, consume, invalid };
