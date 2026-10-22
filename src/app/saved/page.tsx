export const instant = false;

import SavedArticlesClient from './saved-client';

export const metadata = {
  title: 'Saved News & Intelligence Dossiers | Bangladesh Radar',
  description: 'Your personal vault of bookmarked Bangladesh news, analysis, and strategic predictions.',
};

export default function SavedArticlesPage() {
  return <SavedArticlesClient />;
}
