const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const AlatBahan = sequelize.define("AlatBahan", {
    id_alat_bahan: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    id_sesi: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    nama: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    jenis: {
        type: DataTypes.STRING(50),
        allowNull: false
    },
    jumlah: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    keterangan: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: "AlatBahan",
    timestamps: false
});

module.exports = AlatBahan;