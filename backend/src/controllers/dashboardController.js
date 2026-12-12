const Batch = require('../models/Batch');
const Prediction = require('../models/Prediction');
const { computeDispatchPriority } = require('../utils/batchHelpers');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const activeStatuses = ['Still in Storage', 'Partially Dispatched'];

    const [activeBatches, recentBatches, trendAgg] = await Promise.all([
      Batch.find({ status: { $in: activeStatuses } }),
      Batch.find().sort({ createdAt: -1 }).limit(5),
      Prediction.aggregate([
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$predictedAt' },
            },
            avgRisk: { $avg: '$spoilageRisk' },
            highOrCriticalCount: {
              $sum: {
                $cond: [{ $in: ['$riskLevel', ['High', 'Critical']] }, 1, 0],
              },
            },
            totalPredictions: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 14 },
      ]),
    ]);

    const totalActiveBatches = activeBatches.length;
    const totalFoodQuantity = Number(
      activeBatches
        .reduce((sum, b) => sum + Math.max(0, b.quantity - (b.dispatchedQuantity || 0)), 0)
        .toFixed(1)
    );

    const riskCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    const categoryMap = {};

    activeBatches.forEach((b) => {
      const level = b.latestRiskLevel || 'Low';
      if (riskCounts[level] !== undefined) {
        riskCounts[level] += 1;
      }
      if (!categoryMap[b.category]) {
        categoryMap[b.category] = { category: b.category, count: 0, quantity: 0 };
      }
      categoryMap[b.category].count += 1;
      categoryMap[b.category].quantity = Number(
        (categoryMap[b.category].quantity + Math.max(0, b.quantity - (b.dispatchedQuantity || 0))).toFixed(1)
      );
    });

    const immediateDispatchCount = activeBatches.filter(
      (b) => b.latestRiskLevel === 'Critical' || (b.latestRemainingShelfLife !== null && b.latestRemainingShelfLife <= 1.5)
    ).length;

    const riskDistribution = [
      { name: 'Low', value: riskCounts.Low },
      { name: 'Medium', value: riskCounts.Medium },
      { name: 'High', value: riskCounts.High },
      { name: 'Critical', value: riskCounts.Critical },
    ];

    const categoryDistribution = Object.values(categoryMap).sort((a, b) => b.count - a.count);

    const batchShelfLifeChart = [...activeBatches]
      .sort((a, b) => (a.latestRemainingShelfLife ?? 99) - (b.latestRemainingShelfLife ?? 99))
      .slice(0, 10)
      .map((b) => ({
        batchId: b.batchId,
        productName: b.productName,
        remainingShelfLife: b.latestRemainingShelfLife ?? 0,
        spoilageRisk: b.latestRisk ?? 0,
      }));

    const historicalSpoilageTrends = trendAgg.map((t) => ({
      date: t._id,
      avgRisk: Number(t.avgRisk.toFixed(1)),
      highOrCriticalCount: t.highOrCriticalCount,
      totalPredictions: t.totalPredictions,
    }));

    const highestRiskBatches = [...activeBatches]
      .sort((a, b) => (b.latestRisk ?? 0) - (a.latestRisk ?? 0))
      .slice(0, 5);

    const upcomingExpiryBatches = [...activeBatches]
      .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate))
      .slice(0, 5);

    const recommendedDispatchList = activeBatches
      .map((b) => ({
        ...b.toObject(),
        ...computeDispatchPriority(b),
      }))
      .sort((a, b) =>
        a.priorityRank !== b.priorityRank
          ? a.priorityRank - b.priorityRank
          : b.priorityScore - a.priorityScore
      )
      .slice(0, 5);

    res.json({
      summary: {
        totalActiveBatches,
        totalFoodQuantity,
        highRiskBatches: riskCounts.High + riskCounts.Critical,
        criticalRiskBatches: riskCounts.Critical,
        mediumRiskBatches: riskCounts.Medium,
        lowRiskBatches: riskCounts.Low,
        immediateDispatchBatches: immediateDispatchCount,
      },
      charts: {
        riskDistribution,
        categoryDistribution,
        batchShelfLifeChart,
        historicalSpoilageTrends,
      },
      lists: {
        recentBatches,
        highestRiskBatches,
        upcomingExpiryBatches,
        recommendedDispatchList,
      },
    });
  } catch (error) {
    next(error);
  }
};
