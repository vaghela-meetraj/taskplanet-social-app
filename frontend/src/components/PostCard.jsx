import { useState } from 'react';
import { Heart, MessageSquare, Send, Share2, Sparkles, Trash2, ZoomIn } from 'lucide-react';
import { formatTimeAgo, getAvatarStyle, getInitials } from '../utils/timeAgo';
import './PostCard.css';

export default function PostCard({
  post,
  currentUser,
  onToggleLike,
  onAddComment,
  onDeletePost,
  onSharePost,
  onFilterByUser,
  onOpenImage,
}) {
  const [showComments, setShowComments] = useState(false);
  const [showLikesList, setShowLikesList] = useState(false);
  const [justLiked, setJustLiked] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const likes = post.likes || [];
  const comments = post.comments || [];
  const likesCount = post.likesCount ?? likes.length;
  const commentsCount = post.commentsCount ?? comments.length;
  const isLiked = currentUser ? likes.includes(currentUser.username) : false;
  const isOwner = currentUser && String(post.author?.userId) === String(currentUser.id);

  function handleLikeClick() {
    if (!isLiked && currentUser) {
      setJustLiked(true);
      setTimeout(() => setJustLiked(false), 380);
    }
    onToggleLike(post._id);
  }

  async function handleCommentSubmit(e) {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || submittingComment) return;

    setSubmittingComment(true);
    try {
      const ok = await onAddComment(post._id, trimmed);
      if (ok) {
        setCommentText('');
        setShowComments(true);
      }
    } finally {
      setSubmittingComment(false);
    }
  }

  function renderLikesPreview() {
    if (likes.length === 0) {
      return 'Be the first to like & comment';
    }
    if (likes.length === 1) {
      return `Liked by @${likes[0]}`;
    }
    if (likes.length === 2) {
      return `Liked by @${likes[0]} and @${likes[1]}`;
    }
    return `Liked by @${likes[0]}, @${likes[1]} +${likes.length - 2} more`;
  }

  return (
    <article className="post-card">
      <div className="post-header">
        <button
          type="button"
          className="post-author-btn"
          onClick={() => onFilterByUser?.(post.author?.username)}
          title={`View posts by @${post.author?.username}`}
        >
          <span className="avatar-circle" style={getAvatarStyle(post.author?.username)}>
            {getInitials(post.author?.name, post.author?.username)}
          </span>
          <div className="post-author-meta">
            <div className="post-author-name-row">
              <span className="post-author-name">{post.author?.name || 'User'}</span>
            </div>
            <span className="post-author-handle">@{post.author?.username}</span>
            <span className="post-timestamp">{formatTimeAgo(post.createdAt)}</span>
          </div>
        </button>

        {isOwner && (
          <button
            type="button"
            className="post-delete-btn"
            onClick={() => onDeletePost(post._id)}
            title="Delete post"
            aria-label="Delete post"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      {post.text && <p className="post-text">{post.text}</p>}

      {post.imageUrl && (
        imgBroken ? (
          <div className="post-image-fallback">Image unavailable or failed to load</div>
        ) : (
          <button
            type="button"
            className="post-image-wrap post-image-btn"
            onClick={() => onOpenImage?.(post.imageUrl)}
            title="View full image"
          >
            <img
              src={post.imageUrl}
              alt="Post attachment"
              className="post-image"
              loading="lazy"
              onError={() => setImgBroken(true)}
            />
            <span className="post-image-zoom-hint">
              <ZoomIn size={15} />
            </span>
          </button>
        )
      )}

      <button
        type="button"
        className="engagement-strip"
        onClick={() => likes.length > 0 && setShowLikesList((prev) => !prev)}
        title={likes.length > 0 ? 'Click to see everyone who liked this post' : undefined}
      >
        <span className="engagement-strip-left">
          <Sparkles size={14} className="engagement-sparkle" />
          <span>{renderLikesPreview()}</span>
        </span>
        {likes.length > 0 && (
          <span className="engagement-count-badge">{likes.length}</span>
        )}
      </button>

      {showLikesList && likes.length > 0 && (
        <div className="likes-chips-box">
          {likes.map((uname) => (
            <span key={uname} className="like-user-chip">
              @{uname}
            </span>
          ))}
        </div>
      )}

      <div className="post-actions-row">
        <button
          type="button"
          className={`post-action-btn ${isLiked ? 'liked' : ''} ${justLiked ? 'heart-pop' : ''}`}
          onClick={handleLikeClick}
          aria-pressed={isLiked}
        >
          <Heart size={19} fill={isLiked ? 'currentColor' : 'none'} className="heart-icon" />
          <span>{likesCount}</span>
        </button>

        <button
          type="button"
          className={`post-action-btn ${showComments ? 'active-comment' : ''}`}
          onClick={() => setShowComments((prev) => !prev)}
          aria-expanded={showComments}
        >
          <MessageSquare size={18} />
          <span>{commentsCount}</span>
        </button>

        <button
          type="button"
          className="post-action-btn"
          onClick={() => onSharePost(post)}
          title="Copy post link"
        >
          <Share2 size={18} />
          <span>Share</span>
        </button>
      </div>

      {showComments && (
        <div className="comments-section">
          {comments.length === 0 ? (
            <p className="comments-empty">No comments yet. Start the conversation!</p>
          ) : (
            <ul className="comments-list">
              {comments.map((comment) => (
                <li key={comment._id || `${comment.username}-${comment.createdAt}`} className="comment-item">
                  <span className="avatar-circle sm" style={getAvatarStyle(comment.username)}>
                    {getInitials(comment.name, comment.username)}
                  </span>
                  <div className="comment-bubble">
                    <div className="comment-meta">
                      <span className="comment-username">@{comment.username}</span>
                      <span className="comment-time">{formatTimeAgo(comment.createdAt)}</span>
                    </div>
                    <p className="comment-body">{comment.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form className="comment-form" onSubmit={handleCommentSubmit}>
            <input
              type="text"
              className="comment-input"
              placeholder={
                currentUser ? `Comment as @${currentUser.username}...` : 'Sign in to write a comment...'
              }
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={500}
            />
            <button
              type="submit"
              className="comment-send-btn"
              disabled={!commentText.trim() || submittingComment}
              aria-label="Send comment"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
