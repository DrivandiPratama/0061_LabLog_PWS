const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const LogPraktikum = sequelize.define("LogPraktikum", {
    id_log: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    id_sesi: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    judul_kegiatan: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    tujuan: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    langkah_kerja: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    hasil_pengamatan: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    kesimpulan: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    updated_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: "LogPraktikum",
    timestamps: false
});

module.exports = LogPraktikum;