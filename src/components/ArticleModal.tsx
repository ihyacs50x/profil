import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { ArticleItem } from '../types/portfolio';
import { formatIndonesianDate } from '../utils/storage';

interface ArticleModalProps {
  article: ArticleItem | null;
  authorName: string;
  onClose: () => void;
}

export function ArticleModal({ article, authorName, onClose }: ArticleModalProps) {
  useEffect(() => {
    if (!article) return;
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
  }, [article, onClose]);

  if (!article) return null;

  const paragraphs = article.content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-zinc-950/60 dark:bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="article-modal-title"
      onClick={onClose}
    >
      <article
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums mb-2">
              <time dateTime={article.date}>{formatIndonesianDate(article.date)}</time>
              <span aria-hidden="true">·</span>
              <span>{authorName}</span>
            </div>
            <h2
              id="article-modal-title"
              className="text-xl sm:text-2xl font-semibold tracking-tight leading-snug text-zinc-900 dark:text-zinc-50"
            >
              {article.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup artikel"
            className="shrink-0 h-10 w-10 rounded-full flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 sm:px-8 py-6 overflow-y-auto">
          <div className="font-serif text-[16px] sm:text-[17px] leading-[1.85] text-zinc-800 dark:text-zinc-200 space-y-5 max-w-[65ch]">
            {paragraphs.map((paragraph, index) => (
              <p key={index} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
        </div>

        <div className="px-6 sm:px-8 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-medium rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            Tutup
          </button>
        </div>
      </article>
    </div>
  );
}
