const router = require('express').Router();
const h = require('../utils/asyncHandler');
const auth = require('../middleware/auth');
const c = require('../controllers/auth');

router.post('/register', h(c.register));
router.post('/login', h(c.login));
router.post('/logout', c.logout);
router.get('/me', auth, h(c.me));

module.exports = router;
