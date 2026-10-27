export const instant = false;

import ArticleDetailsClient from './article-details-client';

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ArticleDetailsClient articleId={id} />;
}
