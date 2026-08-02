const express = require('express');
const { Op } = require('sequelize');
const { authenticate } = require('../middleware/auth');
const User = require('../models/User');
const Violation = require('../models/Violation');
const ViolationType = require('../models/ViolationType');

const router = express.Router();

router.get('/students', authenticate, async (req, res) => {
  try {
    const { search, course, section, type, status, from, to } = req.query;
    const where = {};
    if (search) {
      where.username = { [Op.like]: `%${search}%` };
    }
    const users = await User.findAll({
      where,
      include: [{
        model: Violation,
        as: 'violations',
        where: {
          ...(type ? { violation_type_id: type } : {}),
          ...(status ? { status } : {}),
          ...(from && to ? { date_time: { [Op.between]: [new Date(from), new Date(to)] } } : {}),
        },
        required: false,
        include: [{ model: ViolationType, as: 'type', attributes: ['id', 'name', 'category'] }],
      }],
      attributes: ['id', 'username', 'email', 'created_at'],
    });
    res.json({ students: users });
  } catch (err) {
    console.error('Get students error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.get('/dashboard', authenticate, async (req, res) => {
  try {
    const totalViolations = await Violation.count();
    const activeCases = await Violation.count({ where: { status: 'active' } });
    const resolvedCases = await Violation.count({ where: { status: 'resolved' } });
    const pendingAlerts = await Violation.count({ where: { status: 'pending' } });
    res.json({ totalViolations, activeCases, resolvedCases, pendingAlerts });
  } catch (err) {
    console.error('Get admin dashboard error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.get('/violation-history/:userId', authenticate, async (req, res) => {
  try {
    const violations = await Violation.findAll({
      where: { user_id: req.params.userId },
      include: [{ model: ViolationType, as: 'type', attributes: ['id', 'name', 'category', 'penalty_level'] }],
      order: [['created_at', 'DESC']],
    });
    res.json({ violations });
  } catch (err) {
    console.error('Get violation history error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
