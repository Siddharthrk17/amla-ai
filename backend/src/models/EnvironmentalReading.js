const mongoose = require('mongoose');

const environmentalReadingSchema = new mongoose.Schema({
  batchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Batch',
    required: true,
    index: true,
  },
  temperature: {
    type: Number,
    required: [true, 'Temperature is required'],
    min: -40,
    max: 60,
  },
  humidity: {
    type: Number,
    required: [true, 'Humidity is required'],
    min: 0,
    max: 100,
  },
  recordedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  recordedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  notes: {
    type: String,
    trim: true,
    default: '',
  },
});

environmentalReadingSchema.index({ batchId: 1, recordedAt: -1 });

module.exports = mongoose.model('EnvironmentalReading', environmentalReadingSchema);
