import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import api, { errorMessage } from '../services/api.js';
import Avatar from './Avatar.jsx';

// Shows followers / following (url returns { users: [...] }).
export default function UserListModal({ title, url, onClose }) {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(url).then((res) => setUsers(res.data.users)).catch((err) => setError(errorMessage(err)));
  }, [url]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </header>
        {error && <p className="form-error">{error}</p>}
        {!users && !error && <p className="muted">Loading…</p>}
        {users && !users.length && <div className="empty">Nobody here yet.</div>}
        <div className="modal-list">
          {users?.map((u) => (
            <Link key={u.id} to={`/profile/${u.id}`} className="row-main modal-row" onClick={onClose}>
              <Avatar user={u} size={40} />
              <div><strong>{u.name}</strong><small>@{u.username}</small></div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
