const Post = require('../models/post');
const Follow = require('../models/follow');
const HttpError = require('../utils/httpError');
const { parseId, imageUrl, text } = require('../utils/validate');

// Posts, likes and comments follow the author's privacy setting.
async function assertCanSee(me, postId) {
  const authorId = await Post.authorOf(postId);
  if (!(await Follow.canView(me, authorId))) throw new HttpError(403, 'This account is private.');
}

const page = (posts) => ({ posts, hasMore: posts.length === Post.PAGE });
const beforeId = (req) => (req.query.before ? parseId(req.query.before) : null);

exports.create = async (req, res) => {
  const content = text(req.body.content, 1000, 'Post');
  const image = imageUrl(req.body.imageUrl);
  if (!content && !image) throw new HttpError(400, 'Write something or add an image link.');
  res.status(201).json({ post: await Post.create(req.userId, content, image) });
};

exports.feed = async (req, res) => {
  const scope = req.query.scope === 'explore' ? 'explore' : 'following';
  res.json(page(await Post.feed(req.userId, scope, beforeId(req))));
};

exports.byUser = async (req, res) => {
  const userId = parseId(req.params.userId);
  if (!(await Follow.canView(req.userId, userId))) return res.json({ locked: true, posts: [], hasMore: false });
  res.json(page(await Post.byUser(req.userId, userId, beforeId(req))));
};

exports.remove = async (req, res) => {
  await Post.remove(parseId(req.params.id), req.userId);
  res.json({ ok: true });
};

exports.like = async (req, res) => {
  const id = parseId(req.params.id);
  await assertCanSee(req.userId, id);
  res.json(await Post.toggleLike(id, req.userId));
};

exports.comments = async (req, res) => {
  const id = parseId(req.params.id);
  await assertCanSee(req.userId, id);
  res.json({ comments: await Post.comments(id) });
};

exports.addComment = async (req, res) => {
  const id = parseId(req.params.id);
  await assertCanSee(req.userId, id);
  const content = text(req.body.content, 500, 'Comment');
  if (!content) throw new HttpError(400, 'Comment cannot be empty.');
  res.status(201).json({ comment: await Post.addComment(id, req.userId, content) });
};

exports.removeComment = async (req, res) => {
  await Post.removeComment(parseId(req.params.commentId), req.userId);
  res.json({ ok: true });
};
