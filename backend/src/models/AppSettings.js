const mongoose = require('mongoose');

const appSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    riskThresholds: {
      lowMax: { type: Number, default: 30, min: 1, max: 98 },
      mediumMax: { type: Number, default: 60, min: 2, max: 99 },
      highMax: { type: Number, default: 80, min: 3, max: 99.5 },
      criticalMax: { type: Number, default: 100 },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

appSettingsSchema.statics.getGlobalSettings = async function getGlobalSettings() {
  let settings = await this.findOne({ key: 'global' });
  if (!settings) {
    settings = await this.create({ key: 'global' });
  }
  return settings;
};

module.exports = mongoose.model('AppSettings', appSettingsSchema);
