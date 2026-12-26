import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, RefreshCw, Sparkles, X } from 'lucide-react';
import { apiRequest } from './api/client';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import FilterTabs from './components/FilterTabs';
import PostCard from './components/PostCard';
import CreatePostModal from './components/CreatePostModal';
import AuthModal from './components/AuthModal';
import BottomNav from './components/BottomNav';
import { getAvatarStyle, getInitials } from './utils/timeAgo';

const POSTS_PER_PAGE = 10;

export default function App() {
  const { user, login, signup, logout } = useAuth();

  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('latest');
  const [filterUsername, setFilterUsername] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    totalPosts: 0,
    hasMore: false,
  });

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState('');

  const [theme, setTheme] = useState(() => localStorage.getItem('tp_social_theme') || 'dark');
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });
  const [createOpen, setCreateOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState('');
  const [toast, setToast] = useState(null);
  const likingIdsRef = useRef(new Set());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tp_social_theme', theme);
  }, [theme]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setLightboxUrl('');
      }
    }
    if (lightboxUrl) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [lightboxUrl]);

  function showToast(message, type = 'info') {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 2800);
  }

  const fetchPosts = useCallback(
    async ({ targetPage = 1, append = false } = {}) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setFeedError('');

      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(POSTS_PER_PAGE),
          sort: activeTab === 'my_posts' ? 'latest' : activeTab,
        });

        const effectiveUser =
          activeTab === 'my_posts' && user ? user.username : filterUsername;
        if (effectiveUser) {
          params.set('username', effectiveUser);
        }

        const data = await apiRequest(`/posts?${params.toString()}`);
        const incomingPosts = Array.isArray(data?.posts) ? data.posts : [];

        setPosts((prev) => {
          const safePrev = Array.isArray(prev) ? prev : [];
          if (!append) return incomingPosts;
          const seenIds = new Set(safePrev.map((p) => p._id));
          const uniqueIncoming = incomingPosts.filter((p) => !seenIds.has(p._id));
          return [...safePrev, ...uniqueIncoming];
        });
        setPagination(
          data?.pagination || {
            page: targetPage,
            totalPages: 1,
            totalPosts: incomingPosts.length,
            hasMore: false,
          }
        );
        setPage(targetPage);
      } catch (err) {
        setFeedError(err.message || 'Could not load posts.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeTab, filterUsername, user]
  );

  useEffect(() => {
    fetchPosts({ targetPage: 1, append: false });
  }, [fetchPosts]);

  function handleSelectTab(tabId) {
    setFilterUsername('');
    setActiveTab(tabId);
  }

  function handleOpenCreate() {
    if (!user) {
      setAuthModal({ open: true, mode: 'login' });
      showToast('Please sign in to create a post.');
      return;
    }
    setCreateOpen(true);
  }

  async function handleCreatePost(payload) {
    const data = await apiRequest('/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    // Switch back to latest feed if viewing another user's filter or a sorted tab
    if (filterUsername || (activeTab !== 'latest' && activeTab !== 'my_posts')) {
      setFilterUsername('');
      setActiveTab('latest');
    } else {
      setPosts((prev) => [data.post, ...prev]);
      setPagination((prev) => ({ ...prev, totalPosts: prev.totalPosts + 1 }));
    }
    showToast('Post published!');
  }

  async function handleToggleLike(postId) {
    if (!user) {
      setAuthModal({ open: true, mode: 'login' });
      showToast('Sign in to like posts.');
      return;
    }

    if (likingIdsRef.current.has(postId)) return;
    likingIdsRef.current.add(postId);

    const username = user.username;
    let previousPostSnapshot = null;

    // Optimistic UI update for instant feedback
    setPosts((prev) =>
      prev.map((post) => {
        if (post._id !== postId) return post;
        previousPostSnapshot = post;
        const currentLikes = post.likes || [];
        const alreadyLiked = currentLikes.includes(username);
        const nextLikes = alreadyLiked
          ? currentLikes.filter((u) => u !== username)
          : [...currentLikes, username];
        return {
          ...post,
          likes: nextLikes,
          likesCount: nextLikes.length,
        };
      })
    );

    try {
      const data = await apiRequest(`/posts/${postId}/like`, { method: 'POST' });
      setPosts((prev) =>
        prev.map((post) =>
          post._id === postId
            ? { ...post, likes: data.likes, likesCount: data.likesCount }
            : post
        )
      );
    } catch (err) {
      if (previousPostSnapshot) {
        setPosts((prev) =>
          prev.map((post) => (post._id === postId ? previousPostSnapshot : post))
        );
      }
      if (err.status === 401) {
        logout();
        setAuthModal({ open: true, mode: 'login' });
      }
      showToast(err.message || 'Could not update like.', 'error');
    } finally {
      likingIdsRef.current.delete(postId);
    }
  }

  async function handleAddComment(postId, text) {
    if (!user) {
      setAuthModal({ open: true, mode: 'login' });
      showToast('Sign in to comment on posts.');
      return false;
    }

    try {
      const data = await apiRequest(`/posts/${postId}/comment`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });

      setPosts((prev) =>
        prev.map((post) =>
          post._id === postId
            ? {
                ...post,
                comments: data.comments,
                commentsCount: data.commentsCount,
              }
            : post
        )
      );
      return true;
    } catch (err) {
      showToast(err.message || 'Failed to add comment.', 'error');
      return false;
    }
  }

  async function handleDeletePost(postId) {
    try {
      await apiRequest(`/posts/${postId}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      setPagination((prev) => ({
        ...prev,
        totalPosts: Math.max(0, prev.totalPosts - 1),
      }));
      showToast('Post deleted.');
    } catch (err) {
      showToast(err.message || 'Failed to delete post.', 'error');
    }
  }

  function handleSharePost(post) {
    const shareText = `@${post.author?.username}: ${post.text || 'Check out this post on TaskPlanet Social!'}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(`${shareText} (${window.location.href})`);
      showToast('Post copied to clipboard!');
    } else {
      showToast('Ready to share!');
    }
  }

  function handleFilterByUser(username) {
    if (!username) return;
    setActiveTab('latest');
    setFilterUsername(username);
  }

  return (
    <div className="app-shell">
      <Navbar
        user={user}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
        onOpenCreate={handleOpenCreate}
        onLogout={() => {
          logout();
          if (activeTab === 'my_posts') setActiveTab('latest');
          showToast('Logged out.');
        }}
      />

      {toast && (
        <div className={`toast-banner ${toast.type === 'error' ? 'error' : ''}`}>
          {toast.message}
        </div>
      )}

      <main className="feed-container">
        {!user && (
          <section className="welcome-banner" aria-label="Welcome to TaskPlanet Social">
            <div className="welcome-banner-copy">
              <span className="welcome-badge">
                <Sparkles size={13} />
                TaskPlanet Community
              </span>
              <h1>Share moments, ideas &amp; connect</h1>
              <p>
                Explore the live public feed, or sign in to publish text &amp; image posts, like,
                and join the conversation.
              </p>
            </div>
            <div className="welcome-banner-actions">
              <button
                type="button"
                className="primary-btn"
                onClick={() => setAuthModal({ open: true, mode: 'signup' })}
              >
                Create Account
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setAuthModal({ open: true, mode: 'login' })}
              >
                Sign In
              </button>
            </div>
          </section>
        )}

        <FilterTabs
          activeTab={activeTab}
          onChangeTab={handleSelectTab}
          isLoggedIn={Boolean(user)}
        />

        <div className="composer-trigger-card">
          <span
            className="avatar-circle sm"
            style={user ? getAvatarStyle(user.username) : undefined}
          >
            {user ? getInitials(user.name, user.username) : 'TP'}
          </span>
          <button
            type="button"
            className="composer-trigger-input"
            onClick={handleOpenCreate}
          >
            {user
              ? `What's on your mind, ${user.name.split(' ')[0]}?`
              : 'Sign in to share a text or image post...'}
          </button>
          <button type="button" className="composer-trigger-btn" onClick={handleOpenCreate}>
            Post
          </button>
        </div>

        {filterUsername && (
          <div className="filter-tabs-bar">
            <span className="filter-pill active">Posts by @{filterUsername}</span>
            <button
              type="button"
              className="filter-pill"
              onClick={() => setFilterUsername('')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <X size={13} /> Clear filter
            </button>
          </div>
        )}

        {loading ? (
          <div className="feed-list">
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton-card">
                <div className="skeleton-line" style={{ width: '42%' }} />
                <div className="skeleton-line" style={{ width: '90%' }} />
                <div className="skeleton-line" style={{ width: '68%' }} />
              </div>
            ))}
          </div>
        ) : feedError ? (
          <div className="state-card">
            <h3>Unable to load feed</h3>
            <p>{feedError}</p>
            <button
              type="button"
              className="primary-btn"
              onClick={() => fetchPosts({ targetPage: 1, append: false })}
            >
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className="state-card">
            <h3>No posts yet</h3>
            <p>
              {activeTab === 'my_posts'
                ? "You haven't published any posts yet. Tap Post to share your first update!"
                : 'Be the first person in the community to share a text or image post.'}
            </p>
            <button type="button" className="primary-btn" onClick={handleOpenCreate}>
              <Plus size={16} />
              Create First Post
            </button>
          </div>
        ) : (
          <>
            <section className="feed-list" aria-label="Social feed">
              {posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  currentUser={user}
                  onToggleLike={handleToggleLike}
                  onAddComment={handleAddComment}
                  onDeletePost={handleDeletePost}
                  onSharePost={handleSharePost}
                  onFilterByUser={handleFilterByUser}
                  onOpenImage={(url) => setLightboxUrl(url)}
                />
              ))}
            </section>

            <div className="load-more-wrap">
              <p className="pagination-meta">
                Showing {posts.length} of {pagination.totalPosts} posts (Page {page} of{' '}
                {pagination.totalPages})
              </p>
              {pagination.hasMore && (
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={loadingMore}
                  onClick={() => fetchPosts({ targetPage: page + 1, append: true })}
                >
                  {loadingMore ? 'Loading more...' : 'Load More Posts'}
                </button>
              )}
            </div>
          </>
        )}
      </main>

      <button
        type="button"
        className="fab-create-btn"
        onClick={handleOpenCreate}
        title="Create post"
        aria-label="Create post"
      >
        <Plus size={24} />
      </button>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenCreate={handleOpenCreate}
        onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
        user={user}
      />

      <CreatePostModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreatePost={handleCreatePost}
        currentUser={user}
      />

      <AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onLogin={async (creds) => {
          const loggedInUser = await login(creds);
          showToast(`Welcome back, @${loggedInUser.username}!`);
        }}
        onSignup={async (payload) => {
          const createdUser = await signup(payload);
          showToast(`Account created! Welcome, @${createdUser.username}`);
        }}
      />

      {lightboxUrl && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Full image preview"
          onClick={() => setLightboxUrl('')}
        >
          <button
            type="button"
            className="lightbox-close-btn"
            onClick={() => setLightboxUrl('')}
            aria-label="Close image preview"
          >
            <X size={20} />
          </button>
          <img
            src={lightboxUrl}
            alt="Full size post attachment"
            className="lightbox-image"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
