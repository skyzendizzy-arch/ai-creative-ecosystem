// Konteksku (v5.45.0, pola contexts Fabric versi ringan, tulisan
// sendiri): latar yang pengguna simpan sekali (gaya brand, audiens,
// produk, catatan) lalu otomatis ikut ke tool model AI. Data hanya
// di localStorage browser perangkat ini — tidak dikirim ke layanan
// luar. Pengguna memilih konteks aktif di Beranda, melihat isinya
// di halaman tool, dan bisa mematikannya per pemakaian.

export interface Konteks {
  id: string;
  name: string;
  brand: string;    // gaya brand
  audience: string; // audiens
  product: string;  // produk
  notes: string;    // catatan lain
}

const LIST_KEY = 'ace-konteksku';
const ACTIVE_KEY = 'ace-konteksku-aktif';

export function loadKonteksku(): Konteks[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(LIST_KEY) ?? '[]') as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((k): k is Konteks =>
      Boolean(k) && typeof k === 'object'
      && typeof (k as Konteks).id === 'string'
      && typeof (k as Konteks).name === 'string')
      .map((k) => ({
        id: k.id, name: k.name,
        brand: String(k.brand ?? ''), audience: String(k.audience ?? ''),
        product: String(k.product ?? ''), notes: String(k.notes ?? ''),
      }));
  } catch { return []; }
}

export function saveKonteksku(list: Konteks[]): void {
  try { localStorage.setItem(LIST_KEY, JSON.stringify(list)); }
  catch { /* penyimpanan lokal tidak tersedia */ }
}

export function activeKontekskuId(): string {
  try { return localStorage.getItem(ACTIVE_KEY) ?? ''; }
  catch { return ''; }
}

export function setActiveKontekskuId(id: string): void {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch { /* penyimpanan lokal tidak tersedia */ }
}

export function activeKonteksku(): Konteks | null {
  const id = activeKontekskuId();
  if (!id) return null;
  return loadKonteksku().find((k) => k.id === id) ?? null;
}

/** Isi latar persis seperti yang ikut ke prompt tool (transparan). */
export function formatKonteksku(k: Konteks): string {
  const lines = [`Nama konteks: ${k.name}`];
  if (k.brand.trim()) lines.push(`Gaya brand: ${k.brand.trim()}`);
  if (k.audience.trim()) lines.push(`Audiens: ${k.audience.trim()}`);
  if (k.product.trim()) lines.push(`Produk: ${k.product.trim()}`);
  if (k.notes.trim()) lines.push(`Catatan: ${k.notes.trim()}`);
  return lines.join('\n');
}
