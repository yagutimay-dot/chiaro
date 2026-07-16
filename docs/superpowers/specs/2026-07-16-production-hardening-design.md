# 3D House Viewer — Generic Static Production Hardening Design

**Date:** 2026-07-16
**Status:** Proposed for implementation
**Scope:** Deployment hardening only; no product-flow or visual redesign.

## Goal

Prepare the existing Japanese Asakusa demo for later deployment to a generic static host without locking the project to Vercel, Docker, or one cloud provider. Preserve the verified map → property → mixed 360/fixed-room tour → favorites behavior.

## Chosen approach

Use a platform-neutral static build with four additions:

1. defer the tour/Three.js code until the tour route is opened;
2. add a strict release asset gate;
3. ship portable SPA rewrite and security-header templates plus clear host instructions;
4. add a repeatable release command and deployment checklist.

Platform-specific alternatives were rejected for now:

- Vercel configuration would be shorter but would lock routing and headers to Vercel conventions;
- Docker/Nginx would be more reproducible but adds an operations layer that is unnecessary for a static SPA.

## Runtime architecture

### Route-level lazy loading

`App` will dynamically import the real `TourPage` through `React.lazy` and render an accessible Japanese `Suspense` fallback. Map, property, and favorites routes remain in the initial bundle. Three.js is reachable only through the lazy tour route, so ordinary property browsing does not download or parse WebGL code.

Vite will keep normal content hashing. The release check will record initial and lazy chunk sizes. Target budgets:

- initial application JavaScript: at most 120 kB gzip;
- lazy Three.js/tour JavaScript: at most 240 kB gzip.

These budgets are evidence thresholds, not warning suppression. A large lazy chunk is acceptable only if the initial route stays within budget.

### Lazy-route failure handling

The route uses a Japanese loading fallback while the chunk is fetched. A small application error boundary catches a failed lazy import or render error and shows a Japanese recovery page with a reload action and a link back to the map. It must not expose stack traces to users.

## Release asset gate

A dependency-free Node script will validate the five required deployment assets:

```text
public/assets/floor-plan.png
public/assets/tour/living-room.png
public/assets/tour/washroom.jpg
public/assets/tour/bedroom.jpg
public/assets/tour/kitchen.jpg
```

Validation rules:

- every file exists, is non-empty, and has the expected PNG/JPEG signature;
- PNG and JPEG dimensions are parsed from their headers without rewriting files;
- `living-room.png` must be approximately 2:1, allowing at most 1% ratio deviation for exported panorama padding;
- all other images must have positive dimensions;
- the script prints dimensions and SHA-256 for deployment records;
- any failure exits non-zero and explains the exact file problem in plain language.

The gate validates project destinations. External source/destination equality remains a separate audit because the original desktop and UNC source paths are not readable in the current environment. The script never edits, renames, recompresses, or deletes an image.

## Commands and release contract

Package scripts will provide:

- `npm run check:assets` — validate release media;
- `npm run verify` — unit tests, asset gate, and production build;
- `npm run build:release` — alias for the verified production build contract;
- `npm run test:e2e` — build, start isolated production preview, run Chromium acceptance, and always stop the preview process.

`npm run verify` and `npm run test:e2e` must both exit 0 before deployment.

## Static-host routing and security

The output remains the Vite `dist/` directory. Deployment guidance will require all unknown application routes to fall back to `/index.html`, so direct visits to `/property/...` and `/favorites` work.

The repository will include portable templates for hosts that support `_redirects` and `_headers`. The security policy will include:

- `Content-Security-Policy` limited to same-origin scripts/styles/connections and same-origin/data/blob images;
- `X-Content-Type-Options: nosniff`;
- `Referrer-Policy: strict-origin-when-cross-origin`;
- restrictive `Permissions-Policy` for camera, microphone, and geolocation;
- `frame-ancestors 'none'` and `object-src 'none'`.

The deployment guide will explain that hosts ignoring these template files must receive equivalent settings in their control panel or server configuration.

## Repository hygiene and documentation

Add:

- `.gitignore` for dependencies, builds, test artifacts, caches, and local environment files while preserving source assets and documentation;
- `README.md` with setup, development, verification, build output, and release checklist;
- `docs/DEPLOYMENT.md` with generic static-host steps, SPA fallback, header requirements, cache guidance, and rollback instructions.

Do not delete the existing `work/` diagnostics during this task. They are excluded from release/version-control guidance, preserving the user's files while keeping them out of production output.

## Testing

### Unit tests

- lazy tour route shows the loading fallback while import is pending;
- route still renders the real mixed-mode tour after the chunk resolves;
- error boundary shows a safe Japanese recovery state;
- asset validator tests cover missing, empty, wrong-signature, invalid-dimension, wrong-ratio, and valid files.

### Build and browser evidence

- full Vitest suite passes;
- asset gate passes against the five current project assets;
- production build passes and chunk-size budgets are checked from Vite output/manifest;
- existing Chromium end-to-end test passes with detached canvas 0→0 and no console, page, request, or WebGL errors;
- direct navigation to a nested route works through the production preview.

## Non-goals

- no hosting account creation or deployment;
- no domain, DNS, SSL certificate, analytics, backend, authentication, or database work;
- no image generation, recompression, or source replacement;
- no visual redesign or new property data;
- no service worker/PWA layer.

## Completion criteria

The hardening is complete when:

1. initial browsing no longer loads Three.js eagerly;
2. asset validation reports all five dimensions and SHA-256 values and exits 0;
3. `npm run verify` exits 0;
4. `npm run test:e2e` exits 0;
5. direct nested-route preview succeeds;
6. deployment documentation contains no placeholders and explains the remaining external source-hash limitation.
