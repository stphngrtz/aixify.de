import './style.css';
import { renderApp } from './app';

const root = document.querySelector<HTMLElement>('#app');

if (!root) {
  throw new Error('Missing #app element');
}

renderApp(root);

const sceneContainer = root.querySelector<HTMLElement>('#scene');

if (sceneContainer) {
  void mountWordmarkScene(root, sceneContainer);
}

async function mountWordmarkScene(
  hero: HTMLElement,
  container: HTMLElement,
): Promise<void> {
  try {
    const { initWordmarkScene } = await import('./scene/wordmark');
    const scene = initWordmarkScene(container);

    hero.classList.add('is-webgl-ready');

    if (import.meta.hot) {
      import.meta.hot.dispose(() => {
        scene.dispose();
        hero.classList.remove('is-webgl-ready');
      });
    }
  } catch (error) {
    console.warn('3D scene unavailable; showing the fallback wordmark.', error);
  }
}
