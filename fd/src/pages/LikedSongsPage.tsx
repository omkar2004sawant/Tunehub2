import { Heart } from 'lucide-react';
import { PlaceholderPage } from './PlaceholderPage';

export function LikedSongsPage() {
  return (
    <PlaceholderPage
      title="Liked Songs"
      description="All the songs you've loved, gathered in one playlist."
      icon={<Heart size={32} />}
    />
  );
}
