import { Library } from 'lucide-react';
import { PlaceholderPage } from './PlaceholderPage';

export function LibraryPage() {
  return (
    <PlaceholderPage
      title="Your Library"
      description="Your playlists, liked songs, albums, and artists — all in one place."
      icon={<Library size={32} />}
    />
  );
}
