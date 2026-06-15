import { createContext, useContext, useState, useEffect } from 'react';
import { getProfile } from '../services/api';
import { setTokens, clearTokens, getToken } from '../services/api';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    if (!getToken()) { setLoading(false); return; }
    getProfile()
      .then(d => setUser(d.user))
      .catch(() => clearTokens())
      .finally(() => setLoading(false));
  }, []);

  const login = (userData, access, refresh) => {
    setTokens(access, refresh);
    setUser(userData);
  };

  const logout = () => {
    clearTokens();
    setUser(null);
  };

  return (
    <AuthCtx.Provider value={{ user, setUser, login, logout, loading }}>
      {children}
    </AuthCtx.Provider>
  );
};
