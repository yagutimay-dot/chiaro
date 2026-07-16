# Asakusa 360° House Viewer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Japanese React 19 demo that moves from an Asakusa property map to a mixed-mode house tour with one draggable 360° panorama, three fixed-view rooms, room transitions, and persistent favorites.

**Architecture:** Vite hosts a React Router single-page app. Route components consume typed local demo data; `TourPage` selects between an imperative Three.js `PanoramaViewer` and a DOM-based `StillImageViewer`. The Three.js component owns and disposes every WebGL resource inside one `useEffect`, while `ResizeObserver` keeps the renderer and camera synchronized with the container.

**Tech Stack:** React 19, TypeScript, Vite, React Router, Three.js, Vitest, Testing Library, Playwright, CSS.

## Global Constraints

- Use React 19 and TypeScript strict mode.
- Create the panorama scene imperatively inside `useEffect`; do not use React Three Fiber.
- The panorama sphere must face inward via `geometry.scale(-1, 1, 1)`.
- `OrbitControls`: `enablePan = false`, `enableZoom = true`, `enableDamping = true`.
- Listen to the viewer container with `ResizeObserver`; update camera aspect, projection matrix, and renderer size.
- Dispose animation frame, observer, controls, geometry, material, textures, renderer, WebGL context, and canvas on unmount.
- UI copy is Japanese and the location is Tokyo Asakusa.
- Property names, prices, and locations are labeled as fictional demo data.
- Only `360.png` is a true panorama. The washroom, bedroom/workspace, and kitchen JPGs must use fixed-image mode.
- Source images must be copied, never moved, overwritten, edited, or deleted.
- `npm run build` includes TypeScript compilation and must pass.

---

## File Structure

```text
package.json                         scripts and dependencies
vite.config.ts                      Vite and Vitest configuration
tsconfig.app.json                   strict browser TypeScript settings
playwright.config.ts                local end-to-end configuration
src/main.tsx                        React entry point
src/app/App.tsx                     routes and app shell
src/app/App.css                     responsive Japanese visual system
src/data/properties.ts              property, plan, and room configuration
src/data/properties.test.ts         data contract tests
src/hooks/useFavorites.ts           versioned localStorage favorites
src/hooks/useFavorites.test.tsx     favorite persistence tests
src/pages/MapPage.tsx               schematic Asakusa map and property list
src/pages/PropertyPage.tsx          property and floor-plan detail
src/pages/FavoritesPage.tsx         persisted favorite plans
src/pages/TourPage.tsx              mixed-mode viewer composition
src/pages/TourPage.test.tsx         room switching behavior
src/components/PanoramaViewer.tsx   Three.js scene and complete cleanup
src/components/PanoramaViewer.test.tsx lifecycle and ResizeObserver tests
src/components/StillImageViewer.tsx fixed-view fallback
src/components/RoomSwitcher.tsx     accessible Japanese room controls
src/components/FavoriteButton.tsx   shared favorite action
src/test/setup.ts                    DOM and WebGL test setup
e2e/tour.spec.ts                    browser acceptance path
public/assets/tour/living-room.png   copied 2:1 panorama
public/assets/tour/washroom.jpg      copied fixed render
public/assets/tour/bedroom.jpg       copied fixed render
public/assets/tour/kitchen.jpg       copied fixed render
public/assets/floor-plan.png         copied plan image
```

---

