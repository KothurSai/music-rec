import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signup as apiSignup } from '../../services/api';
import { useAuth } from '../../store/AuthContext';
import PasswordStrength from '../ui/PasswordStrength';

export default function Signup() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      const d = await apiSignup(form.name, form.email, form.password);
      login(d.user, d.accessToken, d.refreshToken);
      nav('/onboarding');
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="page" style={{ justifyContent: 'center' }}>
      <div className="card stagger fade-up">
        <div style={{ textAlign: 'center', marginBottom: '1.8rem' }}>
          <h1 className="accent">Moodwave</h1>
          <p className="muted italic" style={{ marginTop: 4 }}>create your account</p>
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="field">
            <label>Name</label>
            <input type="text" value={form.name} onChange={set('name')} required autoFocus minLength={2} />
          </div>
          <div className="field">
            <label>Email</label>
            <input type="email" value={form.email} onChange={set('email')} required />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={form.password} onChange={set('password')} required />
            <PasswordStrength password={form.password} />
          </div>

          {err && <p className="error-msg">{err}</p>}

          <button className="btn" type="submit" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Create Account'}
          </button>
        </form>

        <hr className="divider" />
        <p className="muted" style={{ textAlign: 'center' }}>
          Have an account? <Link to="/login" style={{ color: 'var(--accent)' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
