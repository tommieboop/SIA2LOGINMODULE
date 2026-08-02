const express = require('express');
const { Op } = require('sequelize');
const { authenticate } = require('../middleware/auth');
const Violation = require('../models/Violation');
const ViolationType = require('../models/ViolationType');

const router = express.Router();

router.get('/types', async (_req, res) => {
  try {
    const types = await ViolationType.findAll({ order: [['penalty_level', 'ASC']] });
    res.json({ types });
  } catch (err) {
    console.error('Get violation types error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.get('/my', authenticate, async (req, res) => {
  try {
    const violations = await Violation.findAll({
      where: { user_id: req.userId },
      include: [{ model: ViolationType, as: 'type', attributes: ['id', 'name', 'category', 'penalty_level'] }],
      order: [['created_at', 'DESC']],
    });
    res.json({ violations });
  } catch (err) {
    console.error('Get my violations error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.get('/cases', authenticate, async (req, res) => {
  try {
    const violations = await Violation.findAll({
      include: [{ model: ViolationType, as: 'type', attributes: ['id', 'name', 'category', 'penalty_level'] }],
      order: [['created_at', 'DESC']],
    });
    res.json({ violations });
  } catch (err) {
    console.error('Get cases error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.get('/pending', authenticate, async (req, res) => {
  try {
    const violations = await Violation.findAll({
      where: { status: 'pending' },
      include: [{ model: ViolationType, as: 'type', attributes: ['id', 'name', 'category', 'penalty_level'] }],
      order: [['created_at', 'DESC']],
    });
    res.json({ violations });
  } catch (err) {
    console.error('Get pending violations error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const violation = await Violation.findByPk(req.params.id, {
      include: [{ model: ViolationType, as: 'type', attributes: ['id', 'name', 'category', 'penalty_level'] }],
    });
    if (!violation) {
      return res.status(404).json({ message: 'Violation not found.' });
    }
    res.json({ violation });
  } catch (err) {
    console.error('Get violation error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { violation_type_id, description, location, reported_by, date_time, due_date, sanction, minor_major } = req.body;
    const violation = await Violation.create({
      user_id: req.userId,
      violation_type_id,
      description,
      location,
      reported_by,
      date_time: date_time || new Date(),
      due_date,
      sanction,
      minor_major,
      status: 'pending',
    });
    const result = await Violation.findByPk(violation.id, {
      include: [{ model: ViolationType, as: 'type', attributes: ['id', 'name', 'category', 'penalty_level'] }],
    });
    res.status(201).json({ violation: result });
  } catch (err) {
    console.error('Create violation error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const violation = await Violation.findByPk(req.params.id);
    if (!violation) {
      return res.status(404).json({ message: 'Violation not found.' });
    }
    await violation.update(req.body);
    const result = await Violation.findByPk(violation.id, {
      include: [{ model: ViolationType, as: 'type', attributes: ['id', 'name', 'category', 'penalty_level'] }],
    });
    res.json({ violation: result });
  } catch (err) {
    console.error('Update violation error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const violation = await Violation.findByPk(req.params.id);
    if (!violation) {
      return res.status(404).json({ message: 'Violation not found.' });
    }
    await violation.destroy();
    res.json({ message: 'Violation deleted.' });
  } catch (err) {
    console.error('Delete violation error:', err.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