### Task 1: Scaffold the React 19 application and import source assets

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `tsconfig.node.json`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/test/setup.ts`
- Create: `public/assets/tour/*`
- Create: `public/assets/floor-plan.png`

**Interfaces:**
- Produces: `npm run dev`, `npm run test`, `npm run build`, and stable public asset URLs under `/assets/`.

- [ ] **Step 1: Create the package contract**

```json
{
  "name": "asakusa-360-house-viewer",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "test": "vitest run",
    "test:watch": "vitest",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "@vitejs/plugin-react": "latest",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router-dom": "^7.0.0",
    "three": "^0.178.0"
  },
  "devDependencies": {
    "@playwright/test": "latest",
    "@testing-library/jest-dom": "latest",
    "@testing-library/react": "latest",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@types/three": "latest",
    "jsdom": "latest",
    "typescript": "latest",
    "vite": "latest",
    "vitest": "latest"
  }
}
```

- [ ] **Step 2: Add strict TypeScript and Vitest configuration**

```ts
// vite.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    restoreMocks: true,
  },
});
```

```ts
// src/test/setup.ts
import '@testing-library/jest-dom/vitest';
```

Set `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, and `noUncheckedSideEffectImports` to `true` in `tsconfig.app.json`.

- [ ] **Step 3: Install dependencies**

Run: `npm install`

Expected: exit code 0 and a generated `package-lock.json`.

- [ ] **Step 4: Copy source images without altering originals**

Copy these exact sources into the public paths listed above:

```text
C:\Users\user\Desktop\Agent智能体\360.png
  -> public/assets/tour/living-room.png
\\DCSERVER03\dc_server05\01_project\057_浪漫堂\T18_RM_001_賃貸住宅向け\00_UP\02_JPG\洗面変更後.jpg
  -> public/assets/tour/washroom.jpg
\\DCSERVER03\dc_server05\01_project\057_浪漫堂\T18_RM_001_賃貸住宅向け\00_UP\02_JPG\単身独身_ワークスペース.jpg
  -> public/assets/tour/bedroom.jpg
\\DCSERVER03\dc_server05\01_project\057_浪漫堂\T18_RM_001_賃貸住宅向け\00_UP\02_JPG\26WS_R0010BP_色調整.jpg
  -> public/assets/tour/kitchen.jpg
C:\Users\user\Desktop\Agent智能体\ChatGPT Image 2026年7月15日 18_32_11.png
  -> public/assets/floor-plan.png
```

Verify source and destination SHA-256 hashes match for every file. If a source is inaccessible, stop this step and request read access; do not fabricate or silently substitute an image.

- [ ] **Step 5: Verify the empty app builds**

Run: `npm run build`

Expected: exit code 0 and `dist/index.html` exists.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json vite.config.ts tsconfig*.json index.html src/main.tsx src/test/setup.ts public/assets
git commit -m "chore: scaffold Asakusa viewer"
```

If `git` is unavailable, record the skipped commit and continue without installing or altering Git.

---

### Task 2: Define typed demo data and persistent favorites

**Files:**
- Create: `src/data/properties.ts`
- Create: `src/data/properties.test.ts`
- Create: `src/hooks/useFavorites.ts`
- Create: `src/hooks/useFavorites.test.tsx`

**Interfaces:**
- Produces: `Room`, `FloorPlan`, `Property`, `properties`, `getProperty`, `getFloorPlan`, and `useFavorites()`.
- `useFavorites()` returns `{ favorites: string[]; isFavorite(id: string): boolean; toggle(id: string): void }`.

- [ ] **Step 1: Write failing data and persistence tests**

```ts
// src/data/properties.test.ts
import { describe, expect, it } from 'vitest';
import { properties } from './properties';

describe('tour room data', () => {
  it('uses panorama mode only for the 2:1 living-room asset', () => {
    const rooms = properties[0].plans[0].rooms;
    expect(rooms.map(({ id, mode }) => [id, mode])).toEqual([
      ['living', 'panorama'],
      ['washroom', 'still'],
      ['bedroom', 'still'],
      ['kitchen', 'still'],
    ]);
  });
});
```

```tsx
// src/hooks/useFavorites.test.tsx
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { useFavorites } from './useFavorites';

beforeEach(() => localStorage.clear());

it('persists a toggled floor plan', () => {
  const { result, unmount } = renderHook(() => useFavorites());
  act(() => result.current.toggle('asakusa-river-a'));
  expect(result.current.isFavorite('asakusa-river-a')).toBe(true);
  unmount();
  const next = renderHook(() => useFavorites());
  expect(next.result.current.isFavorite('asakusa-river-a')).toBe(true);
});
```

- [ ] **Step 2: Run tests and confirm failure**

Run: `npm test -- src/data/properties.test.ts src/hooks/useFavorites.test.tsx`

Expected: FAIL because modules do not exist.

- [ ] **Step 3: Implement the exact room contract and demo record**

```ts
// src/data/properties.ts
export type RoomMode = 'panorama' | 'still';

export interface Room {
  id: 'living' | 'washroom' | 'bedroom' | 'kitchen';
  label: string;
  mode: RoomMode;
  src: string;
  alt: string;
  yaw: number;
  pitch: number;
}

export interface FloorPlan {
  id: string;
  name: string;
  area: string;
  layout: string;
  image: string;
  rooms: Room[];
}

export interface Property {
  id: string;
  name: string;
  area: string;
  price: string;
  station: string;
  description: string;
  plans: FloorPlan[];
}

export const properties: Property[] = [{
  id: 'asakusa-river-residence',
  name: '浅草リバーレジデンス',
  area: '東京都台東区浅草（デモ）',
  price: '8,980万円〜',
  station: '浅草駅 徒歩6分（デモ）',
  description: '隅田川の光と下町の温もりを感じる、架空のデモ物件です。',
  plans: [{
    id: 'asakusa-river-a',
    name: 'A TYPE',
    area: '72.4㎡',
    layout: '2LDK + WIC',
    image: '/assets/floor-plan.png',
    rooms: [
      { id: 'living', label: 'リビング・ダイニング', mode: 'panorama', src: '/assets/tour/living-room.png', alt: 'リビング・ダイニングの360度パノラマ', yaw: 0, pitch: 0 },
      { id: 'washroom', label: '洗面室', mode: 'still', src: '/assets/tour/washroom.jpg', alt: '洗面室の固定視点イメージ', yaw: 0, pitch: 0 },
      { id: 'bedroom', label: 'ベッドルーム / ワークスペース', mode: 'still', src: '/assets/tour/bedroom.jpg', alt: 'ベッドルームのワークスペース固定視点イメージ', yaw: 0, pitch: 0 },
      { id: 'kitchen', label: 'キッチン', mode: 'still', src: '/assets/tour/kitchen.jpg', alt: 'キッチンの固定視点イメージ', yaw: 0, pitch: 0 },
    ],
  }],
}];

export const getProperty = (id: string) => properties.find((item) => item.id === id);
export const getFloorPlan = (property: Property, id: string) => property.plans.find((item) => item.id === id);
```

- [ ] **Step 4: Implement versioned favorite storage**

Use key `sumika:favorites:v1`. Parse only arrays of strings; any storage or JSON error returns `[]`. Update React state first, then attempt `localStorage.setItem` inside `try/catch`.

- [ ] **Step 5: Run tests**

Run: `npm test -- src/data/properties.test.ts src/hooks/useFavorites.test.tsx`

Expected: both test files PASS.

- [ ] **Step 6: Commit**

```bash
git add src/data src/hooks
git commit -m "feat: add typed property data and favorites"
```

---

### Task 3: Build the Japanese map, property, and favorites flow

**Files:**
- Create: `src/app/App.tsx`
- Create: `src/app/App.css`
- Create: `src/pages/MapPage.tsx`
- Create: `src/pages/PropertyPage.tsx`
- Create: `src/pages/FavoritesPage.tsx`
- Create: `src/components/FavoriteButton.tsx`

**Interfaces:**
- Consumes: `properties`, `getProperty`, and `useFavorites()` from Task 2.
- Produces routes `/`, `/property/:propertyId`, `/property/:propertyId/tour/:planId`, and `/favorites`.

- [ ] **Step 1: Write a failing navigation test**

Render `App` directly at `/` after setting `window.history.pushState({}, '', '/')`; `App` already owns its `BrowserRouter`, so the test must not wrap it in a second router. Click `浅草リバーレジデンス`, and expect a link named `360°内見を始める` whose href is `/property/asakusa-river-residence/tour/asakusa-river-a`.

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test -- src/app/App.test.tsx`

Expected: FAIL because `App` does not exist.

- [ ] **Step 3: Implement the route shell**

```tsx
// src/app/App.tsx
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { FavoritesPage } from '../pages/FavoritesPage';
import { MapPage } from '../pages/MapPage';
import { PropertyPage } from '../pages/PropertyPage';
import { TourPage } from '../pages/TourPage';
import './App.css';

export function App() {
  return (
    <BrowserRouter>
      <header className="site-header">
        <Link className="brand" to="/">SUMIKA</Link>
        <nav aria-label="メインナビゲーション">
          <Link to="/">地図から探す</Link>
          <Link to="/favorites">お気に入り</Link>
        </nav>
      </header>
      <Routes>
        <Route path="/" element={<MapPage />} />
        <Route path="/property/:propertyId" element={<PropertyPage />} />
        <Route path="/property/:propertyId/tour/:planId" element={<TourPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="*" element={<main><h1>ページが見つかりません</h1><Link to="/">地図に戻る</Link></main>} />
      </Routes>
    </BrowserRouter>
  );
}
```

- [ ] **Step 4: Implement the three content pages**

`MapPage` renders the Asakusa schematic with labels `浅草寺`, `雷門`, `隅田川`, and `東京スカイツリー`. `PropertyPage` resolves `propertyId`, shows the floor plan, demo disclaimer, and tour link. `FavoritesPage` resolves stored plan IDs and renders an empty state `お気に入りの間取りはまだありません。` when none exist.

- [ ] **Step 5: Apply the approved responsive visual system**

Use CSS variables for warm ivory, wood brown, charcoal, border, focus, and error colors. Desktop map uses a `minmax(280px, 34%) 1fr` grid; below 760px it stacks. Every control keeps a visible `:focus-visible` outline and no text is smaller than 12px.

- [ ] **Step 6: Run tests and build**

Run: `npm test -- src/app/App.test.tsx && npm run build`

Expected: tests PASS and build exits 0.

- [ ] **Step 7: Commit**

```bash
git add src/app src/pages src/components/FavoriteButton.tsx
git commit -m "feat: add Japanese property browsing flow"
```

---

### Task 4: Implement and prove the Three.js panorama lifecycle

**Files:**
- Create: `src/components/PanoramaViewer.tsx`
- Create: `src/components/PanoramaViewer.test.tsx`

**Interfaces:**
- Consumes: `src: string`, `yaw: number`, `pitch: number`, `onReady(): void`, and `onError(message: string): void`.
- Produces: an accessible canvas container with complete mount/unmount cleanup.

- [ ] **Step 1: Write failing lifecycle tests with mocked Three.js**

Mock `WebGLRenderer`, `TextureLoader`, `SphereGeometry`, `MeshBasicMaterial`, and `OrbitControls`. Assert that mount calls `geometry.scale(-1, 1, 1)`, disables pan, enables damping, and observes the container. After `unmount()`, assert calls to `cancelAnimationFrame`, `observer.disconnect`, `controls.dispose`, `geometry.dispose`, `material.dispose`, `texture.dispose`, `renderer.renderLists.dispose`, `renderer.dispose`, `renderer.forceContextLoss`, and canvas removal.

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test -- src/components/PanoramaViewer.test.tsx`

Expected: FAIL because `PanoramaViewer` does not exist.

- [ ] **Step 3: Implement the lifecycle in one effect**

```tsx
export interface PanoramaViewerProps {
  src: string;
  yaw: number;
  pitch: number;
  onReady: () => void;
  onError: (message: string) => void;
}

export function PanoramaViewer({ src, yaw, pitch, onReady, onError }: PanoramaViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let frame = 0;
    let texture: THREE.Texture | null = null;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 1100);
    camera.position.set(0, 0, 0.01);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(renderer.domElement);
    const geometry = new THREE.SphereGeometry(100, 64, 40);
    geometry.scale(-1, 1, 1);
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
    scene.add(new THREE.Mesh(geometry, material));
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(Math.sin(yaw), Math.sin(pitch), -Math.cos(yaw));
    controls.update();

    new THREE.TextureLoader().load(src, (loaded) => {
      if (disposed) { loaded.dispose(); return; }
      loaded.colorSpace = THREE.SRGBColorSpace;
      texture = loaded;
      material.map = loaded;
      material.needsUpdate = true;
      onReady();
    }, undefined, () => {
      if (!disposed) onError('パノラマ画像を読み込めませんでした。');
    });

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    });
    observer.observe(host);

    const render = () => {
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    render();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      texture?.dispose();
      geometry.dispose();
      material.dispose();
      renderer.renderLists.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [src, yaw, pitch, onReady, onError]);

  return <div ref={hostRef} className="panorama-host" role="img" aria-label="リビング・ダイニングの360度パノラマ" />;
}
```

- [ ] **Step 4: Stabilize callback identity at the caller**

`TourPage` must pass `useCallback` functions for `onReady` and `onError`; otherwise callback identity would recreate the entire WebGL scene on every render.

- [ ] **Step 5: Run lifecycle tests**

Run: `npm test -- src/components/PanoramaViewer.test.tsx`

Expected: all panorama lifecycle tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/PanoramaViewer.tsx src/components/PanoramaViewer.test.tsx
git commit -m "feat: add leak-safe Three.js panorama viewer"
```

---

### Task 5: Compose mixed room modes with race-safe fades

**Files:**
- Create: `src/components/StillImageViewer.tsx`
- Create: `src/components/RoomSwitcher.tsx`
- Create: `src/pages/TourPage.tsx`
- Create: `src/pages/TourPage.test.tsx`

**Interfaces:**
- Consumes: `Room[]`, `PanoramaViewer`, `StillImageViewer`, and `FavoriteButton`.
- Produces: four accessible room buttons, a 220ms fade, mode-specific Japanese help, loading, error, and retry states.

- [ ] **Step 1: Write failing interaction tests**

```tsx
it('switches from panorama to fixed kitchen image after a fade', async () => {
  renderTourAt('/property/asakusa-river-residence/tour/asakusa-river-a');
  expect(screen.getByText('ドラッグで見回す · スクロールでズーム')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'キッチン' }));
  await waitFor(() => expect(screen.getByAltText('キッチンの固定視点イメージ')).toBeInTheDocument());
  expect(screen.getByText('この画像は360°パノラマではありません')).toBeInTheDocument();
});
```

Add a fake-timer test that clicks washroom and immediately kitchen; after timers settle, only the kitchen image may be visible.

- [ ] **Step 2: Run the tests and confirm failure**

Run: `npm test -- src/pages/TourPage.test.tsx`

Expected: FAIL because mixed-mode components do not exist.

- [ ] **Step 3: Implement fixed-image mode**

```tsx
interface StillImageViewerProps { src: string; alt: string; onLoad: () => void; onError: () => void }

export function StillImageViewer({ src, alt, onLoad, onError }: StillImageViewerProps) {
  return <img className="still-viewer" src={src} alt={alt} onLoad={onLoad} onError={onError} />;
}
```

- [ ] **Step 4: Implement room switching with an incrementing request token**

On click, increment `switchTokenRef.current`, set phase to `leaving`, and after 220ms replace the active room only if the captured token still matches. The new room sets phase `loading`; `onReady` or image `onLoad` changes it to `visible`. Error state shows `画像を読み込めませんでした。` and a `もう一度試す` button.

- [ ] **Step 5: Respect reduced motion**

CSS uses `@media (prefers-reduced-motion: reduce) { .viewer-surface { transition-duration: 0.01ms; } }`. The state machine remains unchanged so loading and race behavior are still deterministic.

- [ ] **Step 6: Run interaction tests and build**

Run: `npm test -- src/pages/TourPage.test.tsx && npm run build`

Expected: tests PASS and build exits 0.

- [ ] **Step 7: Commit**

```bash
git add src/components/StillImageViewer.tsx src/components/RoomSwitcher.tsx src/pages/TourPage.tsx src/pages/TourPage.test.tsx src/app/App.css
git commit -m "feat: add mixed panorama room tour"
```

---

### Task 6: Run browser acceptance and memory-cleanup checks

**Files:**
- Create: `playwright.config.ts`
- Create: `e2e/tour.spec.ts`
- Modify: `src/components/PanoramaViewer.tsx` only if browser evidence exposes a defect

**Interfaces:**
- Consumes: complete app from Tasks 1–5.
- Produces: repeatable build, interaction, console, and cleanup evidence.

- [ ] **Step 1: Add Playwright configuration**

Configure `webServer.command` as `npm run dev -- --host 127.0.0.1`, `webServer.url` as `http://127.0.0.1:5173`, reuse disabled, and Chromium as the only project.

- [ ] **Step 2: Write the end-to-end route**

The test must:

1. Open `/`.
2. Select `浅草リバーレジデンス`.
3. Open `A TYPE` and start `360°内見`.
4. Confirm one canvas exists and the panorama help text is visible.
5. Drag the canvas and wheel to zoom.
6. Switch to `洗面室`, `ベッドルーム / ワークスペース`, and `キッチン`, verifying each image `alt`.
7. Switch back to `リビング・ダイニング` and confirm the canvas returns.
8. Toggle favorite, reload, and confirm the selected state persists.
9. Navigate between property and tour ten times.
10. Fail on any collected `console.error` or uncaught page error.

- [ ] **Step 3: Run unit tests and production build**

Run: `npm test && npm run build`

Expected: all Vitest tests PASS; TypeScript and Vite build exit 0.

- [ ] **Step 4: Run browser tests**

Run: `npm run test:e2e`

Expected: Chromium test PASS with no console errors.

- [ ] **Step 5: Perform manual interaction and memory check**

Start `npm run dev -- --host 127.0.0.1`. In Chromium DevTools:

- Drag a full horizontal rotation and verify the seam is acceptable.
- Wheel in and out and confirm zoom limits remain usable.
- Rapidly click all four room buttons for at least 30 seconds.
- Enter and leave the tour 20 times.
- Confirm no detached canvas nodes accumulate and heap usage returns near its prior baseline after forced garbage collection.
- Confirm no repeated WebGL context or texture errors appear.

- [ ] **Step 6: Final asset and source-safety audit**

Run SHA-256 on every copied asset and its source. Expected: each source/destination pair matches. Confirm no command moved, renamed, edited, or deleted any original user file.

- [ ] **Step 7: Commit**

```bash
git add playwright.config.ts e2e src
git commit -m "test: verify panorama tour acceptance"
```

---

## Completion Evidence

- `npm test`: all tests pass.
- `npm run build`: TypeScript and Vite succeed.
- `npm run test:e2e`: Chromium acceptance test passes.
- Manual drag, wheel, fade, rapid switch, navigation, console, and memory checks are recorded.
- All original source images remain unchanged and present.
