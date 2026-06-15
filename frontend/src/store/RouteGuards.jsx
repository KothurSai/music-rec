import { Navigate } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';

export const Protected = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page" style={{ justifyContent: 'center' }}><span className="spinner" /></div>;
  return user ? children : <Navigate to="/login" replace />;
};

export const Public = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/app" replace /> : children;
};
