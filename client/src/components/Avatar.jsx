import { useState } from 'react';

export default function Avatar({ user, size = 44 }) {
  const [broken, setBroken] = useState(false);
  const initials = (user?.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const style = { width: size, height: size, fontSize: size * 0.38 };
  if (user?.avatar_url && !broken) {
    return <img className="avatar" style={style} src={user.avatar_url} alt={user.name} onError={() => setBroken(true)} />;
  }
  return <span className="avatar avatar-fallback" style={style} aria-label={user?.name}>{initials}</span>;
}
