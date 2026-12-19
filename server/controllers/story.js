const Story = require('../models/story');
const HttpError = require('../utils/httpError');
const { parseId, imageUrl, text } = require('../utils/validate');

exports.create = async (req, res) => {
  const caption = text(req.body.caption, 200, 'Caption');
  const image = imageUrl(req.body.imageUrl);
  if (!caption && !image) throw new HttpError(400, 'Add a caption or an image link.');
  await Story.create(req.userId, caption, image);
  res.status(201).json({ ok: true });
};

exports.list = async (req, res) => res.json({ stories: await Story.active(req.userId) });

exports.remove = async (req, res) => {
  await Story.remove(parseId(req.params.id), req.userId);
  res.json({ ok: true });
};
