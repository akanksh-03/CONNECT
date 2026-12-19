import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Home, LogOut, MessageCircle, Search, User, UserPlus, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import socket from '../services/socket.js';
import Avatar from './Avatar.jsx';
import Logo from './Logo.jsx';

const links = [
  { to: '/', label: 'Home feed', icon: Home, end: true },
  { to: '/search', label: 'Search users', icon: Search },
  { to: '/requests', label: 'Requests', icon: UserPlus, badge: true },
  { to: '/friends', label: 'Friends', icon: Users },
  { to: '/messages', label: 'Messages', icon: MessageCircle },
  { to: '/profile', label: 'My profile', icon: User, end: true },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState(0);

  const loadCount = useCallback(() => {
    Promise.all([api.get('/friends/requests'), api.get('/follows/requests')])
      .then(([f, fo]) => setPending(f.data.incoming.length + fo.data.requests.length))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadCount();
    socket.on('friends:changed', loadCount);
    window.addEventListener('connect:refresh', loadCount);
    return () => {
      socket.off('friends:changed', loadCount);
      window.removeEventListener('connect:refresh', loadCount);
    };
  }, [loadCount]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app">
      <nav className="sidebar" aria-label="Main">
        <div className="brand"><Logo /><span>CONNECT</span></div>
        <div className="nav-links">
          {links.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className="nav-link" title={label}>
              <Icon size={20} />
              <span className="nav-label">{label}</span>
              {badge && pending > 0 && <span className="badge">{pending}</span>}
            </NavLink>
          ))}
          <button className="nav-link nav-logout" onClick={handleLogout} title="Logout">
            <LogOut size={20} /><span className="nav-label">Logout</span>
          </button>
        </div>
        <div className="sidebar-user">
          <Avatar user={user} size={36} />
          <div><strong>{user.name}</strong><small>@{user.username}</small></div>
        </div>
      </nav>
      <main className="content"><Outlet /></main>
    </div>
  );
}
