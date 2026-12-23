const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const MataPraktikum = sequelize.define("MataPraktikum", {
    id_mata_praktikum: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    id_user: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    nama_mata_praktikum: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    deskripsi: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: "MataPraktikum",
    timestamps: false
});

module.exports = MataPraktikum;