const router = require('express').Router();
const h = require('../utils/asyncHandler');
const auth = require('../middleware/auth');
const c = require('../controllers/message');

router.use(auth);
router.get('/conversations', h(c.conversations));
router.get('/:friendId', h(c.history));

module.exports = router;
