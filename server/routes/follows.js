const router = require('express').Router();
const h = require('../utils/asyncHandler');
const auth = require('../middleware/auth');
const c = require('../controllers/follow');

router.use(auth);
router.post('/', h(c.follow));
router.get('/requests', h(c.requests));
router.put('/requests/:userId/accept', h(c.respond(true)));
router.put('/requests/:userId/decline', h(c.respond(false)));
router.delete('/followers/:userId', h(c.removeFollower));
router.get('/:userId/followers', h(c.list('followers')));
router.get('/:userId/following', h(c.list('following')));
router.delete('/:userId', h(c.unfollow));

module.exports = router;
