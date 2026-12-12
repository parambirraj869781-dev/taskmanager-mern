// Top navigation bar with app title, user badge, dark-mode toggle, and logout button
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showInfo } = useToast();

  const handleLogout = () => {
    logout();
    showInfo('Logged out successfully.');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <span className="brand-icon" aria-hidden="true">✓</span>
          <span className="brand-name">TaskFlow</span>
        </div>

        <div className="navbar-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
          </button>

          {user && (
            <>
              <span className="user-pill" title={`Signed in as ${user.username}`}>
                @{user.username}
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
