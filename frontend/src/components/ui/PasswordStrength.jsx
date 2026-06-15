const score = (pw) => {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
};
const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const colors = ['', '#d95f5f', '#e0a840', '#8ab56e', '#5fad8e'];

export default function PasswordStrength({ password }) {
  if (!password) return null;
  const s = score(password);
  return (
    <div style={{ marginTop: 4 }}>
      <div style={{ display: 'flex', gap: 4 }}>
        {[1,2,3,4].map(i => (
          <div key={i} style={{
            flex: 1, height: 3, borderRadius: 2,
            background: i <= s ? colors[s] : 'var(--border)',
            transition: 'background 0.3s'
          }} />
        ))}
      </div>
      <span style={{ fontSize: '0.75rem', color: colors[s] }}>{labels[s]}</span>
    </div>
  );
}
