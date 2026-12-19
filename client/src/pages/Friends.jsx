import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import api, { errorMessage } from '../services/api.js';
import socket from '../services/socket.js';
import useDebounce from '../hooks/useDebounce.js';
import Avatar from '../components/Avatar.jsx';
import FriendActions from '../components/FriendActions.jsx';

export default function Friends() {
  const [query, setQuery] = useState('');
  const q = useDebounce(query.trim());
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/friends', { params: { q } })
      .then((res) => setFriends(res.data.friends))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [q]);

  useEffect(() => {
    load();
    socket.on('friends:changed', load);
    return () => socket.off('friends:changed', load);
  }, [load]);

  return (
    <div className="page">
      <header className="page-head">
        <h1>Friends</h1>
        <p className="muted">{friends.length} {friends.length === 1 ? 'friend' : 'friends'}{q ? ' found' : ''}</p>
      </header>

      <div className="search-box">
        <Search size={18} />
        <input placeholder="Search your friends" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {error && <p className="form-error">{error}</p>}
      {!loading && !friends.length && (
        <div className="empty">
          {q ? `No friends match “${q}”.` : <>No friends yet. <Link to="/search">Find people to add.</Link></>}
        </div>
      )}

      <div className="list">
        {friends.map((f) => (
          <article key={f.id} className="card row">
            <Link to={`/profile/${f.id}`} className="row-main">
              <Avatar user={f} />
              <div><strong>{f.name}</strong><small>@{f.username}</small></div>
            </Link>
            <FriendActions user={{ ...f, friend_status: 'friends' }} onChange={load} />
          </article>
        ))}
      </div>
    </div>
  );
}
