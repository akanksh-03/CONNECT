import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Clock, MessageCircle, UserMinus, UserPlus, X } from 'lucide-react';
import api, { errorMessage } from '../services/api.js';
import { refreshCounts } from '../services/format.js';

// Shows the right buttons for the relationship between me and `user`.
// `user` needs: id, friend_status, request_id.  onChange receives the new { friend_status, request_id }.
export default function FriendActions({ user, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      const res = await fn();
      onChange?.(res.data);
      refreshCounts();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const { friend_status: status, request_id: requestId } = user;
  if (status === 'self') return null;

  return (
    <div className="actions">
      {status === 'none' && (
        <button className="btn btn-primary" disabled={busy} onClick={() => run(() => api.post('/friends/requests', { receiverId: user.id }))}>
          <UserPlus size={16} /> Add friend
        </button>
      )}
      {status === 'request_sent' && (
        <button className="btn btn-ghost" disabled={busy} onClick={() => run(() => api.put(`/friends/requests/${requestId}/cancel`))}>
          <Clock size={16} /> Cancel request
        </button>
      )}
      {status === 'request_received' && (
        <>
          <button className="btn btn-primary" disabled={busy} onClick={() => run(() => api.put(`/friends/requests/${requestId}/accept`))}>
            <Check size={16} /> Accept
          </button>
          <button className="btn btn-ghost" disabled={busy} onClick={() => run(() => api.put(`/friends/requests/${requestId}/reject`))}>
            <X size={16} /> Decline
          </button>
        </>
      )}
      {status === 'friends' && (
        <>
          <Link className="btn btn-primary" to={`/messages/${user.id}`}><MessageCircle size={16} /> Message</Link>
          <button
            className="btn btn-danger" disabled={busy}
            onClick={() => window.confirm(`Remove ${user.name} from your friends?`) && run(() => api.delete(`/friends/${user.id}`))}
          >
            <UserMinus size={16} /> Remove
          </button>
        </>
      )}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
