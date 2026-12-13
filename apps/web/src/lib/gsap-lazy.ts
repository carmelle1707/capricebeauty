/**
 * GSAP ne sert qu'aux effets liés au défilement (apparitions, parallaxe). Il n'est donc
 * téléchargé et exécuté qu'au premier geste de la visiteuse (défilement, souris, toucher,
 * clavier), au lieu d'alourdir le chargement et de retarder la première interaction.
 */

export async function loadScrollTrigger() {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
  ]);
  gsap.registerPlugin(ScrollTrigger);
  return { gsap, ScrollTrigger };
}

const FIRST_GESTURE = ['scroll', 'wheel', 'pointermove', 'pointerdown', 'touchstart', 'keydown'];

/**
 * Exécute `task` une seule fois, au premier geste de la visiteuse, ou dès le chargement si
 * la page s'ouvre déjà défilée (retour arrière, lien vers une ancre). Renvoie une fonction
 * d'annulation.
 */
export function onFirstGesture(task: () => void): () => void {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    detach();
    task();
  };
  const detach = () => FIRST_GESTURE.forEach((e) => window.removeEventListener(e, run));

  if (window.scrollY > 0) {
    queueMicrotask(run);
  } else {
    FIRST_GESTURE.forEach((e) => window.addEventListener(e, run, { passive: true }));
  }
  return () => {
    done = true;
    detach();
  };
}
