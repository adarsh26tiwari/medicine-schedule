const mongoose = require('mongoose');

const doseLogSchema = new mongoose.Schema({
  scheduledTime: {
    type: Date,
    required: true
  },
  takenTime: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['taken', 'missed', 'pending'],
    default: 'pending'
  }
});

const medicineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  dosage: {
    type: String,
    required: true
  },
  frequency: {
    type: String,
    required: true,
    enum: ['once-daily', 'twice-daily', 'three-times-daily', 'four-times-daily', 'as-needed', 'custom']
  },
  times: {
    type: [String],
    required: true
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date,
    default: null
  },
  notes: {
    type: String,
    default: ''
  },
  reminderEnabled: {
    type: Boolean,
    default: true
  },
  doseLogs: [doseLogSchema]
}, {
  timestamps: true
});

medicineSchema.methods.getUpcomingReminders = function() {
  const now = new Date();
  const upcoming = [];
  
  this.times.forEach(time => {
    const [hours, minutes] = time.split(':');
    const reminderTime = new Date();
    reminderTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    if (reminderTime > now) {
      upcoming.push({
        medicine: this.name,
        dosage: this.dosage,
        time: reminderTime
      });
    }
  });
  
  return upcoming;
};

medicineSchema.methods.getAdherenceRate = function() {
  if (this.doseLogs.length === 0) return 100;
  
  const takenDoses = this.doseLogs.filter(log => log.status === 'taken').length;
  const totalDoses = this.doseLogs.length;
  
  return Math.round((takenDoses / totalDoses) * 100);
};

module.exports = mongoose.model('Medicine', medicineSchema);