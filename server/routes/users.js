const router = require('express').Router();
const h = require('../utils/asyncHandler');
const auth = require('../middleware/auth');
const c = require('../controllers/user');

router.use(auth);
router.get('/search', h(c.search));
router.put('/me', h(c.updateMe));
router.get('/:id', h(c.getProfile));

module.exports = router;
