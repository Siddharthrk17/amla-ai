const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('Admin'));

router.get('/', authController.getUsers);
router.post('/', authController.createUser);
router.patch('/:id', authController.updateUser);
router.delete('/:id', authController.deleteUser);

module.exports = router;
