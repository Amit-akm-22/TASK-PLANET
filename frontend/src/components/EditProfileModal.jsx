import { useEffect, useRef, useState } from 'react';
import { Camera, Trash2, X } from 'lucide-react';
import { userService } from '../services/userService';
import { getErrorMessage } from '../services/api';
import { Avatar } from './Avatar';

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];
const MAX_SIZE = 5 * 1024 * 1024;

export default function EditProfileModal({ user, onClose, onSaved }) {
  const [name, setName] = useState(user?.name || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setError('');
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please select a JPG, PNG, WEBP, or GIF image.');
      return;
    }
    if (file.size > MAX_SIZE) {
      setError('Avatar image must be 5 MB or smaller.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setAvatarFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setRemoveAvatar(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 60) {
      setError('Full name must be between 2 and 60 characters.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('name', trimmedName);
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      } else if (removeAvatar) {
        formData.append('removeAvatar', 'true');
      }

      const data = await userService.updateProfile(formData);
      onSaved(data.user);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const previewUser = {
    ...user,
    name: name || user?.name,
    avatar: removeAvatar ? '' : previewUrl || user?.avatar,
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Edit profile"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bottom-sheet">
        <div className="sheet-handle" />
        <div className="sheet-header">
          <h3 className="sheet-header__title">Edit Profile</h3>
          <button
            type="button"
            className="sheet-close-btn"
            onClick={onClose}
            aria-label="Close edit profile"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="sheet-body" style={{ gap: 16 }}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Avatar user={previewUser} size="lg" />

              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Choose profile avatar"
                />
                <button
                  type="button"
                  className="btn btn--outline"
                  style={{ padding: '7px 14px', fontSize: 13 }}
                  onClick={() => fileRef.current?.click()}
                >
                  <Camera size={15} />
                  <span>Change Avatar</span>
                </button>

                {(previewUser.avatar || avatarFile) && (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    style={{ padding: '7px 12px', fontSize: 13 }}
                    onClick={() => {
                      if (previewUrl) URL.revokeObjectURL(previewUrl);
                      setAvatarFile(null);
                      setPreviewUrl('');
                      setRemoveAvatar(true);
                      if (fileRef.current) fileRef.current.value = '';
                    }}
                  >
                    <Trash2 size={14} />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="edit-profile-name">Full Name</label>
              <input
                id="edit-profile-name"
                type="text"
                className="input-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={60}
                required
              />
            </div>

            {error && (
              <div className="alert alert--error" role="alert">
                <span>{error}</span>
              </div>
            )}
          </div>

          <div
            className="sheet-footer"
            style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}
          >
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
