import { useEffect, useRef, useState } from 'react';
import { api, screenshotUrl, type App, type Screenshot } from '../api';

interface Props {
  app: App;
  onBack: () => void;
}

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    + ' · '
    + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export default function MonitoringPage({ app, onBack }: Props) {
  const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [takingScreenshot, setTakingScreenshot] = useState(false);
  const [ssState, setSsState] = useState<'idle' | 'loading' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const ssTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function loadScreenshots() {
    try {
      const data = await api.apps.screenshots(app.id);
      setScreenshots(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadScreenshots();
    const interval = setInterval(loadScreenshots, 30_000);
    return () => clearInterval(interval);
  }, [app.id]);

  async function handleTakeScreenshot() {
    if (takingScreenshot) return;
    setTakingScreenshot(true);
    setSsState('loading');
    try {
      await api.apps.takeScreenshot(app.id);
      setSsState('done');
      await loadScreenshots();
      ssTimer.current = setTimeout(() => setSsState('idle'), 2000);
    } catch (e) {
      setError(`Screenshot failed: ${(e as Error).message}`);
      setSsState('idle');
    } finally {
      setTakingScreenshot(false);
    }
  }

  useEffect(() => {
    return () => {
      if (ssTimer.current) clearTimeout(ssTimer.current);
    };
  }, []);

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            className="mb-2 text-sm text-gray-500 hover:text-gray-800"
            onClick={onBack}
          >
            ← Apps
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{app.name}</h1>
          <a
            href={app.url}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-blue-600 hover:underline"
          >
            {app.url}
          </a>
        </div>

        <button
          className="rounded bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          onClick={handleTakeScreenshot}
          disabled={ssState !== 'idle'}
        >
          {ssState === 'loading'
            ? 'Taking…'
            : ssState === 'done'
            ? 'Done!'
            : 'Take Screenshot Now'}
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-lg border border-gray-200 bg-gray-100">
              <div className="h-4 w-32 rounded bg-gray-200 m-3" />
              <div className="h-48 rounded-b-lg bg-gray-200" />
            </div>
          ))}
        </div>
      ) : screenshots.length === 0 ? (
        <p className="text-sm text-gray-500">
          No screenshots yet. Click "Take Screenshot Now" to capture the first one.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {screenshots.map((s) => (
            <div
              key={s.id}
              className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
            >
              <p className="px-3 py-2 text-xs font-medium text-gray-500">
                {formatTimestamp(s.takenAt)}
              </p>
              <a
                href={screenshotUrl(s.fileName)}
                target="_blank"
                rel="noreferrer"
              >
                <img
                  src={screenshotUrl(s.fileName)}
                  alt={`Screenshot ${s.takenAt}`}
                  className="w-full object-cover transition-opacity hover:opacity-90"
                  loading="lazy"
                />
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
