import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errorMessage } from '../services/api.js';
import { timeAgo } from '../services/format.js';
import Avatar from './Avatar.jsx';

export default function PostCard({ post, onDelete }) {
  const { user: me } = useAuth();
  const [liked, setLiked] = useState(post.liked_by_me);
  const [likes, setLikes] = useState(post.like_count);
  const [commentCount, setCommentCount] = useState(post.comment_count);
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [imgBroken, setImgBroken] = useState(false);

  const toggleLike = async () => {
    try {
      const res = await api.post(`/posts/${post.id}/like`);
      setLiked(res.data.liked);
      setLikes(res.data.like_count);
    } catch (err) { setError(errorMessage(err)); }
  };

  const toggleComments = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      try { setComments((await api.get(`/posts/${post.id}/comments`)).data.comments); }
      catch (err) { setError(errorMessage(err)); }
    }
  };

  const addComment = async (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    setError('');
    try {
      const res = await api.post(`/posts/${post.id}/comments`, { content });
      setComments((c) => [...c, res.data.comment]);
      setCommentCount((n) => n + 1);
      setText('');
    } catch (err) { setError(errorMessage(err)); }
  };

  const removeComment = async (id) => {
    try {
      await api.delete(`/posts/comments/${id}`);
      setComments((c) => c.filter((x) => x.id !== id));
      setCommentCount((n) => n - 1);
    } catch (err) { setError(errorMessage(err)); }
  };

  const removePost = async () => {
    if (!window.confirm('Delete this post?')) return;
    try { await api.delete(`/posts/${post.id}`); onDelete?.(post.id); }
    catch (err) { setError(errorMessage(err)); }
  };

  return (
    <article className="card post">
      <header className="post-head">
        <Link to={`/profile/${post.user_id}`} className="row-main">
          <Avatar user={post} size={40} />
          <div><strong>{post.name}</strong><small>@{post.username} · {timeAgo(post.created_at)}</small></div>
        </Link>
        {post.user_id === me.id && (
          <button className="icon-btn" onClick={removePost} aria-label="Delete post"><Trash2 size={18} /></button>
        )}
      </header>

      {post.content && <p className="post-text">{post.content}</p>}
      {post.image_url && !imgBroken && (
        <img className="post-image" src={post.image_url} alt="" onError={() => setImgBroken(true)} />
      )}

      <footer className="post-actions">
        <button className={`pill ${liked ? 'liked' : ''}`} onClick={toggleLike} aria-pressed={liked}>
          <Heart size={18} fill={liked ? 'currentColor' : 'none'} /> {likes}
        </button>
        <button className="pill" onClick={toggleComments}><MessageCircle size={18} /> {commentCount}</button>
      </footer>

      {error && <p className="field-error">{error}</p>}

      {open && (
        <div className="comments">
          {comments.map((c) => (
            <div key={c.id} className="comment">
              <Avatar user={c} size={30} />
              <div className="comment-body">
                <Link to={`/profile/${c.user_id}`}><strong>{c.name}</strong></Link> <small>{timeAgo(c.created_at)}</small>
                <p>{c.content}</p>
              </div>
              {(c.user_id === me.id || post.user_id === me.id) && (
                <button className="icon-btn" onClick={() => removeComment(c.id)} aria-label="Delete comment"><Trash2 size={15} /></button>
              )}
            </div>
          ))}
          {!comments.length && <small>No comments yet.</small>}
          <form className="composer inline" onSubmit={addComment}>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Write a comment" />
            <button className="btn btn-primary" disabled={!text.trim()}>Post</button>
          </form>
        </div>
      )}
    </article>
  );
}
