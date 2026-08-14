import { History } from 'lucide-react';
import { PlaceholderPage } from './PlaceholderPage';

export function HistoryPage() {
  return (
    <PlaceholderPage
      title="Recently Played"
      description="Your complete listening history and stats will appear here."
      icon={<History size={32} />}
    />
  );
}
