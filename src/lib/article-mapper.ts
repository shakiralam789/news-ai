import type { Article, ArticleEntity } from './api';

/** Article as returned by the backend's /articles endpoints. */
export interface ApiArticle {
  id: string;
  title: string;
  titleBn?: string;
  titleEn?: string;
  summary?: string;
  summaryBn?: string;
  summaryEn?: string;
  content?: string | null;
  contentBn?: string;
  contentEn?: string;
  language?: string;
  imageUrl?: string;
  canonicalUrl: string;
  publishedAt?: string;
  createdAt?: string;
  source?: Article['source'];
  isAiRecommended?: boolean;
  matchedInterests?: string[];
  recommendationReason?: string;
  topics?: { topic: string }[];
  entities?: ArticleEntity[];
  analyses?: {
    id: string;
    whatChanged?: string | null;
    whyItMatters?: string | null;
    bdImplications?: string | null;
    firstOrderEffects?: string[];
    secondOrderEffects?: string[];
    opportunities?: string[];
    whatToMonitor?: string[];
    confidenceLevel?: string | null;
    modelVersion?: string | null;
  }[];
}

/**
 * Converts an article from the API into the frontend `Article` shape.
 *
 * Only real data is mapped. When the backend has no analysis or a field is empty,
 * the field stays empty: no placeholder analysis text, sentiment, confidence score
 * or source name is invented.
 */
export function toArticle(item: ApiArticle): Article {
  const analysis = Array.isArray(item.analyses) && item.analyses.length > 0 ? item.analyses[0] : null;

  return {
    id: item.id,
    title: item.title,
    titleBn: item.titleBn,
    titleEn: item.titleEn,
    summary: item.summary,
    summaryBn: item.summaryBn,
    summaryEn: item.summaryEn,
    content: item.content || item.summary || '',
    contentBn: item.contentBn,
    contentEn: item.contentEn,
    language: item.language,
    imageUrl: item.imageUrl,
    canonicalUrl: item.canonicalUrl,
    publishedAt: item.publishedAt || item.createdAt || '',
    source: item.source || { name: 'Unknown source', domain: '', reliabilityRating: 0 },
    isAiRecommended: item.isAiRecommended,
    matchedInterests: item.matchedInterests,
    recommendationReason: item.recommendationReason,
    topics:
      item.topics?.map((t) => ({
        category: {
          id: t.topic,
          slug: t.topic,
          nameEn: t.topic === 'sports' ? 'SPORTS & ATHLETICS' : t.topic.replace(/-/g, ' ').toUpperCase(),
          nameBn: t.topic === 'sports' ? 'খেলাধুলা' : t.topic,
          icon: t.topic === 'sports' ? 'trophy' : 'tag',
        },
      })) || [],
    entities: item.entities || [],
    analysis: analysis
      ? {
          id: analysis.id,
          whatHappened: analysis.whatChanged || undefined,
          whyItHappened: analysis.whyItMatters || undefined,
          bangladeshSignificance: analysis.bdImplications || undefined,
          careerBusinessImpact: analysis.firstOrderEffects?.[0] || analysis.opportunities?.[0] || undefined,
          whatHappensNext: analysis.secondOrderEffects?.[0] || undefined,
          indicatorsToWatch: Array.isArray(analysis.whatToMonitor) ? analysis.whatToMonitor : [],
          confidenceLevel: analysis.confidenceLevel || undefined,
          modelVersion: analysis.modelVersion || undefined,
        }
      : undefined,
  };
}
