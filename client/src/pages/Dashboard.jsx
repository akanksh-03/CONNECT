import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../services/api.js';
import PostCard from '../components/PostCard.jsx';
import PostComposer from '../components/PostComposer.jsx';
import StoriesBar from '../components/StoriesBar.jsx';

export default function Dashboard() {
  const [scope, setScope] = useState('following');
  const [posts, setPosts] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (before) => {
    try {
      const res = await api.get('/posts/feed', { params: { scope, before } });
      setPosts((prev) => (before ? [...prev, ...res.data.posts] : res.data.posts));
      setHasMore(res.data.hasMore);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => { setLoading(true); setError(''); load(); }, [load]);

  return (
    <div className="page">
      <StoriesBar />
      <PostComposer onPosted={(p) => setPosts((prev) => [p, ...prev])} />

      <div className="tabs">
        <button className={`tab ${scope === 'following' ? 'active' : ''}`} onClick={() => setScope('following')}>Following</button>
        <button className={`tab ${scope === 'explore' ? 'active' : ''}`} onClick={() => setScope('explore')}>Explore</button>
      </div>

      {error && <p className="form-error">{error}</p>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && !posts.length && !error && (
        <div className="empty">
          {scope === 'following'
            ? 'Nothing here yet. Follow people from Search users, or check Explore.'
            : 'No public posts yet. Be the first to post!'}
        </div>
      )}

      <div className="list">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} onDelete={(id) => setPosts((prev) => prev.filter((x) => x.id !== id))} />
        ))}
      </div>
      {hasMore && <button className="btn btn-ghost" onClick={() => load(posts[posts.length - 1].id)}>Load more</button>}
    </div>
  );
}
