import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { PlayerBar } from '@/components/player/PlayerBar';
import { QueuePanel } from '@/components/player/QueuePanel';

export function AppLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-surface-0">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto pb-24">
          <Outlet />
        </main>
      </div>

      <QueuePanel />
      <PlayerBar />
    </div>
  );
}
