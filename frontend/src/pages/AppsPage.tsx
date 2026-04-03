import { useEffect, useRef, useState } from 'react';
import { api, type App } from '../api';

interface Props {
  onViewScreenshots: (app: App) => void;
}

interface FormState {
  name: string;
  url: string;
}

function Modal({
  title,
  form,
  onChange,
  onSubmit,
  onClose,
  error,
  submitting,
}: {
  title: string;
  form: FormState;
  onChange: (f: FormState) => void;
  onSubmit: () => void;
  onClose: () => void;
  error: string | null;
  submitting: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-lg font-semibold">{title}</h2>

        {error && (
          <p className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <label className="mb-1 block text-sm font-medium text-gray-700">Name</label>
        <input
          className="mb-3 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          value={form.name}
          onChange={(e) => onChange({ ...form, name: e.target.value })}
          placeholder="Spotify"
        />

        <label className="mb-1 block text-sm font-medium text-gray-700">URL</label>
        <input
          className="mb-4 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          value={form.url}
          onChange={(e) => onChange({ ...form, url: e.target.value })}
          placeholder="https://play.google.com/store/apps/details?id=com.example.app"
        />

        <div className="flex justify-end gap-2">
          <button
            className="rounded px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            onClick={onSubmit}
            disabled={submitting}
          >
            {submitting ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AppsPage({ onViewScreenshots }: Props) {
  const [apps, setApps] = useState<App[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<App | null>(null);
  const [form, setForm] = useState<FormState>({ name: '', url: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [screenshotting, setScreenshotting] = useState<Record<string, 'loading' | 'done'>>({});
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(msg: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }

  async function loadApps() {
    try {
      const data = await api.apps.list();
      setApps(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApps();
  }, []);

  function openAdd() {
    setEditing(null);
    setForm({ name: '', url: '' });
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(app: App) {
    setEditing(app);
    setForm({ name: app.name, url: app.url });
    setFormError(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setFormError(null);
  }

  async function handleSubmit() {
    if (!form.name.trim() || !form.url.trim()) {
      setFormError('Both name and URL are required.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      if (editing) {
        await api.apps.update(editing.id, form);
      } else {
        await api.apps.create(form);
      }
      setModalOpen(false);
      await loadApps();
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(app: App) {
    if (!window.confirm(`Delete "${app.name}"? This will also remove all its screenshots.`)) return;
    try {
      await api.apps.delete(app.id);
      await loadApps();
    } catch (e) {
      showToast(`Delete failed: ${(e as Error).message}`);
    }
  }

  async function handleScreenshot(app: App) {
    setScreenshotting((s) => ({ ...s, [app.id]: 'loading' }));
    try {
      await api.apps.takeScreenshot(app.id);
      setScreenshotting((s) => ({ ...s, [app.id]: 'done' }));
      await loadApps();
      setTimeout(() => {
        setScreenshotting((s) => {
          const next = { ...s };
          delete next[app.id];
          return next;
        });
      }, 2000);
    } catch (e) {
      setScreenshotting((s) => {
        const next = { ...s };
        delete next[app.id];
        return next;
      });
      showToast(`Screenshot failed: ${(e as Error).message}`);
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Tracked Apps</h1>
        <button
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          onClick={openAdd}
        >
          Add App
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : apps.length === 0 ? (
        <p className="text-sm text-gray-500">No apps tracked yet. Add one to get started.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">URL</th>
                <th className="px-4 py-3 text-center">Screenshots</th>
                <th className="px-4 py-3">Added</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {apps.map((app) => {
                const ssState = screenshotting[app.id];
                return (
                  <tr key={app.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{app.name}</td>
                    <td className="max-w-xs px-4 py-3">
                      <a
                        href={app.url}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate block text-blue-600 hover:underline"
                      >
                        {app.url}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">
                      {app._count?.screenshots ?? 0}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(app.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          className="rounded bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                          onClick={() => onViewScreenshots(app)}
                        >
                          View Screenshots
                        </button>

                        <button
                          className="rounded bg-green-50 px-3 py-1 text-xs font-medium text-green-700 hover:bg-green-100 disabled:opacity-50"
                          onClick={() => handleScreenshot(app)}
                          disabled={!!ssState}
                        >
                          {ssState === 'loading'
                            ? 'Taking…'
                            : ssState === 'done'
                            ? 'Done!'
                            : 'Screenshot Now'}
                        </button>

                        <button
                          className="rounded bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                          onClick={() => openEdit(app)}
                        >
                          Edit
                        </button>

                        <button
                          className="rounded bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                          onClick={() => handleDelete(app)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <Modal
          title={editing ? 'Edit App' : 'Add App'}
          form={form}
          onChange={setForm}
          onSubmit={handleSubmit}
          onClose={closeModal}
          error={formError}
          submitting={submitting}
        />
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 rounded-lg bg-gray-900 px-4 py-3 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
