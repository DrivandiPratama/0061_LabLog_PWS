const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const SesiPraktikum = sequelize.define("SesiPraktikum", {
    id_sesi: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    id_mata_praktikum: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    judul_sesi: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    tanggal: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    pertemuan: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    deskripsi: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: "SesiPraktikum",
    timestamps: false
});

module.exports = SesiPraktikum;