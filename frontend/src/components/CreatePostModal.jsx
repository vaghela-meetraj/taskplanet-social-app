import { useRef, useState } from 'react';
import { ImagePlus, Link as LinkIcon, X } from 'lucide-react';
import { compressImageFile } from '../utils/imageCompress';
import './CreatePostModal.css';

export default function CreatePostModal({ isOpen, onClose, onCreatePost, currentUser }) {
  const [text, setText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setCompressing(true);
    try {
      const compressedDataUrl = await compressImageFile(file);
      setImageUrl(compressedDataUrl);
      setShowUrlInput(false);
    } catch (err) {
      setError(err.message || 'Could not process image.');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedText = text.trim();
    const trimmedImage = imageUrl.trim();

    if (!trimmedText && !trimmedImage) {
      setError('Add some text, an image, or both before posting.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onCreatePost({ text: trimmedText, imageUrl: trimmedImage });
      setText('');
      setImageUrl('');
      setShowUrlInput(false);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to publish post.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Create Post">
      <div className="modal-card">
        <div className="modal-header">
          <h2>Create Post</h2>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="create-post-form">
          <p className="composer-subtitle">
            Posting as <strong>@{currentUser?.username}</strong> — text, image, or both
          </p>

          <textarea
            className="composer-textarea"
            rows={4}
            placeholder="Share an update, thought, or festive wish with TaskPlanet..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
          />
          <div className="composer-char-row">
            <span className={text.length >= 900 ? 'char-counter warn' : 'char-counter'}>
              {text.length}/1000
            </span>
          </div>

          <div className="media-controls">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileSelect}
              hidden
            />

            <button
              type="button"
              className="media-option-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={compressing}
            >
              <ImagePlus size={16} />
              <span>{compressing ? 'Optimizing...' : 'Upload Image'}</span>
            </button>

            <button
              type="button"
              className={`media-option-btn ${showUrlInput ? 'active' : ''}`}
              onClick={() => setShowUrlInput((prev) => !prev)}
            >
              <LinkIcon size={16} />
              <span>Paste Image URL</span>
            </button>
          </div>

          {showUrlInput && (
            <input
              type="url"
              className="modal-input"
              placeholder="https://example.com/photo.jpg"
              value={imageUrl.startsWith('data:') ? '' : imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
          )}

          {imageUrl && (
            <div className="composer-preview-box">
              <img src={imageUrl} alt="Upload preview" className="composer-preview-img" />
              <button
                type="button"
                className="remove-preview-btn"
                onClick={() => setImageUrl('')}
                title="Remove image"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {error && <p className="modal-error">{error}</p>}

          <div className="modal-footer-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-btn"
              disabled={submitting || compressing || (!text.trim() && !imageUrl.trim())}
            >
              {submitting ? 'Publishing...' : 'Publish Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
