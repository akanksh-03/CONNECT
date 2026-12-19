const router = require('express').Router();
const h = require('../utils/asyncHandler');
const auth = require('../middleware/auth');
const c = require('../controllers/friend');

router.use(auth);
router.get('/', h(c.listFriends));
router.get('/requests', h(c.listRequests));
router.post('/requests', h(c.sendRequest));
router.put('/requests/:id/accept', h(c.accept));
router.put('/requests/:id/reject', h(c.reject));
router.put('/requests/:id/cancel', h(c.cancel));
router.delete('/:userId', h(c.removeFriend));

module.exports = router;
