const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Dokumentasi = sequelize.define("Dokumentasi", {
    id_dokumentasi: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    id_log: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    judul: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    nama_file: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    lokasi_file: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    tanggal_upload: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: "Dokumentasi",
    timestamps: false
});

module.exports = Dokumentasi;