const Batch = require('../models/Batch');
const EnvironmentalReading = require('../models/EnvironmentalReading');
const Prediction = require('../models/Prediction');
const DispatchRecord = require('../models/DispatchRecord');
const { callPredictionService } = require('../services/mlClient');
const { generateBatchId, computeBatchDurations } = require('../utils/batchHelpers');

async function executeAndSavePredictionForBatch(batch, userId) {
  const { storageDuration, initialShelfLife } = computeBatchDurations(
    batch.arrivalDate,
    batch.expiryDate
  );

  const effectiveStorageDuration =
    batch.storageDuration && batch.storageDuration > 0
      ? batch.storageDuration
      : storageDuration;

  const mlInput = {
    category: batch.category,
    productName: batch.productName,
    storageTemperature: batch.storageTemperature,
    humidity: batch.humidity,
    transportationDuration: batch.transportationDuration,
    storageDuration: effectiveStorageDuration,
    quantity: Math.max(0.1, batch.quantity - (batch.dispatchedQuantity || 0)),
    initialShelfLife,
  };

  const mlResult = await callPredictionService(mlInput);

  const prediction = await Prediction.create({
    batchId: batch._id,
    batchCode: batch.batchId,
    inputSnapshot: mlInput,
    spoilageRisk: mlResult.spoilageRisk,
    riskLevel: mlResult.riskLevel,
    remainingShelfLife: mlResult.remainingShelfLife,
    recommendedAction: mlResult.recommendedAction,
    classProbabilities: mlResult.classProbabilities || {},
    contributingFactors: mlResult.contributingFactors || [],
    isExperimentalEstimate: mlResult.isExperimentalEstimate ?? true,
    predictedBy: userId,
    predictedAt: new Date(),
  });

  batch.storageDuration = effectiveStorageDuration;
  batch.latestRisk = mlResult.spoilageRisk;
  batch.latestRiskLevel = mlResult.riskLevel;
  batch.latestRemainingShelfLife = mlResult.remainingShelfLife;
  batch.latestRecommendedAction = mlResult.recommendedAction;
  batch.lastPredictedAt = prediction.predictedAt;
  await batch.save();

  return { prediction, mlResult };
}

exports.createBatch = async (req, res, next) => {
  try {
    const {
      productName,
      category,
      quantity,
      unit,
      supplier,
      arrivalDate,
      expiryDate,
      storageTemperature,
      humidity,
      transportationDuration,
      storageLocation,
    } = req.body;

    if (new Date(expiryDate) <= new Date(arrivalDate)) {
      return res
        .status(400)
        .json({ message: 'Expected expiry date must be after the arrival date.' });
    }

    const { storageDuration } = computeBatchDurations(arrivalDate, expiryDate);

    const batch = await Batch.create({
      batchId: generateBatchId(),
      productName,
      category,
      quantity: Number(quantity),
      unit,
      supplier,
      arrivalDate,
      expiryDate,
      storageTemperature: Number(storageTemperature),
      humidity: Number(humidity),
      transportationDuration: Number(transportationDuration),
      storageDuration,
      storageLocation,
      status: 'Still in Storage',
      createdBy: req.user._id,
    });

    await EnvironmentalReading.create({
      batchId: batch._id,
      temperature: Number(storageTemperature),
      humidity: Number(humidity),
      recordedAt: new Date(arrivalDate) > new Date() ? new Date() : new Date(arrivalDate),
      recordedBy: req.user._id,
      notes: 'Initial arrival storage reading',
    });

    let initialPrediction = null;
    let mlWarning = null;
    try {
      const result = await executeAndSavePredictionForBatch(batch, req.user._id);
      initialPrediction = result.prediction;
    } catch (err) {
      mlWarning = err.message;
    }

    res.status(201).json({
      batch,
      initialPrediction,
      mlWarning,
    });
  } catch (error) {
    next(error);
  }
};

