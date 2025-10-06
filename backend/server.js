require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cron = require('node-cron');
const medicineRoutes = require('./routes/medicineRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('MongoDB connected successfully'))
.catch((err) => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/medicines', medicineRoutes);

// Health check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Cron job to check for missed doses (runs every hour)
cron.schedule('0 * * * *', async () => {
  console.log('Checking for missed doses...');
  try {
    const Medicine = require('./models/Medicine');
    const medicines = await Medicine.find({ reminderEnabled: true });
    const now = new Date();
    
    medicines.forEach(async (medicine) => {
      medicine.times.forEach(async (time) => {
        const [hours, minutes] = time.split(':');
        const scheduledTime = new Date();
        scheduledTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        
        // If scheduled time has passed and no log exists for today
        if (scheduledTime < now) {
          const todayLogs = medicine.doseLogs.filter(log => {
            const logDate = new Date(log.scheduledTime);
            return logDate.toDateString() === scheduledTime.toDateString() &&
                   logDate.getHours() === scheduledTime.getHours();
          });
          
          if (todayLogs.length === 0) {
            medicine.doseLogs.push({
              scheduledTime: scheduledTime,
              status: 'missed'
            });
            await medicine.save();
            console.log(`Marked dose as missed: ${medicine.name} at ${time}`);
          }
        }
      });
    });
  } catch (error) {
    console.error('Error checking missed doses:', error);
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});