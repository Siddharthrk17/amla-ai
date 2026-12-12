const express = require('express');
const router = express.Router();
const predictionController = require('../controllers/predictionController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', predictionController.getPredictions);
router.get('/model-info', predictionController.getModelInfo);
router.post('/predict', predictionController.predictAdHoc);

module.exports = router;
