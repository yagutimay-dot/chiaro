import { expect, test, type ConsoleMessage, type Page } from '@playwright/test'

const propertyName = '浅草リバーレジデンス'
const tourPath = '/property/asakusa-river-residence/tour/asakusa-river-a'
const propertyPath = '/property/asakusa-river-residence'
const panoramaHelp = 'ドラッグで見回す · スクロールでズーム'
const fixedModeNotice = 'この画像は360°パノラマではありません'
const mediaError = '画像を読み込めませんでした。'
const expectedMissingAssets = new Set([
  '/assets/floor-plan.png',
  '/assets/tour/living-room.png',
  '/assets/tour/washroom.jpg',
  '/assets/tour/bedroom.jpg',
  '/assets/tour/kitchen.jpg',
])

interface BrowserEvidence {
  consoleErrors: string[]
  pageErrors: string[]
  failedRequests: string[]
  mediaAssetResponses: string[]
  webglWarnings: string[]
  fixedMediaOutcomes: string[]
}

function pathname(value: string) {
  try {
    return new URL(value).pathname
  } catch {
    return value
  }
}

function isExpectedMissingAsset(value: string) {
  return expectedMissingAssets.has(pathname(value))
}

function describeConsoleMessage(message: ConsoleMessage) {
  const location = message.location()
  return `${message.type()}: ${message.text()}${location.url ? ` @ ${location.url}` : ''}`
}

function collectBrowserEvidence(page: Page): BrowserEvidence {
  const evidence: BrowserEvidence = {
    consoleErrors: [],
    pageErrors: [],
    failedRequests: [],
    mediaAssetResponses: [],
    webglWarnings: [],
    fixedMediaOutcomes: [],
  }

  page.on('console', (message) => {
    const description = describeConsoleMessage(message)
    const locationUrl = message.location().url
    if (/webgl|context_lost_webgl/i.test(description)) evidence.webglWarnings.push(description)
    if (message.type() !== 'error') return

    if (isExpectedMissingAsset(locationUrl) && /404|failed to load resource/i.test(message.text())) {
      return
    }
    evidence.consoleErrors.push(description)
  })
  page.on('pageerror', (error) => evidence.pageErrors.push(error.stack ?? error.message))
  page.on('requestfailed', (request) => {
    const description = `${request.method()} ${request.url()} :: ${request.failure()?.errorText ?? 'unknown failure'}`
    if (!isExpectedMissingAsset(request.url())) evidence.failedRequests.push(description)
  })
  page.on('response', (response) => {
    if (isExpectedMissingAsset(response.url())) {
      evidence.mediaAssetResponses.push(
        `${response.status()} ${pathname(response.url())} ${response.headers()['content-type'] ?? 'unknown content-type'}`,
      )
    }
  })
  return evidence
}

async function openTourFromMap(page: Page) {
  await page.goto('/')
  await page.getByRole('link', { name: propertyName }).click()
  await expect(page).toHaveURL(propertyPath)
  await expect(page.getByRole('heading', { name: 'A TYPE' })).toBeVisible()
  await page.getByRole('link', { name: /360°内見を始める/ }).click()
  await expect(page).toHaveURL(tourPath)
}

async function expectOnlyOneCanvas(page: Page) {
  await expect(page.locator('.panorama-host canvas')).toHaveCount(1)
  await expect(page.locator('canvas')).toHaveCount(1)
}

