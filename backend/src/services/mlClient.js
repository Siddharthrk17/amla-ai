const axios = require('axios');
const AppSettings = require('../models/AppSettings');

const ML_BASE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';

const mlHttp = axios.create({
  baseURL: ML_BASE_URL,
  timeout: 15000,
});

async function callPredictionService(payload) {
  const settings = await AppSettings.getGlobalSettings();
  const thresholds = {
    lowMax: settings.riskThresholds.lowMax,
    mediumMax: settings.riskThresholds.mediumMax,
    highMax: settings.riskThresholds.highMax,
  };

  try {
    const response = await mlHttp.post('/predict', {
      ...payload,
      thresholds,
    });
    return response.data;
  } catch (error) {
    if (error.response) {
      const detail = error.response.data?.detail || 'ML service rejected prediction payload.';
      const err = new Error(detail);
      err.statusCode = error.response.status;
      throw err;
    }
    const err = new Error(
      'Unable to reach Python ML Prediction Service. Ensure FastAPI is running on ' + ML_BASE_URL
    );
    err.statusCode = 503;
    throw err;
  }
}

async function fetchModelInfo() {
  try {
    const response = await mlHttp.get('/model-info');
    return response.data;
  } catch (error) {
    const err = new Error('Unable to reach Python ML Service for model info.');
    err.statusCode = 503;
    throw err;
  }
}

module.exports = {
  callPredictionService,
  fetchModelInfo,
};
