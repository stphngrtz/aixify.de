import { describe, expect, it } from 'vitest';
import { renderApp, SITE_NAME } from './app';

describe('renderApp', () => {
  it('renders the accessible wordmark and an aria-hidden scene container', () => {
    const root = document.createElement('main');

    renderApp(root);

    const heading = root.querySelector('h1');
    const scene = root.querySelector('#scene');

    expect(root.classList.contains('hero')).toBe(true);
    expect(heading?.textContent).toBe(SITE_NAME);
    expect(scene?.getAttribute('aria-hidden')).toBe('true');
  });
});
