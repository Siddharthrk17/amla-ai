const mongoose = require('mongoose');

const dispatchRecordSchema = new mongoose.Schema(
  {
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Batch',
      required: true,
      index: true,
    },
    dispatchedQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    dispatchDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      required: true,
      enum: ['Still in Storage', 'Partially Dispatched', 'Dispatched', 'Spoiled'],
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    dispatchedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

dispatchRecordSchema.index({ dispatchDate: -1 });

module.exports = mongoose.model('DispatchRecord', dispatchRecordSchema);
