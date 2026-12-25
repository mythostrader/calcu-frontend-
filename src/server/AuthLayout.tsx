// The sign-in design, shared by the main app and the admin app. Styles are in auth.css.
import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import logo from '../assets/national-logo.png';
import './auth.css';

export interface Panel {
  badge: string;
  title: string;
  text: string;
  cards: string[];
  /** Index of the highlighted card. */
  active: number;
}

export function AuthLayout({ panel, title, children }: { panel: Panel; title: string; children: ReactNode }) {
  return (
    <div className="au">
      <div className="au-shell">
        <aside className="au-side">
          <div className="au-brand">
            <img src={logo} alt="" /> National Steel
          </div>
          <div>
            <span className="au-badge">{panel.badge}</span>
            <h2>{panel.title}</h2>
            <p>{panel.text}</p>
            <ol>
              {panel.cards.map((card, i) => (
                <li key={card} className={i === panel.active ? 'au-on' : ''}>
                  <span>{i + 1}</span>
                  {card}
                </li>
              ))}
            </ol>
          </div>
        </aside>
        <main className="au-main">
          <h1>{title}</h1>
          {children}
        </main>
      </div>
    </div>
  );
}

export function AuthForm({ onSubmit, children }: { onSubmit: (e: FormEvent) => void; children: ReactNode }) {
  return <form onSubmit={onSubmit}>{children}</form>;
}

export function Field({ label, type, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const [show, setShow] = useState(false);
  const password = type === 'password';
  return (
    <label className="au-field">
      <span>{label}</span>
      <div>
        <input {...props} type={password && show ? 'text' : type} />
        {password && (
          <button type="button" onClick={() => setShow(!show)}>
            {show ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {hint && <small>{hint}</small>}
    </label>
  );
}
