import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import api, { errorMessage } from '../services/api.js';
import useDebounce from '../hooks/useDebounce.js';
import Avatar from '../components/Avatar.jsx';
import FriendActions from '../components/FriendActions.jsx';

export default function SearchUsers() {
  const [query, setQuery] = useState('');
  const q = useDebounce(query.trim());
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!q) { setResults([]); return; }
    let cancelled = false;
    setLoading(true);
    setError('');
    api.get('/users/search', { params: { q } })
      .then((res) => !cancelled && setResults(res.data.users))
      .catch((err) => !cancelled && setError(errorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [q]);

  const patch = (id) => (change) => setResults((list) => list.map((u) => (u.id === id ? { ...u, ...change } : u)));

  return (
    <div className="page">
      <header className="page-head">
        <h1>Search users</h1>
        <p className="muted">Look people up by name or username.</p>
      </header>

      <div className="search-box">
        <Search size={18} />
        <input autoFocus placeholder="Search by name or username" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {error && <p className="form-error">{error}</p>}
      {loading && <p className="muted">Searching…</p>}
      {!loading && q && !results.length && !error && <div className="empty">No one matches “{q}”.</div>}
      {!q && <div className="empty">Type a name to start searching.</div>}

      <div className="list">
        {results.map((u) => (
          <article key={u.id} className="card row">
            <Link to={`/profile/${u.id}`} className="row-main">
              <Avatar user={u} />
              <div><strong>{u.name}</strong><small>@{u.username}</small></div>
            </Link>
            <FriendActions user={u} onChange={patch(u.id)} />
          </article>
        ))}
      </div>
    </div>
  );
}
