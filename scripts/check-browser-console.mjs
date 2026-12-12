import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'

const baseUrl = 'http://127.0.0.1:4173'
const routes = [
  '/',
  '/how-to-search',
  '/how-to-use-summary-page',
  '/about',
  '/suspected-issues-summary',
  '/reported-myocarditis-issues',
  '/reported-death-issues',
  '/reference-of-suspected-issues-reports',
  '/summary-from-medical-institution',
  '/reports-from-medical-institution',
  '/reference-of-medical-institution-reports',
  '/certified-health-hazard-summary',
  '/certified-issues',
  '/certified-symptoms'
]

const server = spawn(
  process.execPath,
  [
    'node_modules/vite/bin/vite.js',
    '--host',
    '127.0.0.1',
    '--port',
    '4173',
    '--strictPort'
  ],
  { stdio: 'inherit' }
)

let browser
const issues = []

try {
  const startupDeadline = Date.now() + 30_000
  let serverReady = false
  while (Date.now() < startupDeadline) {
    if (server.exitCode !== null) {
      throw new Error(`Vite exited with code ${server.exitCode}`)
    }

    try {
      const response = await fetch(baseUrl)
      if (response.ok) {
        serverReady = true
        break
      }
    } catch {
      await delay(250)
    }
  }

  if (!serverReady) {
    throw new Error('Timed out waiting for the Vite development server')
  }

  browser = await chromium.launch()
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 800, height: 900 }
  ]) {
    const page = await browser.newPage({ viewport })
    let currentRoute = ''
    page.on('console', (message) => {
      if (message.type() === 'warning' || message.type() === 'error') {
        issues.push(
          `${viewport.width}px ${currentRoute}: console.${message.type()}: ${message.text()}`
        )
      }
    })
    page.on('pageerror', (error) => {
      issues.push(`${viewport.width}px ${currentRoute}: uncaught error: ${error.message}`)
    })

    for (const route of routes) {
      currentRoute = route
      try {
        await page.goto(`${baseUrl}/#${route}`, { waitUntil: 'domcontentloaded' })
        const main = page.locator('main')
        await main.waitFor({ state: 'visible' })
        await page.waitForFunction(
          () => Boolean(document.querySelector('main')?.innerText.trim()),
          null,
          { timeout: 15_000 }
        )
        await page.waitForTimeout(500)
        console.log(`Checked ${route} at ${viewport.width}px`)
      } catch (error) {
        issues.push(`${viewport.width}px ${route}: navigation failed: ${error.message}`)
      }
    }

    await page.close()
  }

  if (issues.length) {
    console.error('\nBrowser check failed:')
    for (const issue of issues) {
      console.error(`- ${issue}`)
    }
    process.exitCode = 1
  } else {
    console.log(
      `\nNo browser console warnings or errors across ${routes.length} routes at both viewport sizes.`
    )
  }
} catch (error) {
  console.error(error)
  process.exitCode = 1
} finally {
  await browser?.close()
  server.kill()
}
