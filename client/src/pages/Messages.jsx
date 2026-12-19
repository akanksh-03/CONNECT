import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errorMessage } from '../services/api.js';
import socket from '../services/socket.js';
import { dayLabel, previewTime, timeLabel } from '../services/format.js';
import Avatar from '../components/Avatar.jsx';

export default function Messages() {
  const { friendId } = useParams();
  const activeId = friendId ? Number(friendId) : null;
  const { user } = useAuth();
  const navigate = useNavigate();

  const [convos, setConvos] = useState([]);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(socket.connected);
  const threadRef = useRef(null);
  const skipScroll = useRef(false);
  const activeRef = useRef(activeId);
  activeRef.current = activeId;

  const loadConvos = useCallback(async () => {
    try {
      const res = await api.get('/messages/conversations');
      setConvos(res.data.conversations);
      // If the open chat is no longer a friend (they removed us), leave it.
      if (activeRef.current && !res.data.conversations.some((c) => c.id === activeRef.current)) {
        navigate('/messages', { replace: true });
      }
    } catch { /* list stays as is */ }
  }, [navigate]);

  const loadHistory = useCallback(async () => {
    if (!activeId) return;
    try {
      const res = await api.get(`/messages/${activeId}`);
      setMessages(res.data.messages);
      setHasMore(res.data.hasMore);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [activeId]);

  useEffect(() => { loadConvos(); }, [loadConvos]);

  useEffect(() => {
    setMessages([]); setHasMore(false); setError(''); setText('');
    loadHistory();
  }, [loadHistory]);

  // Real-time events + connection state.
  useEffect(() => {
    const onMessage = (m) => {
      const otherId = m.sender_id === user.id ? m.receiver_id : m.sender_id;
      if (otherId === activeRef.current) {
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      }
      loadConvos();
    };
    const onConnect = () => { setConnected(true); loadConvos(); loadHistory(); }; // catch up after a reconnect
    const onDisconnect = () => setConnected(false);
    socket.on('message:new', onMessage);
    socket.on('friends:changed', loadConvos);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    setConnected(socket.connected);
    return () => {
      socket.off('message:new', onMessage);
      socket.off('friends:changed', loadConvos);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, [user.id, loadConvos, loadHistory]);

  useLayoutEffect(() => {
    if (skipScroll.current) { skipScroll.current = false; return; }
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const loadOlder = async () => {
    if (!messages.length) return;
    skipScroll.current = true;
    try {
      const res = await api.get(`/messages/${activeId}`, { params: { before: messages[0].id } });
      setMessages((prev) => [...res.data.messages, ...prev]);
      setHasMore(res.data.hasMore);
    } catch (err) {
      skipScroll.current = false;
      setError(errorMessage(err));
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || !activeId || !connected) return;
    setError('');
    setText('');
    socket.emit('message:send', { toUserId: activeId, content }, (res) => {
      if (!res?.ok) { setError(res?.error || 'Could not send message.'); setText(content); }
    });
  };

  const active = convos.find((c) => c.id === activeId);
  let lastDay = '';

  return (
    <div className={`chat-shell ${activeId ? 'has-active' : ''}`}>
      <aside className="chat-list">
        <h1>Messages</h1>
        {!convos.length && <div className="empty">Add friends to start chatting. <Link to="/search">Find people</Link></div>}
        {convos.map((c) => (
          <Link key={c.id} to={`/messages/${c.id}`} className={`chat-item ${c.id === activeId ? 'selected' : ''}`}>
            <Avatar user={c} size={42} />
            <div className="chat-item-text">
              <div className="chat-item-top"><strong>{c.name}</strong><small>{previewTime(c.last_message_at)}</small></div>
              <small className="preview">{c.last_message || 'Say hello'}</small>
            </div>
          </Link>
        ))}
      </aside>

      <section className="chat-thread">
        {!activeId ? (
          <div className="empty chat-empty">Choose a friend to see your conversation.</div>
        ) : (
          <>
            <header className="thread-head">
              <Link to="/messages" className="icon-btn back-btn" aria-label="Back to chats"><ArrowLeft size={20} /></Link>
              {active && <Avatar user={active} size={38} />}
              <div>
                <strong>{active?.name || 'Chat'}</strong>
                <small className={connected ? 'online' : 'offline'}>{connected ? 'Connected' : 'Reconnecting…'}</small>
              </div>
            </header>

            <div className="thread-body" ref={threadRef}>
              {hasMore && <button className="btn btn-ghost load-older" onClick={loadOlder}>Load earlier messages</button>}
              {!messages.length && !error && <div className="empty">No messages yet. Say hi!</div>}
              {messages.map((m) => {
                const day = dayLabel(m.created_at);
                const showDay = day !== lastDay;
                lastDay = day;
                return (
                  <Fragment key={m.id}>
                    {showDay && <div className="day-sep">{day}</div>}
                    <div className={`bubble-row ${m.sender_id === user.id ? 'mine' : ''}`}>
                      <div className="bubble">
                        <span>{m.content}</span>
                        <time>{timeLabel(m.created_at)}</time>
                      </div>
                    </div>
                  </Fragment>
                );
              })}
            </div>

            {error && <p className="form-error thread-error">{error}</p>}
            <form className="composer" onSubmit={submit}>
              <input
                value={text} onChange={(e) => setText(e.target.value)} maxLength={2000}
                placeholder={connected ? 'Write a message' : 'Reconnecting…'} disabled={!connected} autoFocus
              />
              <button className="btn btn-primary" disabled={!connected || !text.trim()} aria-label="Send message"><Send size={18} /></button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
