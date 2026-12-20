import type { Tool } from './api';
import { isBrowserTool } from './local-tools';

export type Edition = 'local' | 'public';

// Kesiapan awal publik diturunkan terprogram dari execution_mode
// katalog, bukan daftar manual yang mudah basi:
// - llm   -> AI terpusat lewat gateway + kuota (66)
// - local -> aturan tetap langsung di browser (7)
// - media -> belum tersedia publik sampai worker media lulus (24)
export type PublicReadiness =
  | 'central-ai'
  | 'browser'
  | 'media-unavailable';

export function publicReadiness(tool: Tool): PublicReadiness {
  if (tool.execution_mode === 'media') return 'media-unavailable';
  if (tool.execution_mode === 'local' && isBrowserTool(tool.id)) {
    return 'browser';
  }
  return 'central-ai';
}

export function isToolReady(tool: Tool, edition: Edition): boolean {
  return edition === 'local' || publicReadiness(tool) !== 'media-unavailable';
}

export function readyTools(tools: Tool[], edition: Edition): Tool[] {
  return tools.filter((tool) => isToolReady(tool, edition));
}

export function unavailablePublicTools(tools: Tool[]): Tool[] {
  return tools.filter(
    (tool) => publicReadiness(tool) === 'media-unavailable');
}

export interface CatalogReadinessCounts {
  total: number;
  centralAi: number;
  browser: number;
  mediaUnavailable: number;
  publicReady: number;
}

export function catalogReadinessCounts(
  tools: Tool[],
): CatalogReadinessCounts {
  const counts: CatalogReadinessCounts = {
    total: tools.length,
    centralAi: 0,
    browser: 0,
    mediaUnavailable: 0,
    publicReady: 0,
  };
  for (const tool of tools) {
    const readiness = publicReadiness(tool);
    if (readiness === 'central-ai') counts.centralAi += 1;
    if (readiness === 'browser') counts.browser += 1;
    if (readiness === 'media-unavailable') counts.mediaUnavailable += 1;
  }
  counts.publicReady = counts.centralAi + counts.browser;
  return counts;
}
