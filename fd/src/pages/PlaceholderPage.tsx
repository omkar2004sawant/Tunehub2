import type { ReactNode } from 'react';

interface PlaceholderPageProps {
  title: string;
  description: string;
  icon?: ReactNode;
}

export function PlaceholderPage({ title, description, icon }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center animate-fade-in">
      {icon && (
        <div className="mb-4 p-4 rounded-2xl bg-surface-100 text-primary-400">
          {icon}
        </div>
      )}
      <h1 className="text-2xl font-display font-bold text-white mb-2">{title}</h1>
      <p className="text-gray-400 max-w-md">{description}</p>
      <p className="mt-6 text-xs text-gray-600 px-3 py-1 rounded-full bg-surface-100 border border-white/5">
        Coming in a future phase
      </p>
    </div>
  );
}
