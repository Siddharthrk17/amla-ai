const Batch = require('../models/Batch');
const EnvironmentalReading = require('../models/EnvironmentalReading');
const DispatchRecord = require('../models/DispatchRecord');

exports.getReports = async (req, res, next) => {
  try {
    const [allBatches, readingTrends, dispatchRecords] = await Promise.all([
      Batch.find().sort({ createdAt: -1 }),
      EnvironmentalReading.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$recordedAt' } },
            avgTemperature: { $avg: '$temperature' },
            avgHumidity: { $avg: '$humidity' },
            readingsCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
      ]),
      DispatchRecord.find().sort({ dispatchDate: -1 }),
    ]);

    const totalBatchesProcessed = allBatches.length;
    const spoiledBatches = allBatches.filter((b) => b.status === 'Spoiled');
    const spoiledBatchCount = spoiledBatches.length;
    const totalQuantitySpoiled = Number(
      spoiledBatches.reduce((sum, b) => sum + (b.quantity - (b.dispatchedQuantity || 0)), 0).toFixed(2)
    );
    const highRiskBatchCount = allBatches.filter((b) =>
      ['High', 'Critical'].includes(b.latestRiskLevel)
    ).length;

    // Category-wise risk breakdown
    const catRiskMap = {};
    allBatches.forEach((b) => {
      if (!catRiskMap[b.category]) {
        catRiskMap[b.category] = {
          category: b.category,
          totalBatches: 0,
          avgRiskSum: 0,
          riskSamples: 0,
          spoiledCount: 0,
          highRiskCount: 0,
        };
      }
      const entry = catRiskMap[b.category];
      entry.totalBatches += 1;
      if (b.latestRisk !== null && b.latestRisk !== undefined) {
        entry.avgRiskSum += b.latestRisk;
        entry.riskSamples += 1;
      }
      if (b.status === 'Spoiled') entry.spoiledCount += 1;
      if (['High', 'Critical'].includes(b.latestRiskLevel)) entry.highRiskCount += 1;
    });

    const categoryWiseRisk = Object.values(catRiskMap).map((c) => ({
      category: c.category,
      totalBatches: c.totalBatches,
      avgRisk: c.riskSamples ? Number((c.avgRiskSum / c.riskSamples).toFixed(1)) : 0,
      spoiledCount: c.spoiledCount,
      highRiskCount: c.highRiskCount,
    }));

    // Monthly spoilage trends
    const monthlyMap = {};
    allBatches.forEach((b) => {
      const d = new Date(b.createdAt);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = {
          month: monthKey,
          totalBatches: 0,
          spoiledBatches: 0,
          dispatchedBatches: 0,
          avgRiskSum: 0,
          riskCount: 0,
        };
      }
      monthlyMap[monthKey].totalBatches += 1;
      if (b.status === 'Spoiled') monthlyMap[monthKey].spoiledBatches += 1;
      if (['Dispatched', 'Partially Dispatched'].includes(b.status)) {
        monthlyMap[monthKey].dispatchedBatches += 1;
      }
      if (b.latestRisk !== null && b.latestRisk !== undefined) {
        monthlyMap[monthKey].avgRiskSum += b.latestRisk;
        monthlyMap[monthKey].riskCount += 1;
      }
    });

    const monthlySpoilageTrends = Object.values(monthlyMap)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((m) => ({
        month: m.month,
        totalBatches: m.totalBatches,
        spoiledBatches: m.spoiledBatches,
        dispatchedBatches: m.dispatchedBatches,
        avgRisk: m.riskCount ? Number((m.avgRiskSum / m.riskCount).toFixed(1)) : 0,
      }));

    // Storage condition trends
    const storageConditionTrends = readingTrends.map((r) => ({
      date: r._id,
      avgTemperature: Number(r.avgTemperature.toFixed(1)),
      avgHumidity: Number(r.avgHumidity.toFixed(1)),
      readingsCount: r.readingsCount,
    }));

    // Dispatch performance
    const dispatchedCount = allBatches.filter((b) => b.status === 'Dispatched').length;
    const partialCount = allBatches.filter((b) => b.status === 'Partially Dispatched').length;
    const inStorageCount = allBatches.filter((b) => b.status === 'Still in Storage').length;
    const closedCount = dispatchedCount + spoiledBatchCount;
    const dispatchSuccessRate = closedCount
      ? Number(((dispatchedCount / closedCount) * 100).toFixed(1))
      : 100;

    res.json({
      kpis: {
        totalBatchesProcessed,
        spoiledBatchCount,
        totalQuantitySpoiled,
        highRiskBatchCount,
      },
      categoryWiseRisk,
      monthlySpoilageTrends,
      storageConditionTrends,
      dispatchPerformance: {
        dispatchedCount,
        partialCount,
        inStorageCount,
        spoiledCount: spoiledBatchCount,
        totalDispatchEvents: dispatchRecords.length,
        dispatchSuccessRate,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.exportReportsCsv = async (req, res, next) => {
  try {
    const batches = await Batch.find().sort({ createdAt: -1 });
    const headers = [
      'Batch ID',
      'Product Name',
      'Category',
      'Quantity',
      'Dispatched Quantity',
      'Unit',
      'Supplier',
      'Arrival Date',
      'Expiry Date',
      'Storage Temp (C)',
      'Humidity (%)',
      'Transport Duration (hrs)',
      'Storage Location',
      'Status',
      'Spoilage Risk (%)',
      'Risk Level',
      'Remaining Shelf Life (days)',
      'Recommended Action',
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = batches.map((b) =>
      [
        b.batchId,
        b.productName,
        b.category,
        b.quantity,
        b.dispatchedQuantity || 0,
        b.unit,
        b.supplier,
        new Date(b.arrivalDate).toISOString().split('T')[0],
        new Date(b.expiryDate).toISOString().split('T')[0],
        b.storageTemperature,
        b.humidity,
        b.transportationDuration,
        b.storageLocation,
        b.status,
        b.latestRisk ?? '',
        b.latestRiskLevel ?? '',
        b.latestRemainingShelfLife ?? '',
        b.latestRecommendedAction ?? '',
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="amla-ai-inventory-report.csv"');
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
};
