import { DEFAULT_ADMIN_PIN, DEFAULT_PORTFOLIO_DATA, DEFAULT_PROFILE_PHOTO } from '../data/defaultData';
import type { AppItem, ArticleItem, PortfolioData } from '../types/portfolio';

export const PORTFOLIO_STORAGE_KEY = 'portfolio_data_ihya_v1';
export const THEME_STORAGE_KEY = 'portfolio_theme_ihya';

function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function sanitizePortfolioData(raw: unknown): PortfolioData | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;

  const rawProfile = candidate.profile as Record<string, unknown> | undefined;
  const name =
    rawProfile && typeof rawProfile.name === 'string' && rawProfile.name.trim()
      ? rawProfile.name.trim()
      : DEFAULT_PORTFOLIO_DATA.profile.name;
  const description =
    rawProfile && typeof rawProfile.description === 'string'
      ? rawProfile.description.trim()
      : DEFAULT_PORTFOLIO_DATA.profile.description;
  const photoUrl =
    rawProfile && typeof rawProfile.photoUrl === 'string' && rawProfile.photoUrl.trim()
      ? rawProfile.photoUrl.trim()
      : DEFAULT_PROFILE_PHOTO;

  const apps: AppItem[] = [];
  if (Array.isArray(candidate.apps)) {
    for (const item of candidate.apps) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const title = typeof obj.title === 'string' ? obj.title.trim() : '';
      const desc = typeof obj.description === 'string' ? obj.description.trim() : '';
      const url = typeof obj.demoUrl === 'string' ? normalizeUrl(obj.demoUrl) : '';
      if (!title || !isValidHttpUrl(url)) continue;
      apps.push({
        id:
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.trim()
            : `app-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        description: desc,
        demoUrl: url,
      });
    }
  } else {
    apps.push(...DEFAULT_PORTFOLIO_DATA.apps);
  }

  const articles: ArticleItem[] = [];
  if (Array.isArray(candidate.articles)) {
    for (const item of candidate.articles) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const title = typeof obj.title === 'string' ? obj.title.trim() : '';
      const date =
        typeof obj.date === 'string' && obj.date.trim()
          ? obj.date.trim()
          : new Date().toISOString().slice(0, 10);
      const content = typeof obj.content === 'string' ? obj.content.trim() : '';
      if (!title || !content) continue;
      articles.push({
        id:
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.trim()
            : `art-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        date,
        content,
      });
    }
  } else {
    articles.push(...DEFAULT_PORTFOLIO_DATA.articles);
  }

  const adminPin =
    typeof candidate.adminPin === 'string' && candidate.adminPin.trim().length >= 4
      ? candidate.adminPin.trim()
      : DEFAULT_ADMIN_PIN;

  return {
    profile: { name, description, photoUrl },
    apps,
    articles,
    adminPin,
  };
}

export function loadPortfolioData(): PortfolioData {
  try {
    const raw = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    if (!raw) return DEFAULT_PORTFOLIO_DATA;
    const parsed = JSON.parse(raw);
    return sanitizePortfolioData(parsed) ?? DEFAULT_PORTFOLIO_DATA;
  } catch {
    return DEFAULT_PORTFOLIO_DATA;
  }
}

export function savePortfolioData(data: PortfolioData): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      return {
        ok: false,
        error:
          'Penyimpanan browser penuh. Coba gunakan foto profil berukuran lebih kecil.',
      };
    }
    return {
      ok: false,
      error: 'Gagal menyimpan perubahan ke penyimpanan browser.',
    };
  }
}

export function exportPortfolioJson(data: PortfolioData): void {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    ...data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `portofolio-ihya-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function parseImportedJsonFile(
  file: File
): Promise<{ data?: PortfolioData; error?: string }> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const sanitized = sanitizePortfolioData(parsed);
    if (!sanitized) {
      return { error: 'Format file JSON tidak sesuai dengan struktur portofolio.' };
    }
    return { data: sanitized };
  } catch {
    return { error: 'File JSON tidak dapat dibaca atau rusak.' };
  }
}

export function compressImageFile(file: File, maxDimension = 640, quality = 0.86): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Pilih file gambar (JPG, PNG, atau WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function downloadProfilePhoto(photoUrl: string, ownerName: string): Promise<boolean> {
  const safeName = ownerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const filename = `foto-profil-${safeName || 'portofolio'}.jpg`;

  try {
    if (photoUrl.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = photoUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return true;
    }

    const response = await fetch(photoUrl);
    if (!response.ok) return false;
    const blob = await response.blob();
    const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg';
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `foto-profil-${safeName || 'portofolio'}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
    return true;
  } catch {
    return false;
  }
}

export function formatIndonesianDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getInitials(fullName: string): string {
  const clean = fullName.replace(/,.*$/, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MI';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
