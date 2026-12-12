const crypto = require('crypto');

function generateBatchId() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `AML-${yyyy}${mm}${dd}-${suffix}`;
}

function computeBatchDurations(arrivalDate, expiryDate) {
  const arrival = new Date(arrivalDate);
  const expiry = new Date(expiryDate);
  const now = new Date();

  const msPerDay = 1000 * 60 * 60 * 24;
  const rawStorageDays = Math.max(0, (now.getTime() - arrival.getTime()) / msPerDay);
  const rawInitialShelfLife = Math.max(1, (expiry.getTime() - arrival.getTime()) / msPerDay);

  return {
    storageDuration: Number(rawStorageDays.toFixed(1)),
    initialShelfLife: Number(rawInitialShelfLife.toFixed(1)),
  };
}

function computeDispatchPriority(batch) {
  const risk = batch.latestRisk ?? 25;
  const shelfLife = batch.latestRemainingShelfLife ?? 5;
  const daysUntilExpiry = Math.max(
    0,
    (new Date(batch.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  // Higher score = dispatch sooner
  const expiryUrgency = Math.max(0, 100 - daysUntilExpiry * 10);
  const shelfUrgency = Math.max(0, 100 - shelfLife * 12);
  const priorityScore = Number((risk * 0.55 + shelfUrgency * 0.25 + expiryUrgency * 0.2).toFixed(1));

  const riskLevel = batch.latestRiskLevel || 'Low';
  let priorityRank = 4;
  let priorityLabel = 'Low – Normal dispatch schedule';

  if (riskLevel === 'Critical' || daysUntilExpiry <= 1 || shelfLife <= 1) {
    priorityRank = 1;
    priorityLabel = 'Critical – Dispatch immediately';
  } else if (riskLevel === 'High' || daysUntilExpiry <= 2.5 || shelfLife <= 2.5) {
    priorityRank = 2;
    priorityLabel = 'High – Dispatch next';
  } else if (riskLevel === 'Medium' || daysUntilExpiry <= 5) {
    priorityRank = 3;
    priorityLabel = 'Medium – Plan dispatch soon';
  }

  return {
    priorityRank,
    priorityLabel,
    priorityScore,
    daysUntilExpiry: Number(daysUntilExpiry.toFixed(1)),
  };
}

module.exports = {
  generateBatchId,
  computeBatchDurations,
  computeDispatchPriority,
};
