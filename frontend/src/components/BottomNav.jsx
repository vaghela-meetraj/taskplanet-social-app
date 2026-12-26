import { Flame, Globe, PlusCircle, User } from 'lucide-react';
import './BottomNav.css';

export default function BottomNav({ activeTab, onSelectTab, onOpenCreate, onOpenAuth, user }) {
  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      <button
        type="button"
        className={`bottom-nav-item ${activeTab === 'latest' ? 'active' : ''}`}
        onClick={() => onSelectTab('latest')}
      >
        <Globe size={20} />
        <span>Social</span>
      </button>

      <button
        type="button"
        className={`bottom-nav-item ${activeTab === 'most_liked' ? 'active' : ''}`}
        onClick={() => onSelectTab('most_liked')}
      >
        <Flame size={20} />
        <span>Popular</span>
      </button>

      <button type="button" className="bottom-nav-item" onClick={onOpenCreate}>
        <PlusCircle size={20} />
        <span>Create</span>
      </button>

      <button
        type="button"
        className={`bottom-nav-item ${activeTab === 'my_posts' ? 'active' : ''}`}
        onClick={() => (user ? onSelectTab('my_posts') : onOpenAuth('login'))}
      >
        <User size={20} />
        <span>{user ? 'My Posts' : 'Account'}</span>
      </button>
    </nav>
  );
}
