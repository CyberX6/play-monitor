export interface App {
  id: string;
  url: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  _count?: { screenshots: number };
}

export interface Screenshot {
  id: string;
  appId: string;
  fileName: string;
  takenAt: string;
  app?: App;
}

async function fetchJson<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  apps: {
    list: () =>
      fetchJson<App[]>('/api/apps'),

    create: (data: { url: string; name: string }) =>
      fetchJson<App>('/api/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),

    update: (id: string, data: { url: string; name: string }) =>
      fetchJson<App>(`/api/apps/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),

    delete: (id: string) =>
      fetch(`/api/apps/${id}`, { method: 'DELETE' }).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      }),

    takeScreenshot: (id: string) =>
      fetchJson<Screenshot>(`/api/apps/${id}/screenshot`, { method: 'POST' }),

    screenshots: (id: string) =>
      fetchJson<Screenshot[]>(`/api/apps/${id}/screenshots`),
  },

  screenshots: {
    listAll: () =>
      fetchJson<Screenshot[]>('/api/screenshots'),
  },
};

export function screenshotUrl(fileName: string): string {
  return '/screenshots/' + fileName;
}
