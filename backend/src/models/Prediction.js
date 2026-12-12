const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  batchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Batch',
    default: null,
    index: true,
  },
  batchCode: {
    type: String,
    default: null,
  },
  inputSnapshot: {
    category: String,
    productName: String,
    storageTemperature: Number,
    humidity: Number,
    transportationDuration: Number,
    storageDuration: Number,
    quantity: Number,
    initialShelfLife: Number,
  },
  spoilageRisk: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  riskLevel: {
    type: String,
    required: true,
    enum: ['Low', 'Medium', 'High', 'Critical'],
  },
  remainingShelfLife: {
    type: Number,
    required: true,
    min: 0,
  },
  recommendedAction: {
    type: String,
    required: true,
  },
  classProbabilities: {
    type: Map,
    of: Number,
    default: {},
  },
  contributingFactors: [
    {
      factor: String,
      label: String,
      impactPoints: Number,
      direction: String,
    },
  ],
  isExperimentalEstimate: {
    type: Boolean,
    default: true,
  },
  predictedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  predictedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

predictionSchema.index({ batchId: 1, predictedAt: -1 });

module.exports = mongoose.model('Prediction', predictionSchema);
