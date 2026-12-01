/**
 * Server-side entry point for `<felt-icon>`, following the rh-icon pattern.
 *
 * Importing this module installs the icon registry before the element module
 * is evaluated, so `render()` can resolve icon content synchronously while
 * server-rendering. The element module itself has no top-level await, so CJS
 * transforms can parse it.
 *
 * The browser entry is `felt-icon.ts`; a Node consumer imports this file
 * instead (RHDS selects it through the package `node` export condition).
 */
import './felt-icon-registry.js';

export * from './felt-icon.js';