exports.getBatches = async (req, res, next) => {
  try {
    const { search, category, riskLevel, status, expiryBefore, expiryAfter } = req.query;
    const query = {};

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { batchId: regex },
        { productName: regex },
        { supplier: regex },
        { storageLocation: regex },
      ];
    }

    if (category && category !== 'All') {
      query.category = category;
    }
    if (riskLevel && riskLevel !== 'All') {
      query.latestRiskLevel = riskLevel;
    }
    if (status && status !== 'All') {
      query.status = status;
    }
    if (expiryBefore || expiryAfter) {
      query.expiryDate = {};
      if (expiryBefore) query.expiryDate.$lte = new Date(expiryBefore);
      if (expiryAfter) query.expiryDate.$gte = new Date(expiryAfter);
    }

    const batches = await Batch.find(query).sort({ createdAt: -1 });
    res.json({ batches, count: batches.length });
  } catch (error) {
    next(error);
  }
};

exports.getBatchById = async (req, res, next) => {
  try {
    const batch = await Batch.findById(req.params.id).populate('createdBy', 'name email role');
    if (!batch) {
      return res.status(404).json({ message: 'Batch not found.' });
    }

    const [environmentalReadings, predictions, dispatchRecords] = await Promise.all([
      EnvironmentalReading.find({ batchId: batch._id })
        .sort({ recordedAt: 1 })
        .populate('recordedBy', 'name'),
      Prediction.find({ batchId: batch._id })
        .sort({ predictedAt: -1 })
        .populate('predictedBy', 'name'),
      DispatchRecord.find({ batchId: batch._id })
        .sort({ dispatchDate: -1 })
        .populate('dispatchedBy', 'name'),
    ]);

    res.json({
      batch,
      environmentalReadings,
      predictions,
      dispatchRecords,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateBatch = async (req, res, next) => {
  try {
    const batch = await Batch.findById(req.params.id);
    if (!batch) {
      return res.status(404).json({ message: 'Batch not found.' });
    }

    const allowedFields = [
      'productName',
      'category',
      'quantity',
      'unit',
      'supplier',
      'arrivalDate',
      'expiryDate',
      'storageTemperature',
      'humidity',
      'transportationDuration',
      'storageLocation',
      'status',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        batch[field] = req.body[field];
      }
    });

    if (new Date(batch.expiryDate) <= new Date(batch.arrivalDate)) {
      return res.status(400).json({ message: 'Expiry date must be after arrival date.' });
    }

    await batch.save();
    res.json({ batch });
  } catch (error) {
    next(error);
  }
};

exports.deleteBatch = async (req, res, next) => {
  try {
    const batch = await Batch.findById(req.params.id);
    if (!batch) {
      return res.status(404).json({ message: 'Batch not found.' });
    }

    await Promise.all([
      EnvironmentalReading.deleteMany({ batchId: batch._id }),
      Prediction.deleteMany({ batchId: batch._id }),
      DispatchRecord.deleteMany({ batchId: batch._id }),
      Batch.deleteOne({ _id: batch._id }),
    ]);

    res.json({ message: 'Batch and related history deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

exports.addEnvironmentalReading = async (req, res, next) => {
  try {
    const { temperature, humidity, notes } = req.body;
    const batch = await Batch.findById(req.params.id);
    if (!batch) {
      return res.status(404).json({ message: 'Batch not found.' });
    }

    if (temperature === undefined || humidity === undefined) {
      return res.status(400).json({ message: 'Temperature and humidity are required.' });
    }

    const reading = await EnvironmentalReading.create({
      batchId: batch._id,
      temperature: Number(temperature),
      humidity: Number(humidity),
      recordedAt: new Date(),
      recordedBy: req.user._id,
      notes: notes || '',
    });

    batch.storageTemperature = Number(temperature);
    batch.humidity = Number(humidity);
    await batch.save();

    let latestPrediction = null;
    let mlWarning = null;
    try {
      const result = await executeAndSavePredictionForBatch(batch, req.user._id);
      latestPrediction = result.prediction;
    } catch (err) {
      mlWarning = err.message;
    }

    res.status(201).json({
      reading,
      batch,
      latestPrediction,
      mlWarning,
    });
  } catch (error) {
    next(error);
  }
};

exports.runBatchPrediction = async (req, res, next) => {
  try {
    const batch = await Batch.findById(req.params.id);
    if (!batch) {
      return res.status(404).json({ message: 'Batch not found.' });
    }

    const { prediction, mlResult } = await executeAndSavePredictionForBatch(batch, req.user._id);
    res.json({
      batch,
      prediction,
      mlResult,
    });
  } catch (error) {
    next(error);
  }
};
