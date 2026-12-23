const User = require("./User");
const MataPraktikum = require("./MataPraktikum");
const SesiPraktikum = require("./SesiPraktikum");
const LogPraktikum = require("./LogPraktikum");
const AlatBahan = require("./AlatBahan");
const Dokumentasi = require("./Dokumentasi");
const RefreshToken = require("./RefreshToken");

// Users dengan Mata Praktikum
User.hasMany(MataPraktikum, {
    foreignKey: "id_user",
    onDelete: "CASCADE"
});

MataPraktikum.belongsTo(User, {
    foreignKey: "id_user"
});

// Mata Praktikum dengan Sesi Praktikum
MataPraktikum.hasMany(SesiPraktikum, {
    foreignKey: "id_mata_praktikum",
    onDelete: "CASCADE"
});

SesiPraktikum.belongsTo(MataPraktikum, {
    foreignKey: "id_mata_praktikum"
});

// Sesi Praktikum dengan Log Praktikum
SesiPraktikum.hasMany(LogPraktikum, {
    foreignKey: "id_sesi",
    onDelete: "CASCADE"
});

LogPraktikum.belongsTo(SesiPraktikum, {
    foreignKey: "id_sesi"
});

// Sesi Praktikum dengan Alat Bahan
SesiPraktikum.hasMany(AlatBahan, {
    foreignKey: "id_sesi",
    onDelete: "CASCADE"
});

AlatBahan.belongsTo(SesiPraktikum, {
    foreignKey: "id_sesi"
});

// Log Praktikum dengan Dokumentasi
LogPraktikum.hasMany(Dokumentasi, {
    foreignKey: "id_log",
    onDelete: "CASCADE"
});

Dokumentasi.belongsTo(LogPraktikum, {
    foreignKey: "id_log"
});

User.hasMany(RefreshToken, {
    foreignKey: "id_user",
    onDelete: "CASCADE"
});

RefreshToken.belongsTo(User, {
    foreignKey: "id_user"
});

module.exports = {
    User,
    MataPraktikum,
    SesiPraktikum,
    LogPraktikum,
    AlatBahan,
    Dokumentasi,
    RefreshToken
};
