const Prediction = require('../models/Prediction');
const Batch = require('../models/Batch');
const { callPredictionService, fetchModelInfo } = require('../services/mlClient');

exports.predictAdHoc = async (req, res, next) => {
  try {
    const {
      batchId,
      category,
      productName,
      storageTemperature,
      humidity,
      transportationDuration,
      storageDuration,
      quantity,
      initialShelfLife,
    } = req.body;

    if (
      !category ||
      storageTemperature === undefined ||
      humidity === undefined ||
      transportationDuration === undefined ||
      storageDuration === undefined ||
      quantity === undefined ||
      initialShelfLife === undefined
    ) {
      return res.status(400).json({
        message:
          'Missing required prediction parameters (category, storageTemperature, humidity, transportationDuration, storageDuration, quantity, initialShelfLife).',
      });
    }

    const payload = {
      category,
      productName: productName || undefined,
      storageTemperature: Number(storageTemperature),
      humidity: Number(humidity),
      transportationDuration: Number(transportationDuration),
      storageDuration: Number(storageDuration),
      quantity: Number(quantity),
      initialShelfLife: Number(initialShelfLife),
    };

    const mlResult = await callPredictionService(payload);

    let linkedBatch = null;
    if (batchId) {
      linkedBatch = await Batch.findById(batchId);
    }

    const savedPrediction = await Prediction.create({
      batchId: linkedBatch ? linkedBatch._id : null,
      batchCode: linkedBatch ? linkedBatch.batchId : null,
      inputSnapshot: payload,
      spoilageRisk: mlResult.spoilageRisk,
      riskLevel: mlResult.riskLevel,
      remainingShelfLife: mlResult.remainingShelfLife,
      recommendedAction: mlResult.recommendedAction,
      classProbabilities: mlResult.classProbabilities || {},
      contributingFactors: mlResult.contributingFactors || [],
      isExperimentalEstimate: mlResult.isExperimentalEstimate ?? true,
      predictedBy: req.user._id,
      predictedAt: new Date(),
    });

    if (linkedBatch) {
      linkedBatch.latestRisk = mlResult.spoilageRisk;
      linkedBatch.latestRiskLevel = mlResult.riskLevel;
      linkedBatch.latestRemainingShelfLife = mlResult.remainingShelfLife;
      linkedBatch.latestRecommendedAction = mlResult.recommendedAction;
      linkedBatch.lastPredictedAt = savedPrediction.predictedAt;
      await linkedBatch.save();
    }

    res.json({
      ...mlResult,
      predictionId: savedPrediction._id,
    });
  } catch (error) {
    next(error);
  }
};

exports.getPredictions = async (req, res, next) => {
  try {
    const limit = Math.min(100, Number(req.query.limit) || 50);
    const predictions = await Prediction.find()
      .sort({ predictedAt: -1 })
      .limit(limit)
      .populate('batchId', 'batchId productName category status')
      .populate('predictedBy', 'name role');

    res.json({ predictions });
  } catch (error) {
    next(error);
  }
};

exports.getModelInfo = async (req, res, next) => {
  try {
    const info = await fetchModelInfo();
    res.json(info);
  } catch (error) {
    next(error);
  }
};
