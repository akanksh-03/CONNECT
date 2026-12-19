import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import api, { errorMessage } from '../services/api.js';
import socket from '../services/socket.js';
import { refreshCounts } from '../services/format.js';
import Avatar from '../components/Avatar.jsx';
import FriendActions from '../components/FriendActions.jsx';

export default function Requests() {
  const [data, setData] = useState({ incoming: [], outgoing: [] });
  const [followReqs, setFollowReqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    Promise.all([api.get('/friends/requests'), api.get('/follows/requests')])
      .then(([f, fo]) => { setData(f.data); setFollowReqs(fo.data.requests); })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    socket.on('friends:changed', load); // new requests arrive without refreshing
    return () => socket.off('friends:changed', load);
  }, [load]);

  const respond = async (userId, action) => {
    try { await api.put(`/follows/requests/${userId}/${action}`); load(); refreshCounts(); }
    catch (err) { setError(errorMessage(err)); }
  };

  const Row = ({ r, status }) => (
    <article className="card row">
      <Link to={`/profile/${r.user_id}`} className="row-main">
        <Avatar user={r} />
        <div><strong>{r.name}</strong><small>@{r.username}</small></div>
      </Link>
      <FriendActions user={{ id: r.user_id, name: r.name, friend_status: status, request_id: r.id }} onChange={load} />
    </article>
  );

  return (
    <div className="page">
      <header className="page-head">
        <h1>Requests</h1>
        <p className="muted">Friend requests and follow requests.</p>
      </header>
      {error && <p className="form-error">{error}</p>}
      {loading ? <p className="muted">Loading…</p> : (
        <>
          <h2 className="section-title">Follow requests ({followReqs.length})</h2>
          {followReqs.length ? (
            <div className="list">
              {followReqs.map((r) => (
                <article key={r.user_id} className="card row">
                  <Link to={`/profile/${r.user_id}`} className="row-main">
                    <Avatar user={r} />
                    <div><strong>{r.name}</strong><small>@{r.username} wants to follow you</small></div>
                  </Link>
                  <div className="actions">
                    <button className="btn btn-primary" onClick={() => respond(r.user_id, 'accept')}><Check size={16} /> Accept</button>
                    <button className="btn btn-ghost" onClick={() => respond(r.user_id, 'decline')}><X size={16} /> Decline</button>
                  </div>
                </article>
              ))}
            </div>
          ) : <div className="empty">No follow requests. They appear here when your account is private.</div>}

          <h2 className="section-title">Friend requests received ({data.incoming.length})</h2>
          {data.incoming.length ? <div className="list">{data.incoming.map((r) => <Row key={r.id} r={r} status="request_received" />)}</div>
            : <div className="empty">No pending friend requests.</div>}

          <h2 className="section-title">Friend requests sent ({data.outgoing.length})</h2>
          {data.outgoing.length ? <div className="list">{data.outgoing.map((r) => <Row key={r.id} r={r} status="request_sent" />)}</div>
            : <div className="empty">You have no requests waiting.</div>}
        </>
      )}
    </div>
  );
}
