export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const backendBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(/\/api\/v1\/?$/, '');
  return `${backendBase}${url.startsWith('/') ? '' : '/'}${url}`;
}

export interface UserProfile {
  id?: string;
  userId?: string;
  profession?: string | null;
  industry?: string | null;
  company?: string | null;
  location?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  coverUrl?: string | null;
}

export interface CustomRole {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  permissions: string[];
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'EDITOR' | 'ADMIN' | 'SUPER_ADMIN';
  customRoleId?: string | null;
  customRole?: CustomRole | null;
  isActive?: boolean;
  onboardingDone: boolean;
  createdAt?: string;
  profile?: UserProfile | null;
}

export interface FullUser extends User {
  interestCategories?: InterestCategory[];
  _count?: {
    interests: number;
    savedArticles: number;
    readingEvents: number;
  };
}

export interface InterestCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  description?: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Indicator {
  slug: string;
  name: string;
  nameBn?: string | null;
  unit: string;
  category: string;
  source: string;
  sourceUrl?: string;
  methodology?: string | null;
  currentValue: number;
  displayValue: string;
  previousValue?: number | null;
  changeText: string;
  isUp: boolean;
  trend: 'good' | 'warning' | 'neutral';
  referencePeriod: string;
  note: string;
  isAutomated?: boolean;
  lastSyncedAt?: string;
}

export interface NewsSource {
  id: string;
  name: string;
  domain: string;
  country: string;
  language: string;
  category: string;
  topicCoverage: string[];
  reliabilityRating: number;
  reliabilityNotes?: string;
  ingestionMethod: string;
  feedUrl?: string;
  isEnabled: boolean;
  lastFetchedAt?: string;
}

export interface ArticleEntity {
  id?: string;
  entityName: string;
  entityType: string;
  salience?: number;
}

export interface Article {
  id: string;
  title: string;
  titleBn?: string;
  titleEn?: string;
  summary?: string;
  summaryBn?: string;
  summaryEn?: string;
  content: string;
  contentBn?: string;
  contentEn?: string;
  imageUrl?: string;
  language?: string;
  canonicalUrl: string;
  publishedAt: string;
  source: {
    id?: string;
    name: string;
    domain: string;
    reliabilityRating: number;
  };
  topics: {
    category: {
      id: string;
      slug: string;
      nameEn: string;
      nameBn: string;
      icon: string;
    };
  }[];
  entities?: ArticleEntity[];
  /** AI analysis as stored by the backend. Fields are absent when no analysis exists. */
  analysis?: {
    id: string;
    whatHappened?: string;
    whyItHappened?: string;
    bangladeshSignificance?: string;
    careerBusinessImpact?: string;
    whatHappensNext?: string;
    indicatorsToWatch?: string[];
    confidenceLevel?: string;
    modelVersion?: string | null;
  };

  isAiRecommended?: boolean;
  matchedInterests?: string[];
  recommendationReason?: string;
}

class ApiClient {
  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('bir_token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
    return headers;
  }

  async get<T>(path: string): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(err.message || 'API request failed');
    }
    return res.json();
  }

  async post<T>(path: string, body?: any): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(err.message || 'API request failed');
    }
    return res.json();
  }

  async put<T>(path: string, body?: any): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(err.message || 'API request failed');
    }
    return res.json();
  }

  async patch<T>(path: string, body?: any): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(err.message || 'API request failed');
    }
    return res.json();
  }

  async delete<T>(path: string): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(err.message || 'API request failed');
    }
    return res.json();
  }
}

export const api = new ApiClient();
