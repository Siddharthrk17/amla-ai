const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Batch = require('./models/Batch');
const EnvironmentalReading = require('./models/EnvironmentalReading');
const Prediction = require('./models/Prediction');
const DispatchRecord = require('./models/DispatchRecord');
const AppSettings = require('./models/AppSettings');
const { callPredictionService } = require('./services/mlClient');
const { computeBatchDurations } = require('./utils/batchHelpers');

function daysFromNow(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d;
}

function fallbackEstimate(batch, initialShelfLife) {
  const ratio = Math.min(1, batch.storageDuration / Math.max(initialShelfLife, 1));
  const risk = Math.min(95, Math.max(8, Math.round(15 + ratio * 65)));
  const level = risk <= 30 ? 'Low' : risk <= 60 ? 'Medium' : risk <= 80 ? 'High' : 'Critical';
  const action =
    level === 'Critical'
      ? 'Dispatch immediately'
      : level === 'High'
      ? 'Dispatch next (prioritize within 24 hours)'
      : level === 'Medium'
      ? 'Plan dispatch soon'
      : 'Normal dispatch schedule';
  return {
    spoilageRisk: risk,
    riskLevel: level,
    remainingShelfLife: Number(Math.max(0.2, initialShelfLife - batch.storageDuration).toFixed(1)),
    recommendedAction: action,
    contributingFactors: [],
    isExperimentalEstimate: true,
  };
}

