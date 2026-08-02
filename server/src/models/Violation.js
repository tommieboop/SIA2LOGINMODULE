const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Violation = sequelize.define('Violation', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  violation_type_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  case_code: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('active', 'resolved', 'pending'),
    allowNull: false,
    defaultValue: 'active',
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  location: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  reported_by: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  date_time: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  due_date: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  sanction: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  minor_major: {
    type: DataTypes.ENUM('minor', 'major'),
    allowNull: true,
  },
}, {
  tableName: 'violations',
  timestamps: true,
  underscored: true,
});

module.exports = Violation;
