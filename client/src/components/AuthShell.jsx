import Logo from './Logo.jsx';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth">
      <aside className="auth-brand">
        <div className="brand brand-light"><Logo size={40} light /><span>CONNECT</span></div>
        <h1>Your World.<br />Your People.<br />Your Connect.</h1>
        <p>Find friends, stay in touch, and talk in real time.</p>
      </aside>
      <section className="auth-panel">
        <div className="auth-card">
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
