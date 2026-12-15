'use client';

import { Component, type ReactNode } from 'react';

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

/**
 * Garde-fous communs aux scènes 3D de l'accueil : format d'écran attendu (`media`),
 * animations acceptées, pas d'économie de données, appareil confortable, WebGL 2 avec une
 * vraie carte graphique.
 *
 * Le test WebGL crée un contexte, ce qui coûte : l'appeler au moment de charger une scène,
 * pas au montage. Son résultat est gardé pour toute la visite.
 */
export function canRun3D(media: string) {
  if (!window.matchMedia(media).matches) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  if (nav.hardwareConcurrency && nav.hardwareConcurrency < 4) return false;
  gpuOk ??= probeGpu();
  return gpuOk;
}

let gpuOk: boolean | undefined;

function probeGpu() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    // Rendu logiciel (pas de carte graphique utilisable) : la 3D bloquerait la page.
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(
      gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '',
    );
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) return false;
  } catch {
    return false;
  }
  return true;
}

/** Une erreur de chargement ou de rendu d'une scène laisse simplement son image fixe. */
export class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
