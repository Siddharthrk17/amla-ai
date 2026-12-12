const mongoose = require('mongoose');

const FOOD_CATEGORIES = [
  'Fruits',
  'Vegetables',
  'Dairy Products',
  'Meat',
  'Seafood',
  'Bakery Products',
  'Other Perishable Foods',
];

const BATCH_UNITS = ['kg', 'litres', 'pieces', 'boxes'];

const BATCH_STATUSES = [
  'Still in Storage',
  'Partially Dispatched',
  'Dispatched',
  'Spoiled',
];

const RISK_LEVELS = ['Low', 'Medium', 'High', 'Critical'];

const batchSchema = new mongoose.Schema(
  {
    batchId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Food category is required'],
      enum: FOOD_CATEGORIES,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.01, 'Quantity must be greater than 0'],
    },
    dispatchedQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      enum: BATCH_UNITS,
      default: 'kg',
    },
    supplier: {
      type: String,
      required: [true, 'Supplier name is required'],
      trim: true,
    },
    arrivalDate: {
      type: Date,
      required: [true, 'Arrival date is required'],
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expected expiry date is required'],
    },
    storageTemperature: {
      type: Number,
      required: [true, 'Storage temperature is required'],
      min: -40,
      max: 60,
    },
    humidity: {
      type: Number,
      required: [true, 'Storage humidity is required'],
      min: 0,
      max: 100,
    },
    transportationDuration: {
      type: Number,
      required: [true, 'Transportation duration (hours) is required'],
      min: 0,
    },
    storageDuration: {
      type: Number,
      default: 0,
      min: 0,
    },
    storageLocation: {
      type: String,
      required: [true, 'Storage location is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: BATCH_STATUSES,
      default: 'Still in Storage',
    },
    latestRisk: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    latestRiskLevel: {
      type: String,
      enum: [...RISK_LEVELS, null],
      default: null,
    },
    latestRemainingShelfLife: {
      type: Number,
      default: null,
      min: 0,
    },
    latestRecommendedAction: {
      type: String,
      default: null,
    },
    lastPredictedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

batchSchema.index({ category: 1, status: 1 });
batchSchema.index({ latestRiskLevel: 1 });
batchSchema.index({ expiryDate: 1 });
batchSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Batch', batchSchema);
module.exports.FOOD_CATEGORIES = FOOD_CATEGORIES;
module.exports.BATCH_UNITS = BATCH_UNITS;
module.exports.BATCH_STATUSES = BATCH_STATUSES;
