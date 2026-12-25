import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { FreelancerMonitoringModule } from '../components/FreelancerMonitoringModule';
import { getAuthSessionUserId, setAuthSessionUserId } from '../lib/erpStore';
import { api, ApiError, getToken, setToken, type ServerUser } from './api';
import { AuthForm, AuthLayout, Field, type Panel } from './AuthLayout';
import { openSession } from './session';

type Mode = 'password' | 'code' | 'signup';
interface Session { token: string; user: ServerUser }

const STEPS = ['Create your account', 'Verify your email', 'Get your subscription'];

const staffPanel = (active: number) => ({
  badge: 'Doors & Windows ERP',
  title: active === 0 ? 'Start your journey' : 'Almost there',
  text: 'Follow these simple steps to set up your account.',
  cards: STEPS,
  active,
});

const signInPanel = {
  badge: 'Doors & Windows ERP',
  title: 'Welcome back',
  text: 'Quotations, orders and customers in one place.',
  cards: ['Quote in minutes', 'Track every order', 'Follow up leads'],
  active: 0,
};

function Frame({ title, panel = staffPanel(2), children }: { title: string; panel?: Panel; children: ReactNode }) {
  return (
    <AuthLayout panel={panel} title={title}>
      {children}
    </AuthLayout>
  );
}

function SignIn({ onSignedIn, onPortal }: { onSignedIn: (s: Session) => void; onPortal: () => void }) {
  const [mode, setMode] = useState<Mode>('password');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (next: Mode) => {
    setMode(next);
    setCodeSent(false);
    setCode('');
    setError('');
  };

  const sendCode = async () => {
    await api(mode === 'signup' ? '/auth/signup' : '/auth/code', { name, email, password });
    setCodeSent(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'password') onSignedIn(await api<Session>('/auth/login', { username: email, password }));
      else if (!codeSent) await sendCode();
      else onSignedIn(await api<Session>(mode === 'signup' ? '/auth/signup/verify' : '/auth/code/verify', { email, code }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Frame
      title={mode === 'signup' ? 'Join Us' : 'Log In'}
      panel={mode === 'signup' ? staffPanel(codeSent ? 1 : 0) : signInPanel}
    >
      <AuthForm onSubmit={submit}>
        {codeSent ? (
          <>
            <p>Enter the 6-digit code sent to {email}. Check spam too.</p>
            <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" placeholder="000000"
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} required />
          </>
        ) : (
          <>
            {mode === 'signup' && (
              <Field label="Full Name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
            )}
            <Field label={mode === 'password' ? 'Email or username' : 'Email'} type={mode === 'password' ? 'text' : 'email'}
              autoComplete="username" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            {mode !== 'code' && (
              <Field label="Password" type="password" placeholder="••••••••"
                hint={mode === 'signup' ? 'At least 8 characters.' : undefined}
                minLength={mode === 'signup' ? 8 : undefined}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password} onChange={(e) => setPassword(e.target.value)} required />
            )}
          </>
        )}
        {error && <p className="au-error">{error}</p>}
        <button type="submit" className="au-primary" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'password' || codeSent ? 'Continue' : 'Email me a code'}
        </button>
      </AuthForm>
      <p>
        {codeSent && <><button className="au-link" onClick={() => change(mode)}>Start again</button> · </>}
        {mode === 'signup' ? 'Already have an account? ' : 'New here? '}
        <button className="au-link" onClick={() => change(mode === 'signup' ? 'password' : 'signup')}>
          {mode === 'signup' ? 'Log in' : 'Sign up'}
        </button>
      </p>
      <div className="au-or">Or</div>
      <button className="au-secondary" onClick={() => change(mode === 'code' ? 'password' : 'code')}>
        {mode === 'code' ? 'Use my password' : 'Log in with an email code'}
      </button>
      <button className="au-secondary" onClick={onPortal}>Freelancer Portal Login</button>
    </Frame>
  );
}

