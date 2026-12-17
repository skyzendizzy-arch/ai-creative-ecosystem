// Antarmuka multibahasa. Tambah bahasa baru: salin blok 'en', terjemahkan,
// lalu daftarkan di LANGUAGES. Bahasa tersimpan di localStorage 'ace-lang'.
export type Lang = 'id' | 'en' | 'es';
export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
];
export function currentLang(): Lang {
  const saved = localStorage.getItem('ace-lang');
  return saved === 'en' || saved === 'es' ? saved : 'id';
}
const dict: Record<Lang, Record<string, string>> = {
  id: {
    home: 'Beranda', allTools: 'Semua Tools', others: 'Lainnya',
    workflow: 'Workflow Otomatis', instructions: 'Instruksi Tool',
    mediaLab: 'Media Lab', projects: 'Proyek Saya', history: 'Riwayat',
    models: 'Model AI', settings: 'Pengaturan', guide: 'Panduan',
    backendOn: 'Backend lokal terhubung', backendCheck: 'Memeriksa backend…',
    backendOff: 'Backend offline — jalankan uvicorn',
    heroTitle: 'Mau buat apa hari ini?',
    heroSub: 'Semua gratis, di perangkatmu sendiri.',
    heroText: '92 tools untuk konten, klip video, affiliate, musik, desain, dan tulisan — masing-masing dengan instruksi AI khusus. Tanpa biaya, tanpa langganan, dan file-mu tidak pernah meninggalkan perangkat ini.',
    exploreBtn: 'Jelajahi Tools', setupBtn: 'Siapkan Model AI Lokal',
    startNeed: 'Mulai dari kebutuhanmu', mostNeeded: 'Paling sering dibutuhkan',
    continueWork: 'Lanjutkan pekerjaanmu', studio: 'Studio',
    noModelTools: 'Langsung bisa dipakai — tanpa model AI',
    quickUtils: 'Utilitas cepat', searchTools: 'Cari 92 tools…',
    makeResult: 'Buat Hasilnya', making: 'Sedang dibuat…',
    mediaIntro: 'Ubah video, audio, dan gambar langsung di perangkat Anda — tanpa unggah ke internet, tanpa biaya. Caranya 3 langkah:',
    language: 'Bahasa antarmuka',
  },
  en: {
    home: 'Home', allTools: 'All Tools', others: 'More',
    workflow: 'Auto Workflow', instructions: 'Tool Instructions',
    mediaLab: 'Media Lab', projects: 'My Projects', history: 'History',
    models: 'AI Models', settings: 'Settings', guide: 'Guide',
    backendOn: 'Local backend connected', backendCheck: 'Checking backend…',
    backendOff: 'Backend offline — start uvicorn',
    heroTitle: 'What do you want to create today?',
    heroSub: 'All free, on your own device.',
    heroText: '92 tools for content, video clips, affiliate, music, design, and writing — each with its own AI instructions. No cost, no subscription, and your files never leave this device.',
    exploreBtn: 'Explore Tools', setupBtn: 'Set Up Local AI Model',
    startNeed: 'Start from your need', mostNeeded: 'Most needed',
    continueWork: 'Continue your work', studio: 'Studios',
    noModelTools: 'Ready to use — no AI model needed',
    quickUtils: 'Quick utilities', searchTools: 'Search 92 tools…',
    makeResult: 'Create Result', making: 'Creating…',
    mediaIntro: 'Transform video, audio, and images right on your device — no uploads, no cost. Three steps:',
    language: 'Interface language',
  },
  es: {
    home: 'Inicio', allTools: 'Todas las herramientas', others: 'Más',
    workflow: 'Flujo automático', instructions: 'Instrucciones',
    mediaLab: 'Media Lab', projects: 'Mis proyectos', history: 'Historial',
    models: 'Modelos de IA', settings: 'Ajustes', guide: 'Guía',
    backendOn: 'Backend local conectado', backendCheck: 'Comprobando backend…',
    backendOff: 'Backend sin conexión — inicia uvicorn',
    heroTitle: '¿Qué quieres crear hoy?',
    heroSub: 'Todo gratis, en tu propio dispositivo.',
    heroText: '92 herramientas para contenido, clips, afiliados, música, diseño y escritura, cada una con sus propias instrucciones de IA. Sin costo, sin suscripción, y tus archivos nunca salen de este dispositivo.',
    exploreBtn: 'Explorar herramientas', setupBtn: 'Configurar modelo de IA local',
    startNeed: 'Empieza por tu necesidad', mostNeeded: 'Lo más usado',
    continueWork: 'Continúa tu trabajo', studio: 'Estudios',
    noModelTools: 'Listo para usar — sin modelo de IA',
    quickUtils: 'Utilidades rápidas', searchTools: 'Buscar 92 herramientas…',
    makeResult: 'Crear resultado', making: 'Creando…',
    mediaIntro: 'Transforma video, audio e imágenes en tu dispositivo, sin subidas ni costo. Tres pasos:',
    language: 'Idioma de la interfaz',
  },
};
export function t(key: string): string {
  return dict[currentLang()][key] ?? dict.id[key] ?? key;
}
