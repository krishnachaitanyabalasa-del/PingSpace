import { useState } from 'react';
import { CheckCircle2, ImagePlus, Loader2, Save } from 'lucide-react';
import { updateMyProfile } from '@/api/userApi';
import UserAvatar from '@/components/UserAvatar';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';

const ALLOWED_AVATAR_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    username: user?.username || '',
    profilePicture: user?.profilePicture || '',
    bio: user?.bio || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setError({ message: 'Please select a valid image file (PNG, JPG, WEBP, GIF).' });
      return;
    }

    if (file.size > 1_000_000) {
      setError({ message: 'Image must be smaller than 1 MB.' });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setError(null);
      setForm((prev) => ({ ...prev, profilePicture: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMessage('');

    try {
      const payload = {
        name: form.name.trim(),
        profilePicture: form.profilePicture.trim(),
        bio: form.bio.trim(),
        ...(form.username.trim() ? { username: form.username.trim() } : {}),
      };

      const response = await updateMyProfile(payload);
      setUser(response.data?.user || user);
      const msg = response.message || 'Profile updated successfully';
      setSuccessMessage(msg);
      toast.success('Profile updated', msg);
    } catch (err) {
      setError(err);
      toast.error('Failed to update profile', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="rounded-3xl border border-sky-200/80 bg-white p-8 shadow-xl shadow-sky-900/5">
        <div className="flex flex-wrap items-center gap-5 border-b border-sky-100 pb-6">
          <UserAvatar
            src={form.profilePicture}
            name={form.name || user?.name}
            size="xl"
            showStatus
            isOnline
          />

          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-bold text-slate-900">{user?.name}</h1>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100">
              <ImagePlus className="h-4 w-4 text-sky-600" />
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
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
            <p className="font-semibold">{error.message}</p>
            {Array.isArray(error.details) && error.details.length > 0 && (
              <ul className="mt-1.5 list-disc pl-5 text-xs text-rose-600">
                {error.details.map((item, idx) => (
                  <li key={`${item.field}-${idx}`}>
                    {item.field}: {item.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {successMessage && (
          <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="block text-xs font-semibold text-slate-700">
                Display Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={form.name}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-xl border border-sky-200 bg-sky-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="username" className="block text-xs font-semibold text-slate-700">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                value={form.username}
                onChange={handleChange}
                placeholder="lowercase_handle"
                className="mt-1.5 w-full rounded-xl border border-sky-200 bg-sky-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profilePicture"
              className="block text-xs font-semibold text-slate-700"
            >
              Profile Picture URL
            </label>
            <input
              id="profilePicture"
              name="profilePicture"
              type="text"
              value={form.profilePicture}
              onChange={handleChange}
              placeholder="https://example.com/avatar.png"
              className="mt-1.5 w-full rounded-xl border border-sky-200 bg-sky-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bio" className="block text-xs font-semibold text-slate-700">
              Bio
            </label>
            <textarea
              id="bio"
              name="bio"
              rows={3}
              maxLength={200}
              value={form.bio}
              onChange={handleChange}
              placeholder="Tell friends what you're up to..."
              className="mt-1.5 w-full rounded-xl border border-sky-200 bg-sky-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </section>
    </div>
  );
};

export default ProfilePage;
