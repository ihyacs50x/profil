import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Download,
  Lock,
  Moon,
  Sun,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AdminPinModal } from './components/AdminPinModal';
import { ArticleModal } from './components/ArticleModal';
import { ProfileAvatar } from './components/ProfileAvatar';
import type { ArticleItem, PortfolioData, ThemeMode } from './types/portfolio';
import {
  THEME_STORAGE_KEY,
  downloadProfilePhoto,
  formatIndonesianDate,
  loadPortfolioData,
  savePortfolioData,
} from './utils/storage';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export default function App() {
  const [data, setData] = useState<PortfolioData>(() => loadPortfolioData());
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [hasManualTheme, setHasManualTheme] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' || saved === 'light';
    } catch {
      return false;
    }
  });

  const [selectedArticle, setSelectedArticle] = useState<ArticleItem | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [downloadFeedback, setDownloadFeedback] = useState<'idle' | 'done' | 'error'>('idle');

  // Apply .dark class whenever theme state changes
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Listen to OS/browser dark mode changes when user hasn't forced a manual override
  useEffect(() => {
    if (hasManualTheme) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setTheme(event.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [hasManualTheme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
    setHasManualTheme(true);
  }, []);

  const handleSaveData = useCallback((nextData: PortfolioData) => {
    const result = savePortfolioData(nextData);
    if (result.ok) {
      setData(nextData);
    }
    return result;
  }, []);

  const handleDownloadPhoto = async () => {
    const ok = await downloadProfilePhoto(data.profile.photoUrl, data.profile.name);
    setDownloadFeedback(ok ? 'done' : 'error');
    window.setTimeout(() => setDownloadFeedback('idle'), 2800);
  };

  const sortedArticles = useMemo(
    () => [...data.articles].sort((a, b) => b.date.localeCompare(a.date)),
    [data.articles]
  );

  const shortBrandName = useMemo(() => {
    return data.profile.name.replace(/,.*$/, '').trim() || 'Portofolio';
  }, [data.profile.name]);

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 transition-colors duration-200">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/90 dark:bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#profil"
            className="text-sm sm:text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0 truncate max-w-[55vw] sm:max-w-none"
          >
            {shortBrandName}
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden sm:flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-400"
          >
            <a
              href="#profil"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Profil
            </a>
            <a
              href="#karya"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Karya
            </a>
            <a
              href="#artikel"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Artikel
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
              title={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
              className="inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  <span>Terang</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-zinc-600" />
                  <span>Gelap</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-5 sm:px-8">
        {/* Bagian Profil */}
        <section
          id="profil"
          className="py-14 sm:py-20 border-b border-zinc-200 dark:border-zinc-800 scroll-mt-16"
        >
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8 sm:gap-12 text-center sm:text-left">
            <div className="flex flex-col items-center gap-4 shrink-0">
              <ProfileAvatar
                src={data.profile.photoUrl}
                name={data.profile.name}
                sizeClass="h-32 w-32 sm:h-40 sm:w-40"
              />
              <button
                type="button"
                onClick={handleDownloadPhoto}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-teal-700/50 dark:hover:border-teal-400/50 hover:text-teal-800 dark:hover:text-teal-300 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                {downloadFeedback === 'done' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                    <span>Foto Terunduh</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh Foto Profil</span>
                  </>
                )}
              </button>
              {downloadFeedback === 'error' && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  Gagal mengunduh foto.
                </p>
              )}
            </div>

            <div className="flex flex-col justify-center sm:pt-3 max-w-2xl">
              <h1 className="text-3xl sm:text-4xl md:text-[2.75rem] font-semibold tracking-tight leading-[1.15] text-zinc-900 dark:text-zinc-50">
                {data.profile.name}
              </h1>
              <p className="mt-5 text-base sm:text-[17px] leading-[1.7] text-zinc-600 dark:text-zinc-300 max-w-[60ch] mx-auto sm:mx-0">
                {data.profile.description}
              </p>
            </div>
          </div>
        </section>

        {/* Etalase Karya Aplikasi */}
        <section
          id="karya"
          className="py-14 sm:py-20 border-b border-zinc-200 dark:border-zinc-800 scroll-mt-16"
        >
          <div className="flex items-baseline justify-between gap-4 mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              Karya Aplikasi
            </h2>
            <span className="text-sm text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
              {data.apps.length} aplikasi
            </span>
          </div>

          {data.apps.length === 0 ? (
            <p className="py-10 text-sm text-zinc-500 dark:text-zinc-400">
              Belum ada karya aplikasi yang ditampilkan.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.apps.map((app, index) => (
                <article
                  key={app.id}
                  className="flex flex-col rounded-2xl p-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 tabular-nums mb-3">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="text-lg font-semibold tracking-tight leading-snug text-zinc-900 dark:text-zinc-50">
                    {app.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 flex-1">
                    {app.description}
                  </p>
                  <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                    <a
                      href={app.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                      <span>Buka Demo</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Daftar Artikel */}
        <section id="artikel" className="py-14 sm:py-20 scroll-mt-16">
          <div className="flex items-baseline justify-between gap-4 mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              Artikel
            </h2>
            <span className="text-sm text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
              {sortedArticles.length} tulisan
            </span>
          </div>

          {sortedArticles.length === 0 ? (
            <p className="py-10 text-sm text-zinc-500 dark:text-zinc-400">
              Belum ada artikel yang diterbitkan.
            </p>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-b border-zinc-200 dark:border-zinc-800">
              {sortedArticles.map((article) => {
                const excerpt = article.content.replace(/\s+/g, ' ').trim();
                return (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => setSelectedArticle(article)}
                    className="w-full text-left py-6 sm:py-7 group flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400 rounded-md"
                  >
                    <div className="min-w-0 max-w-2xl">
                      <time
                        dateTime={article.date}
                        className="block text-xs text-zinc-500 dark:text-zinc-400 tabular-nums mb-1.5"
                      >
                        {formatIndonesianDate(article.date)}
                      </time>
                      <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                        {article.title}
                      </h3>
                      <p className="mt-2 font-serif text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                        {excerpt}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-zinc-500 dark:text-zinc-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors whitespace-nowrap shrink-0 sm:pt-5">
                      <span>Baca</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Footer dengan ikon gembok kecil tersembunyi untuk Admin */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 mt-auto">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 py-6 flex items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 truncate">
            © {new Date().getFullYear()} {data.profile.name}
          </p>

          <button
            type="button"
            onClick={() => setIsPinModalOpen(true)}
            aria-label="Buka panel admin"
            title="Panel Admin"
            className="h-9 w-9 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400"
          >
            <Lock className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>

      {/* Reader Modal */}
      <ArticleModal
        article={selectedArticle}
        authorName={data.profile.name}
        onClose={() => setSelectedArticle(null)}
      />

      {/* PIN Gate Modal */}
      <AdminPinModal
        open={isPinModalOpen}
        expectedPin={data.adminPin}
        onSuccess={() => {
          setIsPinModalOpen(false);
          setIsAdminOpen(true);
        }}
        onClose={() => setIsPinModalOpen(false)}
      />

      {/* Admin Management Panel */}
      <AdminPanel
        open={isAdminOpen}
        data={data}
        onSaveData={handleSaveData}
        onClose={() => setIsAdminOpen(false)}
      />
    </div>
  );
}
