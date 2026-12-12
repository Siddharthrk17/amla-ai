const AppSettings = require('../models/AppSettings');
const Batch = require('../models/Batch');

function resolveRiskClassification(riskScore, thresholds) {
  if (riskScore <= thresholds.lowMax) {
    return { level: 'Low', action: 'Normal dispatch schedule' };
  }
  if (riskScore <= thresholds.mediumMax) {
    return { level: 'Medium', action: 'Plan dispatch soon' };
  }
  if (riskScore <= thresholds.highMax) {
    return { level: 'High', action: 'Dispatch next (prioritize within 24 hours)' };
  }
  return { level: 'Critical', action: 'Dispatch immediately' };
}

exports.getSettings = async (req, res, next) => {
  try {
    const settings = await AppSettings.getGlobalSettings();
    res.json({ settings });
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const { lowMax, mediumMax, highMax } = req.body.riskThresholds || req.body;
    const low = Number(lowMax);
    const medium = Number(mediumMax);
    const high = Number(highMax);

    if (
      Number.isNaN(low) ||
      Number.isNaN(medium) ||
      Number.isNaN(high) ||
      !(low > 0 && low < medium && medium < high && high < 100)
    ) {
      return res.status(400).json({
        message: 'Thresholds must satisfy: 0 < Low Max < Medium Max < High Max < 100.',
      });
    }

    const settings = await AppSettings.getGlobalSettings();
    settings.riskThresholds = {
      lowMax: low,
      mediumMax: medium,
      highMax: high,
      criticalMax: 100,
    };
    settings.updatedBy = req.user._id;
    await settings.save();

    // Reclassify active batches using their latest ML risk score and updated thresholds
    const batchesWithRisk = await Batch.find({
      latestRisk: { $ne: null },
      status: { $in: ['Still in Storage', 'Partially Dispatched'] },
    });

    await Promise.all(
      batchesWithRisk.map((batch) => {
        const { level, action } = resolveRiskClassification(
          batch.latestRisk,
          settings.riskThresholds
        );
        batch.latestRiskLevel = level;
        batch.latestRecommendedAction = action;
        return batch.save();
      })
    );

    res.json({
      settings,
      reclassifiedCount: batchesWithRisk.length,
    });
  } catch (error) {
    next(error);
  }
};
