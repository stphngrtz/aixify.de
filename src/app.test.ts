import { describe, expect, it } from 'vitest';
import { renderApp } from './app';

describe('renderApp', () => {
  it('renders aixify.de', () => {
    const root = document.createElement('main');

    renderApp(root);

    expect(root.textContent).toBe('aixify.de');
  });
});
