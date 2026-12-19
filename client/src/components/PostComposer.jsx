import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errorMessage } from '../services/api.js';
import Avatar from './Avatar.jsx';

export default function PostComposer({ onPosted }) {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [showImage, setShowImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.post('/posts', { content, imageUrl });
      onPosted(res.data.post);
      setContent(''); setImageUrl(''); setShowImage(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card composer-card" onSubmit={submit}>
      <div className="composer-top">
        <Avatar user={user} size={40} />
        <textarea rows={2} maxLength={1000} placeholder={`What's on your mind, ${user.name.split(' ')[0]}?`}
          value={content} onChange={(e) => setContent(e.target.value)} />
      </div>
      {showImage && (
        <input placeholder="Image link (https://...)" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
      )}
      {error && <p className="form-error">{error}</p>}
      <div className="actions composer-actions">
        <button type="button" className="btn btn-ghost" onClick={() => setShowImage((v) => !v)}><ImageIcon size={16} /> Photo</button>
        <button className="btn btn-primary" disabled={busy || (!content.trim() && !imageUrl.trim())}>{busy ? 'Posting…' : 'Post'}</button>
      </div>
    </form>
  );
}
