import { useState } from 'react';
import AppsPage from './pages/AppsPage';
import MonitoringPage from './pages/MonitoringPage';
import type { App } from './api';

type Route = { page: 'apps' } | { page: 'monitoring'; app: App };

export default function App() {
  const [route, setRoute] = useState<Route>({ page: 'apps' });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-[1200px] items-center px-6 py-4">
          <button
            className="text-lg font-bold text-gray-900 hover:text-blue-600"
            onClick={() => setRoute({ page: 'apps' })}
          >
            📱 Play Store Monitor
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-6">
        {route.page === 'apps' ? (
          <AppsPage
            onViewScreenshots={(app) => setRoute({ page: 'monitoring', app })}
          />
        ) : (
          <MonitoringPage
            app={route.app}
            onBack={() => setRoute({ page: 'apps' })}
          />
        )}
      </main>
    </div>
  );
}