async function seed() {
  await connectDB();

  console.log('Clearing existing Amla AI collections...');
  await Promise.all([
    User.deleteMany({}),
    Batch.deleteMany({}),
    EnvironmentalReading.deleteMany({}),
    Prediction.deleteMany({}),
    DispatchRecord.deleteMany({}),
    AppSettings.deleteMany({}),
  ]);

  await AppSettings.create({
    key: 'global',
    riskThresholds: { lowMax: 30, mediumMax: 60, highMax: 80, criticalMax: 100 },
  });

  const admin = await User.create({
    name: 'Aarav Sharma',
    email: 'admin@amla.ai',
    password: 'Admin@123',
    role: 'Admin',
  });

  const manager = await User.create({
    name: 'Priya Nair',
    email: 'manager@amla.ai',
    password: 'Manager@123',
    role: 'Inventory Manager',
  });

  const sampleBatches = [
    {
      batchId: 'AML-20261210-1001',
      productName: 'Atlantic Salmon Fillet',
      category: 'Seafood',
      quantity: 180,
      unit: 'kg',
      supplier: 'Coastal Cold Marine Ltd.',
      arrivalDate: daysFromNow(-3),
      expiryDate: daysFromNow(1),
      storageTemperature: 6.5,
      humidity: 88,
      transportationDuration: 18,
      storageLocation: 'Cold Room A - Zone 1',
      status: 'Still in Storage',
      readings: [
        { offsetDays: -3, temp: 1.5, hum: 87 },
        { offsetDays: -2, temp: 3.2, hum: 88 },
        { offsetDays: -1, temp: 5.1, hum: 89 },
        { offsetDays: 0, temp: 6.5, hum: 88 },
      ],
    },
    {
      batchId: 'AML-20261209-1002',
      productName: 'Fresh Whole Milk Crates',
      category: 'Dairy Products',
      quantity: 420,
      unit: 'litres',
      supplier: 'Narmada Dairy Co-op',
      arrivalDate: daysFromNow(-4),
      expiryDate: daysFromNow(3),
      storageTemperature: 7.2,
      humidity: 79,
      transportationDuration: 10,
      storageLocation: 'Chiller Bay B - Rack 4',
      status: 'Still in Storage',
      readings: [
        { offsetDays: -4, temp: 3.0, hum: 76 },
        { offsetDays: -2, temp: 4.8, hum: 78 },
        { offsetDays: 0, temp: 7.2, hum: 79 },
      ],
    },
    {
      batchId: 'AML-20261208-1003',
      productName: 'Alphonso Mangoes',
      category: 'Fruits',
      quantity: 650,
      unit: 'kg',
      supplier: 'Ratnagiri Orchards',
      arrivalDate: daysFromNow(-4),
      expiryDate: daysFromNow(8),
      storageTemperature: 6.0,
      humidity: 90,
      transportationDuration: 8,
      storageLocation: 'Produce Chamber C2',
      status: 'Still in Storage',
      readings: [
        { offsetDays: -4, temp: 6.2, hum: 89 },
        { offsetDays: -2, temp: 5.9, hum: 90 },
        { offsetDays: 0, temp: 6.0, hum: 90 },
      ],
    },
    {
      batchId: 'AML-20261207-1004',
      productName: 'Baby Spinach Packs',
      category: 'Vegetables',
      quantity: 240,
      unit: 'boxes',
      supplier: 'GreenLeaf Hydroponics',
      arrivalDate: daysFromNow(-5),
      expiryDate: daysFromNow(2),
      storageTemperature: 10.4,
      humidity: 72,
      transportationDuration: 14,
      storageLocation: 'Produce Chamber C1',
      status: 'Partially Dispatched',
      dispatchedQuantity: 90,
      readings: [
        { offsetDays: -5, temp: 3.5, hum: 90 },
        { offsetDays: -3, temp: 6.8, hum: 82 },
        { offsetDays: 0, temp: 10.4, hum: 72 },
      ],
    },
    {
      batchId: 'AML-20261211-1005',
      productName: 'Boneless Chicken Breast',
      category: 'Meat',
      quantity: 310,
      unit: 'kg',
      supplier: 'Prime Protein Farms',
      arrivalDate: daysFromNow(-1),
      expiryDate: daysFromNow(6),
      storageTemperature: 1.2,
      humidity: 80,
      transportationDuration: 5,
      storageLocation: 'Cold Room A - Zone 2',
      status: 'Still in Storage',
      readings: [
        { offsetDays: -1, temp: 1.0, hum: 80 },
        { offsetDays: 0, temp: 1.2, hum: 80 },
      ],
    },
    {
      batchId: 'AML-20261210-1006',
      productName: 'Artisan Sourdough Loaves',
      category: 'Bakery Products',
      quantity: 300,
      unit: 'pieces',
      supplier: 'Golden Crust Bakery',
      arrivalDate: daysFromNow(-2),
      expiryDate: daysFromNow(3),
      storageTemperature: 21.0,
      humidity: 78,
      transportationDuration: 4,
      storageLocation: 'Dry Ambient Rack D3',
      status: 'Still in Storage',
      readings: [
        { offsetDays: -2, temp: 19.5, hum: 58 },
        { offsetDays: -1, temp: 20.4, hum: 69 },
        { offsetDays: 0, temp: 21.0, hum: 78 },
      ],
    },
    {
      batchId: 'AML-20261206-1007',
      productName: 'Organic Fresh Tofu',
      category: 'Other Perishable Foods',
      quantity: 190,
      unit: 'boxes',
      supplier: 'SoyPure Foods',
      arrivalDate: daysFromNow(-2),
      expiryDate: daysFromNow(12),
      storageTemperature: 4.5,
      humidity: 74,
      transportationDuration: 6,
      storageLocation: 'Chiller Bay B - Rack 1',
      status: 'Still in Storage',
      readings: [
        { offsetDays: -2, temp: 4.4, hum: 73 },
        { offsetDays: 0, temp: 4.5, hum: 74 },
      ],
    },
    {
      batchId: 'AML-20261128-1008',
      productName: 'Shimla Apples',
      category: 'Fruits',
      quantity: 500,
      unit: 'kg',
      supplier: 'Himalayan Fresh Produce',
      arrivalDate: daysFromNow(-14),
      expiryDate: daysFromNow(6),
      storageTemperature: 4.2,
      humidity: 91,
      transportationDuration: 12,
      storageLocation: 'Produce Chamber C2',
      status: 'Dispatched',
      dispatchedQuantity: 500,
      readings: [{ offsetDays: -14, temp: 4.2, hum: 91 }],
    },
    {
      batchId: 'AML-20261202-1009',
      productName: 'Tiger Prawns',
      category: 'Seafood',
      quantity: 95,
      unit: 'kg',
      supplier: 'Bay Harbor Fisheries',
      arrivalDate: daysFromNow(-9),
      expiryDate: daysFromNow(-2),
      storageTemperature: 9.8,
      humidity: 85,
      transportationDuration: 26,
      storageLocation: 'Cold Room A - Quarantine',
      status: 'Spoiled',
      readings: [{ offsetDays: -9, temp: 9.8, hum: 85 }],
    },
  ];

  let usedLiveMl = true;

  for (const item of sampleBatches) {
    const { storageDuration, initialShelfLife } = computeBatchDurations(
      item.arrivalDate,
      item.expiryDate
    );

    const batch = await Batch.create({
      batchId: item.batchId,
      productName: item.productName,
      category: item.category,
      quantity: item.quantity,
      dispatchedQuantity: item.dispatchedQuantity || 0,
      unit: item.unit,
      supplier: item.supplier,
      arrivalDate: item.arrivalDate,
      expiryDate: item.expiryDate,
      storageTemperature: item.storageTemperature,
      humidity: item.humidity,
      transportationDuration: item.transportationDuration,
      storageDuration,
      storageLocation: item.storageLocation,
      status: item.status,
      createdBy: manager._id,
    });

    for (const r of item.readings) {
      await EnvironmentalReading.create({
        batchId: batch._id,
        temperature: r.temp,
        humidity: r.hum,
        recordedAt: daysFromNow(r.offsetDays),
        recordedBy: manager._id,
      });
    }

    const mlPayload = {
      category: batch.category,
      productName: batch.productName,
      storageTemperature: batch.storageTemperature,
      humidity: batch.humidity,
      transportationDuration: batch.transportationDuration,
      storageDuration: batch.storageDuration,
      quantity: Math.max(1, batch.quantity - (batch.dispatchedQuantity || 0)),
      initialShelfLife,
    };

    let result;
    try {
      result = await callPredictionService(mlPayload);
    } catch {
      usedLiveMl = false;
      result = fallbackEstimate(batch, initialShelfLife);
    }

    await Prediction.create({
      batchId: batch._id,
      batchCode: batch.batchId,
      inputSnapshot: mlPayload,
      spoilageRisk: result.spoilageRisk,
      riskLevel: result.riskLevel,
      remainingShelfLife: result.remainingShelfLife,
      recommendedAction: result.recommendedAction,
      classProbabilities: result.classProbabilities || {},
      contributingFactors: result.contributingFactors || [],
      isExperimentalEstimate: true,
      predictedBy: manager._id,
      predictedAt: new Date(),
    });

    batch.latestRisk = result.spoilageRisk;
    batch.latestRiskLevel = result.riskLevel;
    batch.latestRemainingShelfLife = result.remainingShelfLife;
    batch.latestRecommendedAction = result.recommendedAction;
    batch.lastPredictedAt = new Date();
    await batch.save();

    if (batch.status === 'Dispatched' || batch.status === 'Partially Dispatched' || batch.status === 'Spoiled') {
      await DispatchRecord.create({
        batchId: batch._id,
        dispatchedQuantity: batch.dispatchedQuantity || 0,
        dispatchDate: daysFromNow(-1),
        status: batch.status,
        remarks:
          batch.status === 'Spoiled'
            ? 'Marked spoiled after cold-chain excursion'
            : 'Seeded dispatch operation',
        dispatchedBy: manager._id,
      });
    }
  }

  console.log(
    `Seed complete (${usedLiveMl ? 'used live FastAPI ML predictions' : 'FastAPI offline: used fallback estimates'}).`
  );
  console.log('Admin login: admin@amla.ai / Admin@123');
  console.log('Manager login: manager@amla.ai / Manager@123');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
