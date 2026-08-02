const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const ViolationType = sequelize.define('ViolationType', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  category: {
    type: DataTypes.ENUM('minor', 'major'),
    allowNull: false,
    defaultValue: 'minor',
  },
  penalty_level: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'violation_types',
  timestamps: true,
  underscored: true,
});

module.exports = ViolationType;
