export const SITE_NAME = 'aixify.de';

export function renderApp(root: HTMLElement): void {
  root.classList.add('hero');

  const atmosphere = document.createElement('div');
  atmosphere.className = 'atmosphere';
  atmosphere.setAttribute('aria-hidden', 'true');

  const scene = document.createElement('div');
  scene.id = 'scene';
  scene.className = 'scene';
  scene.setAttribute('aria-hidden', 'true');

  const wordmark = document.createElement('h1');
  wordmark.className = 'wordmark-fallback';
  wordmark.textContent = SITE_NAME;

  root.append(atmosphere, scene, wordmark);
}
