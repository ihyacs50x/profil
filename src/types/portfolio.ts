export interface ProfileData {
  name: string;
  description: string;
  photoUrl: string;
}

export interface AppItem {
  id: string;
  title: string;
  description: string;
  demoUrl: string;
}

export interface ArticleItem {
  id: string;
  title: string;
  date: string;
  content: string;
}

export interface PortfolioData {
  profile: ProfileData;
  apps: AppItem[];
  articles: ArticleItem[];
  adminPin: string;
}

export type ThemeMode = 'light' | 'dark';
