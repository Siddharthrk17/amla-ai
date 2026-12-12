const express = require('express');
const router = express.Router();
const batchController = require('../controllers/batchController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', batchController.getBatches);
router.post('/', batchController.createBatch);
router.get('/:id', batchController.getBatchById);
router.put('/:id', batchController.updateBatch);
router.delete('/:id', batchController.deleteBatch);
router.post('/:id/readings', batchController.addEnvironmentalReading);
router.post('/:id/predict', batchController.runBatchPrediction);

module.exports = router;
