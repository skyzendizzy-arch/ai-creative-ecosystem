import { L, Lf } from './i18n';

// API client. In local dev, Vite proxies /api to the FastAPI backend.
// For static hosting (Mode B), set VITE_API_URL to your self-hosted backend.
// Backend URL: build-time VITE_API_URL, overridable at runtime from
// Settings (Mode B web hosting points at the user's own backend).
export const getApiBase = () =>
  (localStorage.getItem('ace-api-url') ?? '').replace(/\/$/, '')
  || ((import.meta.env.VITE_API_URL as string | undefined) ?? '');
const BASE = getApiBase();

export class ApiError extends Error {
  status: number;
  detail: unknown;
  constructor(status: number, detail: unknown) {
    super(typeof detail === 'string' ? L(detail) : Lf('Permintaan gagal ({0})', status));
    this.status = status;
    this.detail = detail;
  }
}

export const getToken = () => localStorage.getItem('ace-token') ?? '';
export const setToken = (token: string) =>
  token ? localStorage.setItem('ace-token', token)
        : localStorage.removeItem('ace-token');

export const ENGINE_OFF_MESSAGE = L(
  'Mesin aplikasi belum menyala. Nyalakan lewat file "mulai" di folder proyek, lalu coba lagi.');

export const authHeaders = (): Record<string, string> => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/** fetch yang tidak pernah membocorkan "Failed to fetch" ke pengguna. */
export async function fetchPlain(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch {
    throw new Error(ENGINE_OFF_MESSAGE);
  }
}

/** Nama file unduhan dari header server (ekstensinya benar), bukan tebakan. */
export function downloadName(resp: Response, fallback: string): string {
  const header = resp.headers.get('content-disposition') ?? '';
  const match = header.match(/filename="?([^";]+)"?/);
  return match?.[1] ?? fallback;
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const resp = await fetchPlain(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new ApiError(resp.status, (data as { detail?: unknown }).detail ?? data);
  return data as T;
}

export const apiUrl = (path: string) => `${BASE}${path}`;

export interface ToolInput {
  name: string; label: string; type: string; required: boolean;
  placeholder?: string; options?: string[];
}
export interface Tool {
  id: string; studio: string; name: string; description: string;
  description_en?: string; deliverable: string; deliverable_en?: string; execution_mode: 'llm' | 'local' | 'media';
  skill_id: string; inputs: ToolInput[];
}
export interface Studio { id: string; name: string; icon: string; color: string; tagline: string }
export interface SkillSummary {
  id: string; name: string; tool_id: string; studio: string; version: string;
  description: string; execution_mode: string; permissions: string[];
  enabled: boolean; valid: boolean; errors: string[];
}
export interface Project {
  id: string; title: string; studio: string; tool_id: string; content: string;
  inputs: Record<string, string>; tags?: string[]; created_at: string; updated_at: string;
}
export interface Execution {
  id: string; skill_id: string; tool_id: string;
  // Studio tercatat sejak v5.35.0; entri lama bisa kosong.
  studio?: string;
  output: string; status: string;
  provider: string; model: string; created_at: string;
  inputs: Record<string, string>;
}
export interface Workflow { id: string; name: string; steps: { skill_id: string }[] }
