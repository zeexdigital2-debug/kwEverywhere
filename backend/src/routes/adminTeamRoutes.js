const express = require('express');
const router = express.Router();
const adminAuthMiddleware = require('../middleware/adminAuthMiddleware');
const { requireFullAccess } = adminAuthMiddleware;
const adminTeamController = require('../controllers/adminTeamController');

router.use(adminAuthMiddleware);
router.use(requireFullAccess);

router.get('/', adminTeamController.listTeamUsers);
router.post('/', adminTeamController.createTeamUser);
router.put('/:id', adminTeamController.updateTeamUser);
router.post('/:id/reset-password', adminTeamController.resetTeamUserPassword);
router.delete('/:id', adminTeamController.deleteTeamUser);

module.exports = router;
