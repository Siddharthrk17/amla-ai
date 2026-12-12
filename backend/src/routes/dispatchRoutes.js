const express = require('express');
const router = express.Router();
const dispatchController = require('../controllers/dispatchController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/recommendations', dispatchController.getDispatchRecommendations);
router.get('/history', dispatchController.getDispatchHistory);
router.post('/', dispatchController.recordDispatch);

module.exports = router;