/** For accounts created, or reset, by an admin: they replace the temporary password before anything else. */
function SetPassword({ onDone, onSignOut }: { onDone: () => void; onSignOut: () => void }) {
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword !== repeat) return setError('The two new passwords do not match');
    setError('');
    setBusy(true);
    try {
      // The server ends the old sign-in and returns a new one.
      const { token } = await api<{ token: string }>('/auth/change-password', { currentPassword, newPassword });
      setToken(token);
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Frame title="Set your password" panel={signInPanel}>
      <AuthForm onSubmit={submit}>
        <Field label="Temporary password" type="password" autoComplete="current-password"
          value={currentPassword} onChange={(e) => setCurrent(e.target.value)} required />
        <Field label="New password" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters."
          value={newPassword} onChange={(e) => setNew(e.target.value)} required />
        <Field label="New password again" type="password" autoComplete="new-password" minLength={8}
          value={repeat} onChange={(e) => setRepeat(e.target.value)} required />
        {error && <p className="au-error">{error}</p>}
        <button type="submit" className="au-primary" disabled={busy}>
          {busy ? 'Please wait…' : 'Save and continue'}
        </button>
      </AuthForm>
      <button className="au-link" onClick={onSignOut}>Sign out</button>
    </Frame>
  );
}

/** Shows the app only to a signed-in user whose subscription is running. */
export function AuthGate({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ServerUser | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [checking, setChecking] = useState(() => Boolean(getToken()));
  const [error, setError] = useState('');
  const [portal, setPortal] = useState(false);

  const signOut = useCallback(() => {
    setToken(null);
    setAuthSessionUserId(null);
    setUser(null);
    setSessionId('');
    setError('');
  }, []);

  // The server decides whether the subscription is running, using its own clock.
  const check = useCallback(async () => {
    if (!getToken()) return;
    try {
      const { user: fresh } = await api<{ user: ServerUser }>('/auth/me');
      setError('');
      setUser(fresh);
    } catch (err) {
      if ((err as ApiError).status === 401) signOut();
      else setError((err as Error).message);
    } finally {
      setChecking(false);
    }
  }, [signOut]);

  useEffect(() => {
    check();
    const timer = window.setInterval(check, 60_000);
    window.addEventListener('focus', check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', check);
    };
  }, [check]);

  const ready = Boolean(user && !user.locked && !user.mustChangePassword);

  // The app reads the signed-in user when it mounts, so the session is opened first.
  useEffect(() => {
    if (ready && user && !sessionId) setSessionId(openSession(user));
  }, [ready, user, sessionId]);

  // Signing out or switching user inside the app ends the server session too.
  useEffect(() => {
    if (!sessionId) return;
    const timer = window.setInterval(() => {
      if (getAuthSessionUserId() !== sessionId) signOut();
    }, 300);
    return () => window.clearInterval(timer);
  }, [sessionId, signOut]);

  if (portal) return <FreelancerMonitoringModule mode="portal" onExitPortal={() => setPortal(false)} />;

  if (checking) return <Frame title="Loading…">{null}</Frame>;

  if (!user) {
    if (getToken()) {
      return (
        <Frame title="Cannot connect">
          <p>{error}</p>
          <button className="au-primary" onClick={check}>Try again</button>
          <button className="au-link" onClick={signOut}>Sign out</button>
        </Frame>
      );
    }
    return (
      <SignIn
        onPortal={() => setPortal(true)}
        onSignedIn={(s) => {
          setToken(s.token);
          setUser(s.user);
        }}
      />
    );
  }

  if (user.mustChangePassword) return <SetPassword onDone={check} onSignOut={signOut} />;

  if (user.locked) {
    const ended = user.subscriptionUntil !== null;
    return (
      <Frame title={ended ? 'Your subscription has ended' : 'Waiting for your subscription'}>
        <p>
          Please contact your administrator. You are signed in as {user.email ?? user.username}.
        </p>
        <button className="au-primary" onClick={check}>Check again</button>
        <button className="au-link" onClick={signOut}>Sign out</button>
      </Frame>
    );
  }

  return sessionId ? <>{children}</> : <Frame title="Loading…">{null}</Frame>;
}
