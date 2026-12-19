const router = require('express').Router();
const h = require('../utils/asyncHandler');
const auth = require('../middleware/auth');
const c = require('../controllers/post');

router.use(auth);
router.post('/', h(c.create));
router.get('/feed', h(c.feed));
router.get('/user/:userId', h(c.byUser));
router.delete('/comments/:commentId', h(c.removeComment));
router.delete('/:id', h(c.remove));
router.post('/:id/like', h(c.like));
router.get('/:id/comments', h(c.comments));
router.post('/:id/comments', h(c.addComment));

module.exports = router;
