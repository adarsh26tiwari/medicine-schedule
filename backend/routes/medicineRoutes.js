const express = require('express');
const router = express.Router();
const Medicine = require('../models/Medicine');

// Get all medicines
router.get('/', async (req, res) => {
  try {
    const medicines = await Medicine.find().sort({ createdAt: -1 });
    res.json(medicines);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single medicine
router.get('/:id', async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }
    res.json(medicine);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create new medicine
router.post('/', async (req, res) => {
  const medicine = new Medicine({
    name: req.body.name,
    dosage: req.body.dosage,
    frequency: req.body.frequency,
    times: req.body.times,
    startDate: req.body.startDate,
    endDate: req.body.endDate,
    notes: req.body.notes,
    reminderEnabled: req.body.reminderEnabled
  });

  try {
    const newMedicine = await medicine.save();
    res.status(201).json(newMedicine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update medicine
router.put('/:id', async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        medicine[key] = req.body[key];
      }
    });

    const updatedMedicine = await medicine.save();
    res.json(updatedMedicine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete medicine
router.delete('/:id', async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }
    await medicine.deleteOne();
    res.json({ message: 'Medicine deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Log a dose (taken or missed)
router.post('/:id/log', async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    const doseLog = {
      scheduledTime: req.body.scheduledTime,
      takenTime: req.body.status === 'taken' ? new Date() : null,
      status: req.body.status
    };

    medicine.doseLogs.push(doseLog);
    await medicine.save();
    res.json(medicine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get upcoming reminders
router.get('/reminders/upcoming', async (req, res) => {
  try {
    const medicines = await Medicine.find({ reminderEnabled: true });
    const allReminders = [];

    medicines.forEach(medicine => {
      const reminders = medicine.getUpcomingReminders();
      allReminders.push(...reminders);
    });

    allReminders.sort((a, b) => a.time - b.time);
    res.json(allReminders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get adherence statistics
router.get('/stats/adherence', async (req, res) => {
  try {
    const medicines = await Medicine.find();
    const stats = medicines.map(medicine => ({
      name: medicine.name,
      adherenceRate: medicine.getAdherenceRate(),
      totalDoses: medicine.doseLogs.length,
      takenDoses: medicine.doseLogs.filter(log => log.status === 'taken').length,
      missedDoses: medicine.doseLogs.filter(log => log.status === 'missed').length
    }));

    const overall = {
      totalMedicines: medicines.length,
      averageAdherence: stats.length > 0 
        ? Math.round(stats.reduce((sum, s) => sum + s.adherenceRate, 0) / stats.length)
        : 100,
      medicineStats: stats
    };

    res.json(overall);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;