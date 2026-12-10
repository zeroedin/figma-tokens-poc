---
title: Overview
layout: default
---

# Felt tokens POC

Proof of concept for [FELT-6331](https://redhat.atlassian.net/browse/FELT-6331): are themable tokens global or component-level?

Components are built twice from the same shared CSS — semantic HTML and Lit web components — with a plain-only file for selectors that need the plain markup and a Lit-only host file for `:host` rules, rendered against the real token build from `project-felt/design-tokens`.

## Start here

- [Components](/components/) — each atom with its HTML and Lit renderings side by side.
- [Modes demo](/prototypes/modes/) — the Figma board (`3547:274`) with live scheme, mode, and density controls.
- [Density demo](/prototypes/density/) — the density plane applied to the root versus a subtree.
- [Findings](/findings/) — what the build showed, and what to change in the token repo.

## How the tokens are loaded

Scheme and mode apply through inherited custom properties, so they can be set on the page or on a region (`color-scheme`, `data-felt-mode`). Density is one plane: `data-felt-density` on the root or a subtree declares the `--felt-density-*` tokens, which components opt into with `var(--felt-density-x, var(--felt-x))`. Default is no attribute. The site links the density files on every page; the card page shows default, compact, and spacious side by side.

Mode ships a single standard export. Components read inherited custom properties, and `static/css/mode.css` adds the glass surface and effect values to the card's public properties.
