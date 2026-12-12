const Batch = require('../models/Batch');
const DispatchRecord = require('../models/DispatchRecord');
const { computeDispatchPriority } = require('../utils/batchHelpers');

exports.getDispatchRecommendations = async (req, res, next) => {
  try {
    const activeBatches = await Batch.find({
      status: { $in: ['Still in Storage', 'Partially Dispatched'] },
    });

    const ranked = activeBatches
      .map((batch) => {
        const priority = computeDispatchPriority(batch);
        const remainingQuantity = Number(
          Math.max(0, batch.quantity - (batch.dispatchedQuantity || 0)).toFixed(2)
        );
        return {
          ...batch.toObject(),
          remainingQuantity,
          ...priority,
        };
      })
      .sort((a, b) => {
        if (a.priorityRank !== b.priorityRank) {
          return a.priorityRank - b.priorityRank;
        }
        return b.priorityScore - a.priorityScore;
      });

    res.json({ recommendations: ranked });
  } catch (error) {
    next(error);
  }
};

exports.recordDispatch = async (req, res, next) => {
  try {
    const { batchId, status, dispatchedQuantity, remarks } = req.body;
    if (!batchId || !status) {
      return res.status(400).json({ message: 'batchId and status are required.' });
    }

    const batch = await Batch.findById(batchId);
    if (!batch) {
      return res.status(404).json({ message: 'Batch not found.' });
    }

    const qty = Number(dispatchedQuantity || 0);
    if (status === 'Partially Dispatched') {
      const remaining = batch.quantity - (batch.dispatchedQuantity || 0);
      if (qty <= 0 || qty >= remaining) {
        return res.status(400).json({
          message: `For Partially Dispatched, quantity must be between 0 and remaining (${remaining} ${batch.unit}).`,
        });
      }
      batch.dispatchedQuantity = Number(((batch.dispatchedQuantity || 0) + qty).toFixed(2));
    } else if (status === 'Dispatched') {
      batch.dispatchedQuantity = batch.quantity;
    }

    batch.status = status;
    await batch.save();

    const record = await DispatchRecord.create({
      batchId: batch._id,
      dispatchedQuantity: status === 'Dispatched' ? batch.quantity : qty,
      dispatchDate: new Date(),
      status,
      remarks: remarks || '',
      dispatchedBy: req.user._id,
    });

    res.status(201).json({
      record,
      batch,
    });
  } catch (error) {
    next(error);
  }
};

exports.getDispatchHistory = async (req, res, next) => {
  try {
    const history = await DispatchRecord.find()
      .sort({ dispatchDate: -1 })
      .limit(50)
      .populate('batchId', 'batchId productName category unit quantity')
      .populate('dispatchedBy', 'name role');

    res.json({ history });
  } catch (error) {
    next(error);
  }
};
