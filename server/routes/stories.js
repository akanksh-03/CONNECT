const router = require('express').Router();
const h = require('../utils/asyncHandler');
const auth = require('../middleware/auth');
const c = require('../controllers/story');

router.use(auth);
router.get('/', h(c.list));
router.post('/', h(c.create));
router.delete('/:id', h(c.remove));

module.exports = router;
