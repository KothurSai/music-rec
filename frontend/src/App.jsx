import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './store/AuthContext';
import { Protected, Public } from './store/RouteGuards';
import Login from './pages/Login';
import Signup from './components/auth/Signup';
import Onboarding from './pages/Onboarding';
import AppPage from './pages/AppPage';
import './index.css';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login"      element={<Public><Login /></Public>} />
          <Route path="/signup"     element={<Public><Signup /></Public>} />
          <Route path="/onboarding" element={<Protected><Onboarding /></Protected>} />
          <Route path="/app"        element={<Protected><AppPage /></Protected>} />
          <Route path="*"           element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
