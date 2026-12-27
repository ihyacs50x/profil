import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_PORTFOLIO_DATA, DEFAULT_PROFILE_PHOTO } from '../data/defaultData';
import type { AppItem, ArticleItem, PortfolioData } from '../types/portfolio';
import {
  compressImageFile,
  downloadProfilePhoto,
  exportPortfolioJson,
  formatIndonesianDate,
  normalizeUrl,
  parseImportedJsonFile,
} from '../utils/storage';
import { ProfileAvatar } from './ProfileAvatar';

type AdminTab = 'profil' | 'karya' | 'artikel' | 'data';

interface AdminPanelProps {
  open: boolean;
  data: PortfolioData;
  onSaveData: (nextData: PortfolioData) => { ok: boolean; error?: string };
  onClose: () => void;
}

interface Notice {
  type: 'success' | 'error';
  message: string;
}

export function AdminPanel({ open, data, onSaveData, onClose }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('profil');
  const [notice, setNotice] = useState<Notice | null>(null);

  // Profile state
  const [profileName, setProfileName] = useState(data.profile.name);
  const [profileDesc, setProfileDesc] = useState(data.profile.description);
  const [profilePhoto, setProfilePhoto] = useState(data.profile.photoUrl);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Apps form state
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [isAppFormOpen, setIsAppFormOpen] = useState(false);
  const [appTitle, setAppTitle] = useState('');
  const [appDesc, setAppDesc] = useState('');
  const [appUrl, setAppUrl] = useState('');
  const [confirmDeleteAppId, setConfirmDeleteAppId] = useState<string | null>(null);

  // Articles form state
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [isArticleFormOpen, setIsArticleFormOpen] = useState(false);
  const [articleTitle, setArticleTitle] = useState('');
  const [articleDate, setArticleDate] = useState(new Date().toISOString().slice(0, 10));
  const [articleContent, setArticleContent] = useState('');
  const [confirmDeleteArticleId, setConfirmDeleteArticleId] = useState<string | null>(null);

  // PIN form state
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');

  // Import/reset state
  const importInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
  };

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!open) return;
    setProfileName(data.profile.name);
    setProfileDesc(data.profile.description);
    setProfilePhoto(data.profile.photoUrl);
  }, [open, data.profile]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  // Profile handlers
  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIsProcessingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 640, 0.85);
      setProfilePhoto(compressed);
      showNotice('success', 'Foto berhasil dimuat. Klik "Simpan Profil" untuk menyimpan.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Gagal memproses gambar yang dipilih.'
      );
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleSaveProfile = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = profileName.trim();
    if (!trimmedName) {
      showNotice('error', 'Nama lengkap tidak boleh kosong.');
      return;
    }
    const result = onSaveData({
      ...data,
      profile: {
        name: trimmedName,
        description: profileDesc.trim(),
        photoUrl: profilePhoto || DEFAULT_PROFILE_PHOTO,
      },
    });
    if (result.ok) {
      showNotice('success', 'Perubahan profil berhasil disimpan.');
    } else {
      showNotice('error', result.error ?? 'Gagal menyimpan profil.');
    }
  };

  const handleDownloadCurrentPhoto = async () => {
    const ok = await downloadProfilePhoto(profilePhoto, profileName);
    if (!ok) {
      showNotice('error', 'Foto profil belum dapat diunduh.');
    }
  };

  // App handlers
  const openNewAppForm = () => {
    setEditingAppId(null);
    setAppTitle('');
    setAppDesc('');
    setAppUrl('');
    setIsAppFormOpen(true);
    setConfirmDeleteAppId(null);
  };

  const openEditAppForm = (app: AppItem) => {
    setEditingAppId(app.id);
    setAppTitle(app.title);
    setAppDesc(app.description);
    setAppUrl(app.demoUrl);
    setIsAppFormOpen(true);
    setConfirmDeleteAppId(null);
  };

  const cancelAppForm = () => {
    setIsAppFormOpen(false);
    setEditingAppId(null);
    setAppTitle('');
    setAppDesc('');
    setAppUrl('');
  };

  const handleSaveApp = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedTitle = appTitle.trim();
    const normalizedUrl = normalizeUrl(appUrl);
    if (!trimmedTitle) {
      showNotice('error', 'Judul aplikasi wajib diisi.');
      return;
    }
    try {
      const parsed = new URL(normalizedUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('invalid protocol');
      }
    } catch {
      showNotice('error', 'Masukkan link demo yang valid (misalnya https://...).');
      return;
    }

    const nextApps = editingAppId
      ? data.apps.map((item) =>
          item.id === editingAppId
            ? {
                ...item,
                title: trimmedTitle,
                description: appDesc.trim(),
                demoUrl: normalizedUrl,
              }
            : item
        )
      : [
          ...data.apps,
          {
            id: `app-${Date.now()}`,
            title: trimmedTitle,
            description: appDesc.trim(),
            demoUrl: normalizedUrl,
          },
        ];

    const result = onSaveData({ ...data, apps: nextApps });
    if (result.ok) {
      showNotice(
        'success',
        editingAppId ? 'Data aplikasi diperbarui.' : 'Aplikasi baru ditambahkan.'
      );
      cancelAppForm();
    } else {
      showNotice('error', result.error ?? 'Gagal menyimpan data aplikasi.');
    }
  };

  const handleDeleteApp = (id: string) => {
    const nextApps = data.apps.filter((item) => item.id !== id);
    const result = onSaveData({ ...data, apps: nextApps });
    if (result.ok) {
      showNotice('success', 'Aplikasi telah dihapus.');
      setConfirmDeleteAppId(null);
    } else {
      showNotice('error', result.error ?? 'Gagal menghapus aplikasi.');
    }
  };

  // Article handlers
  const openNewArticleForm = () => {
    setEditingArticleId(null);
    setArticleTitle('');
    setArticleDate(new Date().toISOString().slice(0, 10));
    setArticleContent('');
    setIsArticleFormOpen(true);
    setConfirmDeleteArticleId(null);
  };

  const openEditArticleForm = (article: ArticleItem) => {
    setEditingArticleId(article.id);
    setArticleTitle(article.title);
    setArticleDate(article.date);
    setArticleContent(article.content);
    setIsArticleFormOpen(true);
    setConfirmDeleteArticleId(null);
  };

  const cancelArticleForm = () => {
    setIsArticleFormOpen(false);
    setEditingArticleId(null);
    setArticleTitle('');
    setArticleDate(new Date().toISOString().slice(0, 10));
    setArticleContent('');
  };

  const handleSaveArticle = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedTitle = articleTitle.trim();
    const trimmedContent = articleContent.trim();
    if (!trimmedTitle) {
      showNotice('error', 'Judul artikel wajib diisi.');
      return;
    }
    if (!trimmedContent) {
      showNotice('error', 'Isi artikel tidak boleh kosong.');
      return;
    }
    const safeDate = articleDate.trim() || new Date().toISOString().slice(0, 10);

    const nextArticles = editingArticleId
      ? data.articles.map((item) =>
          item.id === editingArticleId
            ? { ...item, title: trimmedTitle, date: safeDate, content: trimmedContent }
            : item
        )
      : [
          {
            id: `art-${Date.now()}`,
            title: trimmedTitle,
            date: safeDate,
            content: trimmedContent,
          },
          ...data.articles,
        ];

    const result = onSaveData({ ...data, articles: nextArticles });
    if (result.ok) {
      showNotice(
        'success',
        editingArticleId ? 'Artikel berhasil diperbarui.' : 'Artikel baru diterbitkan.'
      );
      cancelArticleForm();
    } else {
      showNotice('error', result.error ?? 'Gagal menyimpan artikel.');
    }
  };

  const handleDeleteArticle = (id: string) => {
    const nextArticles = data.articles.filter((item) => item.id !== id);
    const result = onSaveData({ ...data, articles: nextArticles });
    if (result.ok) {
      showNotice('success', 'Artikel telah dihapus.');
      setConfirmDeleteArticleId(null);
    } else {
      showNotice('error', result.error ?? 'Gagal menghapus artikel.');
    }
  };

  // PIN & Data handlers
  const handleUpdatePin = (event: React.FormEvent) => {
    event.preventDefault();
    if (currentPin.trim() !== data.adminPin) {
      showNotice('error', 'PIN lama tidak sesuai.');
      return;
    }
    if (newPin.trim().length < 4) {
      showNotice('error', 'PIN baru minimal 4 karakter.');
      return;
    }
    if (newPin.trim() !== confirmNewPin.trim()) {
      showNotice('error', 'Konfirmasi PIN baru tidak cocok.');
      return;
    }

    const result = onSaveData({ ...data, adminPin: newPin.trim() });
    if (result.ok) {
      setCurrentPin('');
      setNewPin('');
      setConfirmNewPin('');
      showNotice('success', 'PIN admin berhasil diperbarui.');
    } else {
      showNotice('error', result.error ?? 'Gagal menyimpan PIN baru.');
    }
  };

  const handleExport = () => {
    exportPortfolioJson(data);
    showNotice('success', 'File cadangan JSON berhasil diunduh.');
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const { data: imported, error } = await parseImportedJsonFile(file);
    if (error || !imported) {
      showNotice('error', error ?? 'Gagal mengimpor file JSON.');
      return;
    }

    const result = onSaveData(imported);
    if (result.ok) {
      setProfileName(imported.profile.name);
      setProfileDesc(imported.profile.description);
      setProfilePhoto(imported.profile.photoUrl);
      showNotice('success', 'Data portofolio berhasil dipulihkan dari file JSON.');
    } else {
      showNotice('error', result.error ?? 'Gagal menyimpan data hasil impor.');
    }
  };

  const handleResetDefaults = () => {
    const result = onSaveData(DEFAULT_PORTFOLIO_DATA);
    if (result.ok) {
      setProfileName(DEFAULT_PORTFOLIO_DATA.profile.name);
      setProfileDesc(DEFAULT_PORTFOLIO_DATA.profile.description);
      setProfilePhoto(DEFAULT_PORTFOLIO_DATA.profile.photoUrl);
      setConfirmReset(false);
      showNotice('success', 'Data dikembalikan ke pengaturan awal.');
    } else {
      showNotice('error', result.error ?? 'Gagal mereset data.');
    }
  };

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'profil', label: 'Profil' },
    { id: 'karya', label: 'Karya' },
    { id: 'artikel', label: 'Artikel' },
    { id: 'data', label: 'Data & PIN' },
  ];

  const sortedArticles = [...data.articles].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-zinc-950/60 dark:bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      onClick={onClose}
    >
      <div
        className="w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-3xl flex flex-col sm:rounded-2xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border-0 sm:border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="min-w-0">
            <h2
              id="admin-panel-title"
              className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 truncate"
            >
              Panel Admin
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Kelola profil, karya aplikasi, artikel, dan cadangan data lokal.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Kunci & Tutup</span>
            </button>
          </div>
        </div>

        {/* Segmented Tab Bar */}
        <div className="px-5 sm:px-7 py-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 shrink-0 overflow-x-auto">
          <div
            role="tablist"
            aria-label="Bagian panel admin"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800/80"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setNotice(null);
                  }}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback Notice */}
        {notice && (
          <div
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`mx-5 sm:mx-7 mt-4 px-4 py-2.5 rounded-lg text-sm flex items-center justify-between gap-3 shrink-0 ${
              notice.type === 'success'
                ? 'bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200 border border-teal-200 dark:border-teal-800/80'
                : 'bg-red-50 text-red-900 dark:bg-red-950/60 dark:text-red-200 border border-red-200 dark:border-red-800/80'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {notice.type === 'success' && <Check className="h-4 w-4 shrink-0" />}
              <span className="truncate sm:whitespace-normal">{notice.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Tutup pemberitahuan"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6">
          {/* TAB 1: PROFIL */}
          {activeTab === 'profil' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-6 border-b border-zinc-200 dark:border-zinc-800">
                <ProfileAvatar
                  src={profilePhoto}
                  name={profileName || data.profile.name}
                  sizeClass="h-24 w-24"
                />
                <div className="space-y-3 min-w-0">
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Unggah foto dari galeri HP atau komputer. Gambar otomatis diringkas agar ringan disimpan.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isProcessingPhoto}
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-60 whitespace-nowrap"
                    >
                      <Upload className="h-4 w-4" />
                      <span>{isProcessingPhoto ? 'Memproses...' : 'Unggah Foto'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadCurrentPhoto}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
                    >
                      <Download className="h-4 w-4" />
                      <span>Unduh</span>
                    </button>
                    {profilePhoto !== DEFAULT_PROFILE_PHOTO && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfilePhoto(DEFAULT_PROFILE_PHOTO);
                          showNotice(
                            'success',
                            'Foto dikembalikan ke emblem bawaan. Klik "Simpan Profil".'
                          );
                        }}
                        className="px-3 py-2 text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap"
                      >
                        Pakai Default
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="profile-name-input"
                    className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="profile-name-input"
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700 dark:focus:border-teal-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-desc-input"
                    className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                  >
                    Deskripsi Singkat
                  </label>
                  <textarea
                    id="profile-desc-input"
                    rows={4}
                    value={profileDesc}
                    onChange={(e) => setProfileDesc(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 p-3.5 text-sm leading-relaxed text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700 dark:focus:border-teal-400"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-medium rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors whitespace-nowrap"
                >
                  Simpan Profil
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: KARYA APLIKASI */}
          {activeTab === 'karya' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-zinc-600 dark:text-zinc-400 tabular-nums">
                  {data.apps.length} karya aplikasi tersimpan
                </p>
                {!isAppFormOpen && (
                  <button
                    type="button"
                    onClick={openNewAppForm}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambah Aplikasi</span>
                  </button>
                )}
              </div>

              {isAppFormOpen && (
                <form
                  onSubmit={handleSaveApp}
                  className="rounded-xl p-5 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 space-y-4"
                >
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {editingAppId ? 'Edit Karya Aplikasi' : 'Tambah Karya Aplikasi Baru'}
                  </h3>

                  <div>
                    <label
                      htmlFor="app-title-input"
                      className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      Judul Aplikasi
                    </label>
                    <input
                      id="app-title-input"
                      type="text"
                      required
                      value={appTitle}
                      onChange={(e) => setAppTitle(e.target.value)}
                      placeholder="Contoh: Aplikasi Presensi Kelas"
                      className="w-full h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="app-desc-input"
                      className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      Deskripsi Aplikasi
                    </label>
                    <textarea
                      id="app-desc-input"
                      rows={3}
                      value={appDesc}
                      onChange={(e) => setAppDesc(e.target.value)}
                      placeholder="Jelaskan kegunaan singkat aplikasi ini..."
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="app-url-input"
                      className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      Link Demo
                    </label>
                    <input
                      id="app-url-input"
                      type="text"
                      required
                      value={appUrl}
                      onChange={(e) => setAppUrl(e.target.value)}
                      placeholder="https://contoh.github.io/aplikasi/"
                      className="w-full h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={cancelAppForm}
                      className="px-4 py-2 text-sm font-medium rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 text-sm font-medium rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              )}

              <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-b border-zinc-200 dark:border-zinc-800">
                {data.apps.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    Belum ada karya aplikasi. Klik &ldquo;Tambah Aplikasi&rdquo; untuk memulai.
                  </p>
                ) : (
                  data.apps.map((app) => (
                    <div
                      key={app.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {app.title}
                        </h3>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
                          {app.description}
                        </p>
                        <p className="text-xs text-teal-700 dark:text-teal-400 truncate">
                          {app.demoUrl}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {confirmDeleteAppId === app.id ? (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-zinc-600 dark:text-zinc-400">
                              Hapus?
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteApp(app.id)}
                              className="px-3 py-1.5 text-xs font-medium rounded-md bg-red-600 hover:bg-red-700 text-white transition-colors"
                            >
                              Ya
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAppId(null)}
                              className="px-3 py-1.5 text-xs font-medium rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditAppForm(app)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAppId(app.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: ARTIKEL */}
          {activeTab === 'artikel' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-zinc-600 dark:text-zinc-400 tabular-nums">
                  {data.articles.length} artikel tersimpan
                </p>
                {!isArticleFormOpen && (
                  <button
                    type="button"
                    onClick={openNewArticleForm}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tulis Artikel</span>
                  </button>
                )}
              </div>

              {isArticleFormOpen && (
                <form
                  onSubmit={handleSaveArticle}
                  className="rounded-xl p-5 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 space-y-4"
                >
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {editingArticleId ? 'Edit Artikel' : 'Tulis Artikel Baru'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="article-title-input"
                        className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                      >
                        Judul Artikel
                      </label>
                      <input
                        id="article-title-input"
                        type="text"
                        required
                        value={articleTitle}
                        onChange={(e) => setArticleTitle(e.target.value)}
                        placeholder="Judul tulisan Anda"
                        className="w-full h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="article-date-input"
                        className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                      >
                        Tanggal
                      </label>
                      <input
                        id="article-date-input"
                        type="date"
                        required
                        value={articleDate}
                        onChange={(e) => setArticleDate(e.target.value)}
                        className="w-full h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 text-sm text-zinc-900 dark:text-zinc-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="article-content-input"
                      className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      Isi Artikel
                    </label>
                    <textarea
                      id="article-content-input"
                      rows={8}
                      required
                      value={articleContent}
                      onChange={(e) => setArticleContent(e.target.value)}
                      placeholder="Tulis isi artikel di sini. Pisahkan paragraf dengan satu baris kosong..."
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3.5 text-sm leading-relaxed text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={cancelArticleForm}
                      className="px-4 py-2 text-sm font-medium rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 text-sm font-medium rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors"
                    >
                      Simpan Artikel
                    </button>
                  </div>
                </form>
              )}

              <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-b border-zinc-200 dark:border-zinc-800">
                {sortedArticles.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    Belum ada artikel. Klik &ldquo;Tulis Artikel&rdquo; untuk menambahkan tulisan pertama.
                  </p>
                ) : (
                  sortedArticles.map((article) => (
                    <div
                      key={article.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {formatIndonesianDate(article.date)}
                        </p>
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {article.title}
                        </h3>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
                          {article.content}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {confirmDeleteArticleId === article.id ? (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-zinc-600 dark:text-zinc-400">
                              Hapus?
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteArticle(article.id)}
                              className="px-3 py-1.5 text-xs font-medium rounded-md bg-red-600 hover:bg-red-700 text-white transition-colors"
                            >
                              Ya
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteArticleId(null)}
                              className="px-3 py-1.5 text-xs font-medium rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditArticleForm(article)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteArticleId(article.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: DATA & PIN */}
          {activeTab === 'data' && (
            <div className="space-y-8">
              {/* Backup & Restore JSON */}
              <section className="space-y-4 pb-8 border-b border-zinc-200 dark:border-zinc-800">
                <div>
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    Cadangan Data (Ekspor / Impor JSON)
                  </h3>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    Data disimpan di penyimpanan lokal browser (LocalStorage). Unduh file JSON secara berkala agar data tetap aman saat cache browser dibersihkan atau dipindah ke perangkat lain.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleExport}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors whitespace-nowrap"
                  >
                    <Download className="h-4 w-4" />
                    <span>Ekspor JSON</span>
                  </button>

                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Impor JSON</span>
                  </button>

                  {confirmReset ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-600 dark:text-zinc-400">
                        Reset ke data awal?
                      </span>
                      <button
                        type="button"
                        onClick={handleResetDefaults}
                        className="px-3 py-2 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors"
                      >
                        Ya, Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-3 py-2 text-xs font-medium rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Reset Data Awal</span>
                    </button>
                  )}
                </div>
              </section>

              {/* Change PIN */}
              <section className="space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    Ubah PIN Admin
                  </h3>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    Gunakan kombinasi minimal 4 angka atau huruf yang mudah Anda ingat.
                  </p>
                </div>

                <form onSubmit={handleUpdatePin} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="current-pin-input"
                      className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      PIN Lama
                    </label>
                    <input
                      id="current-pin-input"
                      type="password"
                      inputMode="numeric"
                      value={currentPin}
                      onChange={(e) => setCurrentPin(e.target.value)}
                      placeholder="••••••"
                      className="w-full h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 text-sm text-zinc-900 dark:text-zinc-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-pin-input"
                      className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      PIN Baru
                    </label>
                    <input
                      id="new-pin-input"
                      type="password"
                      inputMode="numeric"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                      placeholder="Min. 4 karakter"
                      className="w-full h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 text-sm text-zinc-900 dark:text-zinc-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-pin-input"
                      className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      Ulangi PIN Baru
                    </label>
                    <input
                      id="confirm-pin-input"
                      type="password"
                      inputMode="numeric"
                      value={confirmNewPin}
                      onChange={(e) => setConfirmNewPin(e.target.value)}
                      placeholder="Ulangi PIN baru"
                      className="w-full h-11 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 text-sm text-zinc-900 dark:text-zinc-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700/30 dark:focus:ring-teal-400/30 focus:border-teal-700"
                    />
                  </div>

                  <div className="sm:col-span-3 flex justify-end pt-1">
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-sm font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 transition-colors whitespace-nowrap"
                    >
                      Simpan PIN Baru
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
