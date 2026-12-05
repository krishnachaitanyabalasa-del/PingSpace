import { useEffect, useState } from 'react';
import { ImagePlus, Loader2, Save, X } from 'lucide-react';
import ThemeSelector from '@/components/ThemeSelector';
import UserAvatar from '@/components/UserAvatar';

const ALLOWED_AVATAR_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const ProfileModal = ({ open, user, onClose, onSave }) => {
  const [form, setForm] = useState({
    name: user?.name || '',
    username: user?.username || '',
    profilePicture: user?.profilePicture || '',
    bio: user?.bio || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && user) {
      setForm({
        name: user.name || '',
        username: user.username || '',
        profilePicture: user.profilePicture || '',
        bio: user.bio || '',
      });
      setError('');
    }
  }, [open, user]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setError('Please select a valid image file (PNG, JPG, WEBP, or GIF).');
      return;
    }

    if (file.size > 1_000_000) {
      setError('Image must be smaller than 1 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setError('');
      setForm((prev) => ({ ...prev, profilePicture: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave({
        name: form.name.trim(),
        profilePicture: form.profilePicture.trim(),
        bio: form.bio.trim(),
        ...(form.username.trim() ? { username: form.username.trim().toLowerCase() } : {}),
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-ps-toast ps-scroll max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-sky-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-sky-100 bg-sky-50/90 px-5 py-4 backdrop-blur-sm sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div>
            <h2
              id="profile-modal-title"
              className="font-display text-base font-bold text-slate-900 dark:text-white"
            >
              Profile &amp; Settings
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Manage your account info and theme preference
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile and settings dialog"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-sky-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
          <ThemeSelector compact />

          <div className="flex items-center gap-4 pt-1">
            <UserAvatar
              src={form.profilePicture}
              name={form.name}
              size="xl"
              showStatus
              isOnline
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {user?.name}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user?.email}
              </p>
              <label className="mt-2.5 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700">
                <ImagePlus className="h-3.5 w-3.5" />
                Upload Photo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Display Name
              </label>
              <input
                id="modal-name"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-sky-200 bg-sky-50/50 px-3 py-2 text-base text-slate-900 focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:border-sky-500 dark:focus:bg-slate-950 dark:focus:ring-sky-500/20"
              />
            </div>
            <div>
              <label
                htmlFor="modal-username"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Username
              </label>
              <input
                id="modal-username"
                type="text"
                value={form.username}
                onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                placeholder="lowercase_handle"
                className="mt-1 w-full rounded-xl border border-sky-200 bg-sky-50/50 px-3 py-2 text-base text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-sky-500 dark:focus:bg-slate-950 dark:focus:ring-sky-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-bio"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Bio
            </label>
            <textarea
              id="modal-bio"
              rows={3}
              maxLength={200}
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              placeholder="Tell friends what you're working on..."
              className="mt-1 w-full resize-none rounded-xl border border-sky-200 bg-sky-50/50 px-3 py-2 text-base text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-sky-500 dark:focus:bg-slate-950 dark:focus:ring-sky-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl border border-sky-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sky-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileModal;