async function waitForFixedMediaOutcome(page: Page, alt: string) {
  const image = page.getByRole('img', { name: alt })
  let outcome: 'loaded' | 'error' | 'pending' = 'pending'
  await expect.poll(async () => {
    const alert = page.getByRole('alert').getByText(mediaError, { exact: true })
    if (await alert.isVisible().catch(() => false)) return (outcome = 'error')
    return (outcome = await image.evaluate((element) => {
      const imageElement = element as HTMLImageElement
      return imageElement.complete && imageElement.naturalWidth > 0 ? 'loaded' : 'pending'
    }))
  }).not.toBe('pending')
  if (outcome === 'error') {
    await expect(page.getByRole('alert').getByText(mediaError, { exact: true })).toBeVisible()
  } else {
    await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
  return outcome
}

interface DetachedDomNode {
  nodeName: string
  children?: DetachedDomNode[]
}

function countCanvasNodes(node: DetachedDomNode): number {
  return (node.nodeName.toLowerCase() === 'canvas' ? 1 : 0)
    + (node.children ?? []).reduce((total, child) => total + countCanvasNodes(child), 0)
}

async function collectMemoryEvidence(page: Page) {
  const session = await page.context().newCDPSession(page)
  await session.send('DOM.enable')
  await session.send('HeapProfiler.collectGarbage')
  await session.send('Performance.enable')
  const metrics = await session.send('Performance.getMetrics') as {
    metrics: Array<{ name: string; value: number }>
  }
  const detached = await session.send('DOM.getDetachedDomNodes') as {
    detachedNodes: Array<{ treeNode: DetachedDomNode }>
  }
  await session.detach()
  return {
    heap: metrics.metrics.find((metric) => metric.name === 'JSHeapUsedSize')?.value ?? null,
    detachedCanvasCount: detached.detachedNodes.reduce(
      (total, detachedNode) => total + countCanvasNodes(detachedNode.treeNode),
      0,
    ),
    detachedNodeRootCount: detached.detachedNodes.length,
  }
}

test('completes the mixed-mode tour and records cleanup evidence', async ({ page, browserName, browser }) => {
  test.skip(browserName !== 'chromium', 'Task 6 requires Chromium evidence')
  const evidence = collectBrowserEvidence(page)
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())

  await openTourFromMap(page)
  await expectOnlyOneCanvas(page)
  await expect(page.getByText(panoramaHelp, { exact: true })).toBeVisible()

  const canvas = page.locator('.panorama-host canvas')
  const box = await canvas.boundingBox()
  expect(box, 'panorama canvas must have an interactive size').not.toBeNull()
  if (box) {
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.5)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.5, { steps: 12 })
    await page.mouse.up()
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5)
    await page.mouse.wheel(0, -240)
    await page.mouse.wheel(0, 240)
  }

  const fixedRooms = [
    { label: '洗面室', alt: '洗面室の固定視点イメージ' },
    { label: 'ベッドルーム / ワークスペース', alt: 'ベッドルームのワークスペース固定視点イメージ' },
    { label: 'キッチン', alt: 'キッチンの固定視点イメージ' },
  ]
  for (const room of fixedRooms) {
    await page.getByRole('button', { name: room.label }).click()
    await expect(page.getByRole('img', { name: room.alt })).toBeAttached()
    await expect(page.getByText(fixedModeNotice, { exact: true })).toBeVisible()
    evidence.fixedMediaOutcomes.push(`${room.label}: ${await waitForFixedMediaOutcome(page, room.alt)}`)
  }

  await page.getByRole('button', { name: 'リビング・ダイニング' }).click()
  await expectOnlyOneCanvas(page)
  await expect(page.getByText(panoramaHelp, { exact: true })).toBeVisible()

  const favorite = page.getByRole('button', { name: 'お気に入りに追加' })
  await favorite.click()
  await expect(page.getByRole('button', { name: 'お気に入りから削除' })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.getByRole('button', { name: 'お気に入りから削除' })).toHaveAttribute('aria-pressed', 'true')
  await expectOnlyOneCanvas(page)

  const rapidLabels = ['洗面室', 'ベッドルーム / ワークスペース', 'リビング・ダイニング', 'キッチン']
  for (let index = 0; index < 120; index += 1) {
    await page.getByRole('button', { name: rapidLabels[index % rapidLabels.length] }).click()
    await page.waitForTimeout(25)
  }
  await expect(page.getByRole('button', { name: 'キッチン' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('heading', { name: 'キッチン' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'キッチンの固定視点イメージ' })).toBeAttached()

  await page.getByRole('button', { name: 'リビング・ダイニング' }).click()
  await expectOnlyOneCanvas(page)
  const memoryBefore = await collectMemoryEvidence(page)
  const connectedCanvasCounts: number[] = [await page.locator('canvas').count()]

  for (let index = 0; index < 10; index += 1) {
    await page.getByRole('link', { name: '物件詳細に戻る' }).click()
    await expect(page).toHaveURL(propertyPath)
    connectedCanvasCounts.push(await page.locator('canvas').count())
    await page.getByRole('link', { name: /360°内見を始める/ }).click()
    await expect(page).toHaveURL(tourPath)
    await expectOnlyOneCanvas(page)
    connectedCanvasCounts.push(await page.locator('canvas').count())
  }

  const memoryAfter = await collectMemoryEvidence(page)
  const browserVersion = browser.version()
  const heapGrowth = memoryBefore.heap === null || memoryAfter.heap === null
    ? null
    : memoryAfter.heap - memoryBefore.heap
  console.log(`BROWSER_EVIDENCE ${JSON.stringify({
    browserVersion,
    memoryBefore,
    memoryAfter,
    heapGrowth,
    connectedCanvasCounts,
    ...evidence,
  })}`)

  expect(connectedCanvasCounts.every((count) => count === 0 || count === 1)).toBe(true)
  expect(connectedCanvasCounts.at(-1)).toBe(1)
  expect(memoryAfter.detachedCanvasCount, 'detached canvas count after forced GC').toBe(0)
  if (memoryBefore.heap !== null && memoryAfter.heap !== null) {
    expect(memoryAfter.heap, 'heap must not show conservative runaway growth after forced GC')
      .toBeLessThan(memoryBefore.heap * 3 + 32 * 1024 * 1024)
  }
  const repeatedWebglWarnings = evidence.webglWarnings.filter((warning, index, warnings) => warnings.indexOf(warning) !== index)
  expect(repeatedWebglWarnings, 'repeated WebGL warnings').toEqual([])
  expect(evidence.consoleErrors, 'unexpected application console.error entries').toEqual([])
  expect(evidence.pageErrors, 'uncaught page errors').toEqual([])
  expect(evidence.failedRequests, 'unexpected failed application requests').toEqual([])
  expect(new Set(evidence.mediaAssetResponses.map((response) => response.split(' ')[1]))).toEqual(expectedMissingAssets)
})
