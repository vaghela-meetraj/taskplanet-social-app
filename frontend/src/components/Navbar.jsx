import { LogIn, LogOut, Moon, Plus, Sparkles, Sun } from 'lucide-react';
import { getAvatarStyle, getInitials } from '../utils/timeAgo';
import './Navbar.css';

export default function Navbar({
  user,
  theme,
  onToggleTheme,
  onOpenAuth,
  onOpenCreate,
  onLogout,
}) {
  return (
    <header className="top-navbar">
      <div className="top-navbar-inner">
        <div className="brand-group">
          <span className="brand-title">Social</span>
          <span className="brand-pill">
            <Sparkles size={13} />
            TaskPlanet
          </span>
        </div>

        <div className="navbar-actions">
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {user ? (
            <>
              <button
                type="button"
                className="nav-create-pill"
                onClick={onOpenCreate}
                title="Create new post"
              >
                <Plus size={16} />
                <span>Post</span>
              </button>
              <div className="user-badge" title={`Signed in as @${user.username}`}>
                <span className="user-avatar-ring">
                  <span className="avatar-circle sm" style={getAvatarStyle(user.username)}>
                    {getInitials(user.name, user.username)}
                  </span>
                </span>
                <span className="user-handle">@{user.username}</span>
              </div>
              <button
                type="button"
                className="icon-action-btn"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <button type="button" className="nav-auth-btn" onClick={() => onOpenAuth('login')}>
              <LogIn size={16} />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
