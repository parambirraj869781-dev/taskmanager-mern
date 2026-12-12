// Route guard: redirects guests to /login when they try to visit a private page
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  // Wait while we check if an existing JWT in localStorage is still valid
  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner" aria-label="Loading session" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
