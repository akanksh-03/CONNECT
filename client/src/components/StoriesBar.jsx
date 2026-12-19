import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errorMessage } from '../services/api.js';
import { timeAgo } from '../services/format.js';
import Avatar from './Avatar.jsx';

const STORY_MS = 5000;

export default function StoriesBar() {
  const { user: me } = useAuth();
  const [stories, setStories] = useState([]);
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState(null); // { groupIndex, storyIndex }

  const load = useCallback(() => {
    api.get('/stories').then((res) => setStories(res.data.stories)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  // Group the flat list by author, keeping the server order (mine first).
  const groups = useMemo(() => {
    const map = new Map();
    stories.forEach((s) => {
      if (!map.has(s.user_id)) map.set(s.user_id, { user: s, items: [] });
      map.get(s.user_id).items.push(s);
    });
    return [...map.values()];
  }, [stories]);

  return (
    <>
      <div className="stories">
        <button className="story-bubble" onClick={() => setAdding(true)}>
          <span className="story-ring add"><Plus size={22} /></span>
          <small>Add story</small>
        </button>
        {groups.map((g, i) => (
          <button key={g.user.user_id} className="story-bubble" onClick={() => setViewing({ groupIndex: i, storyIndex: 0 })}>
            <span className="story-ring"><Avatar user={g.user} size={54} /></span>
            <small>{g.user.user_id === me.id ? 'Your story' : g.user.name.split(' ')[0]}</small>
          </button>
        ))}
      </div>

      {adding && <AddStory onClose={() => setAdding(false)} onAdded={() => { setAdding(false); load(); }} />}
      {viewing && (
        <StoryViewer
          groups={groups} start={viewing} meId={me.id}
          onClose={() => setViewing(null)} onChanged={load}
        />
      )}
    </>
  );
}

function AddStory({ onClose, onAdded }) {
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await api.post('/stories', { caption, imageUrl }); onAdded(); }
    catch (err) { setError(errorMessage(err)); setBusy(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal card form" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>Add to your story</h2>
        <p className="muted">Stories disappear after 24 hours.</p>
        <label>Caption
          <input maxLength={200} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Say something" autoFocus />
        </label>
        <label>Image link (optional)
          <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..." />
        </label>
        {error && <p className="form-error">{error}</p>}
        <div className="actions">
          <button className="btn btn-primary" disabled={busy || (!caption.trim() && !imageUrl.trim())}>{busy ? 'Sharing…' : 'Share story'}</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

function StoryViewer({ groups, start, meId, onClose, onChanged }) {
  const [pos, setPos] = useState(start);
  const [imgBroken, setImgBroken] = useState(false);
  const group = groups[pos.groupIndex];
  const story = group?.items[pos.storyIndex];

  const next = useCallback(() => {
    setImgBroken(false);
    if (group && pos.storyIndex + 1 < group.items.length) setPos({ ...pos, storyIndex: pos.storyIndex + 1 });
    else if (pos.groupIndex + 1 < groups.length) setPos({ groupIndex: pos.groupIndex + 1, storyIndex: 0 });
    else onClose();
  }, [pos, group, groups, onClose]);

  const prev = () => {
    setImgBroken(false);
    setPos((p) => (p.storyIndex > 0 ? { ...p, storyIndex: p.storyIndex - 1 } : p));
  };

  // Auto-advance after a few seconds.
  useEffect(() => {
    const t = setTimeout(next, STORY_MS);
    return () => clearTimeout(t);
  }, [pos, next]);

  if (!story) return null;

  const remove = async () => {
    try { await api.delete(`/stories/${story.id}`); onChanged(); onClose(); }
    catch (err) { window.alert(errorMessage(err)); }
  };

  return (
    <div className="modal-backdrop story-view" onClick={onClose}>
      <div className="story-card" onClick={(e) => e.stopPropagation()}>
        <div className="story-bars">
          {group.items.map((s, i) => (
            <span key={s.id} className={i < pos.storyIndex ? 'done' : i === pos.storyIndex ? 'active' : ''} />
          ))}
        </div>
        <header className="story-head">
          <Avatar user={story} size={36} />
          <div><strong>{story.name}</strong><small>{timeAgo(story.created_at)}</small></div>
          <span className="spacer" />
          {story.user_id === meId && <button className="icon-btn light" onClick={remove} aria-label="Delete story"><Trash2 size={18} /></button>}
          <button className="icon-btn light" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </header>
        <div className="story-body">
          {story.image_url && !imgBroken && <img src={story.image_url} alt="" onError={() => setImgBroken(true)} />}
          {story.caption && <p className="story-caption">{story.caption}</p>}
          <button className="story-tap left" onClick={prev} aria-label="Previous" />
          <button className="story-tap right" onClick={next} aria-label="Next" />
        </div>
      </div>
    </div>
  );
}
