import { renderMinimalTheme } from './minimal.js';
import { renderDeveloperTheme } from './developer.js';
import { renderEditorialTheme } from './editorial.js';

export const THEME_RENDERERS = Object.freeze({
  minimal: renderMinimalTheme,
  developer: renderDeveloperTheme,
  editorial: renderEditorialTheme,
  // Friendly aliases if frontend theme identifiers (`linear`, `bento`) are passed
  linear: renderMinimalTheme,
  bento: renderDeveloperTheme,
});

/**
 * Renders a validated portfolio profile into a self-contained HTML document.
 * Single source of truth for editor preview, public `/p/:slug`, and HTML/ZIP export.
 * @param {object} profile
 * @param {object} [options]
 * @returns {string}
 */
export function renderPortfolioHtml(profile, options = {}) {
  const themeKey = options.theme || 'minimal';
  const renderer = THEME_RENDERERS[themeKey] || renderMinimalTheme;
  return renderer(profile, options);
}

