const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', protect, settingsController.getSettings);
router.put('/', protect, authorizeRoles('Admin'), settingsController.updateSettings);

module.exports = router;
