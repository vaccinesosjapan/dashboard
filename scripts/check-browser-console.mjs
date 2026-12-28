import { spawn } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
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
const checks = []
const startedAt = new Date().toISOString()
const jsonReportPath = resolve('browser-check-report.json')
const markdownReportPath = resolve('browser-check-report.md')
let runError

const addIssue = (check, issue) => {
  check.status = 'failed'
  check.issues.push(issue)
  issues.push(`${check.viewport}px ${check.route}: ${issue}`)
}

const createMarkdownReport = (report) => {
  const status = report.status === 'passed' ? 'Passed' : 'Failed'
  const rows = report.checks
    .map((check) => {
      const issuesText = check.issues.length
        ? check.issues.map((issue) => issue.replaceAll('|', '\\|')).join('<br>')
        : '-'
      return `| ${check.viewport}px | ${check.route} | ${check.status} | ${issuesText} |`
    })
    .join('\n')

  return [
    '# Browser console smoke test',
    '',
    `**Status:** ${status}`,
    '',
    `- Routes: ${report.routes.length}`,
    `- Viewports: ${report.viewports.join(', ')}`,
    `- Checks: ${report.checks.length}`,
    `- Issues: ${report.issues.length}`,
    '',
    '| Viewport | Route | Status | Issues |',
    '| --- | --- | --- | --- |',
    rows
  ].join('\n')
}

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
    let currentCheck
    page.on('console', (message) => {
      if (message.type() === 'warning' || message.type() === 'error') {
        const location = message.location()
        if (currentCheck) {
          addIssue(
            currentCheck,
            `console.${message.type()}: ${message.text()} (${location.url}:${location.lineNumber}:${location.columnNumber})`
          )
        }
      }
    })
    page.on('pageerror', (error) => {
      if (currentCheck) {
        addIssue(currentCheck, `uncaught error: ${error.message}`)
      }
    })

    for (const route of routes) {
      currentCheck = {
        viewport: viewport.width,
        route,
        status: 'passed',
        issues: []
      }
      checks.push(currentCheck)
      try {
        await page.goto(`${baseUrl}/#${route}`, { waitUntil: 'domcontentloaded' })
        await page.waitForLoadState('networkidle')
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
        addIssue(currentCheck, `navigation failed: ${error.message}`)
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
  runError = error
  console.error(error)
  process.exitCode = 1
} finally {
  await browser?.close()
  server.kill()

  if (runError) {
    issues.push(`setup failed: ${runError.message}`)
  }

  const report = {
    startedAt,
    completedAt: new Date().toISOString(),
    status: issues.length ? 'failed' : 'passed',
    baseUrl,
    routes,
    viewports: [1280, 800],
    checks,
    issues
  }

  await writeFile(jsonReportPath, `${JSON.stringify(report, null, 2)}\n`)
  await writeFile(markdownReportPath, `${createMarkdownReport(report)}\n`)
}
