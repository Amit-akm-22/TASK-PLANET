import { forwardRef, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Image as ImageIcon,
  Megaphone,
  Smile,
  Star,
  X,
} from 'lucide-react';
import { postService } from '../services/postService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

const MAX_TEXT_LENGTH = 2000;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];

const QUICK_EMOJIS = [
  '😀', '🎉', '🔥', '❤️', '👏', '🚀',
  '💡', '✨', '🙌', '👍', '🥳', '💯',
  '😎', '🤩', '🌟', '💬', '📸', '🏆',
];

const CreatePost = forwardRef(function CreatePost(
  { activeCategory = 'all', onCategoryChange, onPostCreated, showToast },
  textareaRef
) {
  const { recordPostCreated } = useAuth();
  const [text, setText] = useState('');
  const [category, setCategory] = useState(activeCategory);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const fileInputRef = useRef(null);
  const localTextareaRef = useRef(null);
  const resolvedRef = textareaRef || localTextareaRef;

  useEffect(() => {
    setCategory(activeCategory);
  }, [activeCategory]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleTabSwitch = (nextCategory) => {
    setCategory(nextCategory);
    if (onCategoryChange) {
      onCategoryChange(nextCategory);
    }
  };

  const clearSelectedImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    setError('');
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Invalid file type. Please choose a JPG, PNG, WEBP, or GIF image.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('Image size must be 5 MB or smaller.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleEmojiPick = (emoji) => {
    const next = text + emoji;
    if (next.length <= MAX_TEXT_LENGTH) {
      setText(next);
      setError('');
    }
    setShowEmojiPicker(false);
    resolvedRef.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = text.trim();
    if (!trimmed && !imageFile) {
      setError('Please write something or attach an image before posting.');
      return;
    }

    if (trimmed.length > MAX_TEXT_LENGTH) {
      setError(`Post text cannot exceed ${MAX_TEXT_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('text', trimmed);
      formData.append('category', category);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const data = await postService.createPost(formData);
      setText('');
      clearSelectedImage();
      setShowEmojiPicker(false);
      recordPostCreated();

      if (onPostCreated) {
        onPostCreated(data.post);
      }
      if (showToast) {
        showToast('Post published successfully!', 'success');
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to publish post.'));
    } finally {
      setSubmitting(false);
    }
  };

  const isPublishReady = (text.trim().length > 0 || Boolean(imageFile)) && !submitting;

  return (
    <section className="create-post-card" aria-label="Create Post">
      <div className="create-post__header">
        <h2 className="create-post__title">Create Post</h2>

        <div className="segmented-tabs" role="tablist" aria-label="Post type">
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            className={`segmented-tab ${
              category === 'all' ? 'segmented-tab--active' : ''
            }`}
            onClick={() => handleTabSwitch('all')}
          >
            All Posts
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={category === 'promotion'}
            className={`segmented-tab ${
              category === 'promotion' ? 'segmented-tab--active' : ''
            }`}
            onClick={() => handleTabSwitch('promotion')}
          >
            Promotions
          </button>
        </div>
      </div>

      <div className="create-post__hint">
        <Star size={14} fill="#f59e0b" color="#f59e0b" />
        <span>First post of the day gets +100 Points!</span>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <textarea
          ref={resolvedRef}
          className="create-post__textarea"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError('');
          }}
          placeholder="What's on your mind?"
          maxLength={MAX_TEXT_LENGTH}
          aria-label="What's on your mind?"
        />

        {text.length > 0 && (
          <div
            className={`create-post__char-count ${
              text.length > 1850 ? 'create-post__char-count--warn' : ''
            }`}
          >
            {text.length} / {MAX_TEXT_LENGTH}
          </div>
        )}

        {previewUrl && (
          <div className="image-preview-box">
            <img src={previewUrl} alt="Selected upload preview" />
            <button
              type="button"
              className="image-preview-remove"
              onClick={clearSelectedImage}
              aria-label="Remove selected image"
              title="Remove image"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="create-post__toolbar">
          <div className="create-post__actions">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageSelect}
              className="sr-only"
              aria-label="Upload image"
            />
            <button
              type="button"
              className="composer-icon-btn"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Add image"
              title="Upload Image (max 5 MB)"
            >
              <ImageIcon size={20} />
            </button>

            <button
              type="button"
              className={`composer-icon-btn ${
                showEmojiPicker ? 'composer-icon-btn--active' : ''
              }`}
              onClick={() => setShowEmojiPicker((prev) => !prev)}
              aria-label="Insert emoji"
              title="Add Emoji"
            >
              <Smile size={20} />
            </button>

            <button
              type="button"
              className={`composer-icon-btn ${
                category === 'promotion' ? 'composer-icon-btn--active' : ''
              }`}
              onClick={() =>
                handleTabSwitch(category === 'promotion' ? 'all' : 'promotion')
              }
              aria-pressed={category === 'promotion'}
              title="Toggle Promotion post"
            >
              <Megaphone size={19} />
              <span>Promote</span>
            </button>
          </div>

          {showEmojiPicker && (
            <div className="emoji-popover" role="dialog" aria-label="Emoji picker">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="emoji-btn"
                  onClick={() => handleEmojiPick(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          <button
            type="submit"
            className="btn btn--primary"
            disabled={!isPublishReady}
          >
            {submitting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>
    </section>
  );
});

export default CreatePost;
