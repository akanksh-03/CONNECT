import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, Lock, Mail, Pencil, UserCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errorMessage, fieldErrors } from '../services/api.js';
import Avatar from '../components/Avatar.jsx';
import FriendActions from '../components/FriendActions.jsx';
import PostCard from '../components/PostCard.jsx';
import UserListModal from '../components/UserListModal.jsx';

export default function Profile() {
  const { id } = useParams();
  const { user: me, setUser } = useAuth();
  const targetId = id ? Number(id) : me.id;
  const isOwn = targetId === me.id;

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [modal, setModal] = useState(null); // 'followers' | 'following'
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/users/${targetId}`);
      setProfile(res.data.user);
      if (res.data.user.can_view) {
        const p = await api.get(`/posts/user/${targetId}`);
        setPosts(p.data.posts);
      } else {
        setPosts([]);
      }
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [targetId]);

  useEffect(() => {
    setProfile(null); setPosts([]); setError(''); setEditing(false); setSaved(false);
    load();
  }, [load]);

  const followAction = async () => {
    setBusy(true);
    try {
      if (profile.follow_status === 'none') await api.post('/follows', { userId: targetId });
      else await api.delete(`/follows/${targetId}`); // unfollow or cancel request
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const startEdit = () => {
    setForm({ name: me.name, username: me.username, bio: me.bio || '', avatar_url: me.avatar_url || '', is_private: !!me.is_private });
    setErrors({}); setSaved(false); setEditing(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setErrors({}); setError('');
    try {
      const res = await api.put('/users/me', form);
      setUser(res.data.user);
      setEditing(false); setSaved(true);
      await load();
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (error && !profile) return <div className="page"><div className="empty">{error}</div></div>;
  if (!profile) return <div className="page"><p className="muted">Loading…</p></div>;

  const shown = isOwn ? { ...profile, ...me } : profile;
  const joined = new Date(shown.created_at).toLocaleDateString([], { month: 'long', year: 'numeric' });
  const bind = (key) => ({ value: form[key] ?? '', onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const followLabel = { none: shown.is_private ? 'Request to follow' : 'Follow', requested: 'Requested', following: 'Following' }[profile.follow_status];

  return (
    <div className="page">
      <section className="card profile-head">
        <Avatar user={shown} size={96} />
        <div className="profile-info">
          <h1>{shown.name} {!!shown.is_private && <Lock size={18} className="muted" aria-label="Private account" />}</h1>
          <p className="muted">@{shown.username}{profile.follows_me && <span className="tag">Follows you</span>}</p>
          <p>{shown.bio || (isOwn ? 'Add a short bio so people know who you are.' : 'No bio yet.')}</p>
          <div className="stats">
            <span><strong>{profile.post_count}</strong> posts</span>
            <button className="stat-link" onClick={() => setModal('followers')}><strong>{profile.followers_count}</strong> followers</button>
            <button className="stat-link" onClick={() => setModal('following')}><strong>{profile.following_count}</strong> following</button>
          </div>
        </div>
        {isOwn && !editing && <button className="btn btn-ghost" onClick={startEdit}><Pencil size={16} /> Edit profile</button>}
        {!isOwn && (
          <div className="actions">
            <button className={`btn ${profile.follow_status === 'none' ? 'btn-primary' : 'btn-ghost'}`} disabled={busy} onClick={followAction}>
              {profile.follow_status === 'following' ? <UserCheck size={16} /> : <UserPlus size={16} />} {followLabel}
            </button>
            <FriendActions user={profile} onChange={() => load()} />
          </div>
        )}
      </section>

      {!isOwn && (
        <p className="muted mutual">
          {profile.mutual_count > 0
            ? <>
                <strong>{profile.mutual_count}</strong> mutual {profile.mutual_count === 1 ? 'friend' : 'friends'}:{' '}
                {profile.mutual_friends.map((f, i) => (
                  <span key={f.id}>{i > 0 && ', '}<Link to={`/profile/${f.id}`}>{f.name}</Link></span>
                ))}
                {profile.mutual_count > profile.mutual_friends.length && ' and more'}
              </>
            : 'No mutual friends yet.'}
        </p>
      )}

      {saved && <p className="notice">Profile saved.</p>}
      {error && <p className="form-error">{error}</p>}

      {isOwn && editing && (
        <form className="card form" onSubmit={save} noValidate>
          <h2>Edit profile</h2>
          <label>Full name
            <input {...bind('name')} />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </label>
          <label>Username
            <input {...bind('username')} />
            {errors.username && <span className="field-error">{errors.username}</span>}
          </label>
          <label>Bio <small className="muted">{(form.bio || '').length}/160</small>
            <textarea rows={3} maxLength={160} {...bind('bio')} />
            {errors.bio && <span className="field-error">{errors.bio}</span>}
          </label>
          <label>Profile picture link
            <input placeholder="https://example.com/me.jpg" {...bind('avatar_url')} />
            {errors.avatar_url && <span className="field-error">{errors.avatar_url}</span>}
          </label>
          <label className="check">
            <input type="checkbox" checked={!!form.is_private} onChange={(e) => setForm({ ...form, is_private: e.target.checked })} />
            <span>Private account <small className="muted">Only approved followers can see your posts and stories.</small></span>
          </label>
          <div className="actions">
            <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      )}

      {isOwn && (
        <section className="card">
          <h2>Account</h2>
          <ul className="info-list">
            <li><Mail size={18} /><span>{me.email}</span></li>
            <li><CalendarDays size={18} /><span>Member since {joined}</span></li>
          </ul>
        </section>
      )}

      <h2 className="section-title">Posts</h2>
      {!profile.can_view ? (
        <div className="empty"><Lock size={20} /><br />This account is private. Follow to see their posts.</div>
      ) : posts.length ? (
        <div className="list">
          {posts.map((p) => <PostCard key={p.id} post={p} onDelete={(pid) => setPosts((l) => l.filter((x) => x.id !== pid))} />)}
        </div>
      ) : <div className="empty">No posts yet.</div>}

      {modal && (
        <UserListModal title={modal === 'followers' ? 'Followers' : 'Following'} url={`/follows/${targetId}/${modal}`} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
