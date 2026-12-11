import fs from 'node:fs/promises'
import http from 'node:http'
import https from 'node:https'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  assertPublicUrl,
  canonicalizeUrl,
  extractMetadata,
  injectOverlayScript,
  sanitizeSiteInput,
  screenshotCoverUrl,
} from './lib.js'
import {
  addReport,
  createId,
  deleteWebsite,
  recordVisit,
  SiteSquareStore,
  summarizeWebsites,
} from './store.js'

const rootDirectory = path.dirname(fileURLToPath(import.meta.url))
const publicDirectory = path.join(rootDirectory, 'public')
const consoleDirectory = path.join(publicDirectory, 'console')
const upstream = new URL(process.env.NEW_API_UPSTREAM || 'http://127.0.0.1:3002')
const canvasUpstream = new URL(process.env.CANVAS_UPSTREAM || 'http://127.0.0.1:3003')
const statusUpstream = new URL(process.env.STATUS_UPSTREAM || 'http://127.0.0.1:8787')
// Mirrors the nginx rule: these API prefixes belong to the canvas app, not the main API.
const canvasApiPattern =
  /^\/api\/(?:auth(?:\/|$)|settings$|storage(?:\/|$)|media(?:\/|$)|files(?:\/|$)|ai(?:\/|$)|anonymous(?:\/|$)|proxy-image$|prompts(?:\/|$)|assets$|v1\/(?:images|responses|chat|audio|tts|canvas|ai-logs|videos|video-tasks|media|workflows|storage|files|user-config|user-data|generation-logs)(?:\/|$))/
const port = Number(process.env.SITE_SQUARE_PORT || 3010)
// The status embed page references its assets from the site root (/app.js, /styles.css, /theme.js).
const statusAssetPattern = /^\/(?:app\.js|styles\.css|theme\.js|favicon\.svg)$/
const reportThreshold = Math.max(2, Number(process.env.SITE_SQUARE_REPORT_THRESHOLD || 3))
const linkCheckHours = Math.max(1, Number(process.env.SITE_SQUARE_LINK_CHECK_HOURS || 6))
const dataPath = path.resolve(rootDirectory, process.env.SITE_SQUARE_DATA || './data/site-square.json')
const store = new SiteSquareStore(dataPath)
const identityCache = new Map()

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
}

function sendJson(response, status, data) {
  response.writeHead(status, {
    'cache-control': 'no-store',
    'content-type': 'application/json; charset=utf-8',
  })
  response.end(JSON.stringify(data))
}

function sendSuccess(response, data, status = 200) {
  sendJson(response, status, { success: true, data })
}

function sendError(response, status, message, code = 'SITE_SQUARE_ERROR') {
  sendJson(response, status, { success: false, code, message })
}

async function readJson(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > 1024 * 1024) throw new Error('Request body is too large')
    chunks.push(chunk)
  }
  if (!chunks.length) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function upstreamJson(urlPath, options = {}) {
  const response = await fetch(new URL(urlPath, upstream), {
    ...options,
    headers: {
      accept: 'application/json',
      ...(options.headers || {}),
    },
  })
  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = { success: false, message: `Upstream returned HTTP ${response.status}` }
  }
  return { response, payload }
}

async function createSession(request, response) {
  const { response: upstreamResponse, payload } = await upstreamJson('/api/user/auth/refresh', {
    method: 'POST',
    headers: {
      cookie: request.headers.cookie || '',
      origin: upstream.origin,
      'user-agent': request.headers['user-agent'] || 'site-square-overlay',
    },
  })
  const cookies = upstreamResponse.headers.getSetCookie?.() || []
  if (cookies.length) response.setHeader('set-cookie', cookies)
  if (!upstreamResponse.ok || !payload?.success || !payload?.data?.access_token) {
    sendError(response, 401, payload?.message || 'Please sign in first', 'AUTH_REQUIRED')
    return null
  }
  identityCache.set(payload.data.access_token, {
    expiresAt: Date.now() + 30_000,
    user: payload.data.user,
  })
  sendSuccess(response, payload.data)
  return payload.data
}

async function authenticate(request) {
  const authorization = String(request.headers.authorization || '')
  const token = authorization.toLowerCase().startsWith('bearer ') ? authorization.slice(7).trim() : ''
  if (!token) return null
  const cached = identityCache.get(token)
  if (cached && cached.expiresAt > Date.now()) return cached.user
  const { response, payload } = await upstreamJson('/api/user/self', {
    headers: { authorization: `Bearer ${token}` },
  })
  if (!response.ok || !payload?.success || !payload?.data) return null
  identityCache.set(token, { expiresAt: Date.now() + 30_000, user: payload.data })
  return payload.data
}

function isAdmin(user) {
  return Number(user?.role || 0) >= 10
}

function requireCategory(data, categoryId) {
  if (!data.categories.some((category) => category.id === categoryId && category.active !== false)) {
    throw new Error('Please select a valid category')
  }
}

function ensureUniqueUrl(data, canonicalUrl, ignoredId = '') {
  const duplicateWebsite = data.websites.find(
    (website) => website.canonicalUrl === canonicalUrl && website.id !== ignoredId && website.status !== 'archived'
  )
  const duplicateSubmission = data.submissions.find(
    (submission) =>
      submission.canonicalUrl === canonicalUrl &&
      submission.id !== ignoredId &&
      ['pending', 'approved'].includes(submission.status)
  )
  if (duplicateWebsite || duplicateSubmission) throw new Error('This website has already been submitted')
}

async function readLimitedText(response, limit = 2 * 1024 * 1024) {
  if (!response.body) return ''
  const reader = response.body.getReader()
  const chunks = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.length
    if (total > limit) {
      await reader.cancel()
      throw new Error('The website page is too large to inspect')
    }
    chunks.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}

async function fetchPublicPage(rawUrl) {
  let currentUrl = await assertPublicUrl(rawUrl)
  for (let redirects = 0; redirects <= 3; redirects += 1) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8_000)
    try {
      const response = await fetch(currentUrl, {
        headers: {
          accept: 'text/html,application/xhtml+xml',
          'user-agent': 'SiteSquareBot/1.0 (+metadata preview)',
        },
        redirect: 'manual',
        signal: controller.signal,
      })
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location')
        if (!location || redirects === 3) throw new Error('The website redirected too many times')
        currentUrl = await assertPublicUrl(new URL(location, currentUrl).toString())
        continue
      }
      if (!response.ok) throw new Error(`The website returned HTTP ${response.status}`)
      const contentType = response.headers.get('content-type') || ''
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
        throw new Error('The URL does not point to a website page')
      }
      return { html: await readLimitedText(response), url: currentUrl }
    } finally {
      clearTimeout(timeout)
    }
  }
  throw new Error('Unable to inspect the website')
}

async function inspectMetadata(rawUrl) {
  const page = await fetchPublicPage(rawUrl)
  const metadata = extractMetadata(page.html, page.url)
  if (metadata.cover) {
    try {
      metadata.cover = await assertPublicUrl(metadata.cover)
    } catch {
      metadata.cover = ''
    }
  }
  return { ...metadata, url: canonicalizeUrl(page.url) }
}

function resolveCover(fields, url) {
  if (fields.coverMode === 'screenshot') return { ...fields, cover: screenshotCoverUrl(url) }
  if (fields.coverMode === 'embed') return { ...fields, cover: '' }
  return fields
}

function publicBootstrap(data, user) {
  const websites = summarizeWebsites(data)
    .filter((website) => website.status === 'active')
    .sort((left, right) => {
      if (left.featured !== right.featured) return Number(right.featured) - Number(left.featured)
      return Number(left.featuredOrder || left.sort || 0) - Number(right.featuredOrder || right.sort || 0)
    })
  return {
    categories: data.categories.filter((category) => category.active !== false).sort((a, b) => a.sort - b.sort),
    websites,
    submissions: data.submissions
      .filter((submission) => String(submission.submitterId) === String(user.id))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    user,
  }
}

function adminBootstrap(data) {
  const websites = summarizeWebsites(data).sort((a, b) => (a.sort || 0) - (b.sort || 0))
  const dailyVisits = Array.from({ length: 7 }, (_, index) => {
    const day = new Date()
    day.setUTCHours(0, 0, 0, 0)
    day.setUTCDate(day.getUTCDate() - (6 - index))
    const date = day.toISOString().slice(0, 10)
    return { date, count: data.visits.filter((visit) => visit.date === date).length }
  })
  return {
    categories: data.categories.slice().sort((a, b) => a.sort - b.sort),
    reports: data.reports.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    submissions: data.submissions.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    websites,
    stats: {
      active: websites.filter((website) => website.status === 'active').length,
      hidden: websites.filter((website) => website.status === 'hidden').length,
      pending: data.submissions.filter((submission) => submission.status === 'pending').length,
      openReports: data.reports.filter((report) => report.status === 'open').length,
      dailyVisits,
    },
  }
}

async function handleApi(request, response, route) {
  const user = await authenticate(request)
  if (!user) {
    sendError(response, 401, 'Please sign in first', 'AUTH_REQUIRED')
    return
  }

  if (request.method === 'GET' && route === '/bootstrap') {
    sendSuccess(response, publicBootstrap(await store.load(), user))
    return
  }
  if (request.method === 'POST' && route === '/metadata') {
    const input = await readJson(request)
    const canonicalUrl = canonicalizeUrl(input.url)
    ensureUniqueUrl(await store.load(), canonicalUrl, isAdmin(user) ? String(input.ignoredId || '') : '')
    sendSuccess(response, await inspectMetadata(canonicalUrl))
    return
  }
  if (request.method === 'POST' && route === '/submissions') {
    const input = await readJson(request)
    const canonicalUrl = canonicalizeUrl(input.url)
    await assertPublicUrl(canonicalUrl)
    const metadata = input.skipMetadata ? {} : await inspectMetadata(canonicalUrl).catch(() => ({}))
    const result = await store.update((data) => {
      ensureUniqueUrl(data, canonicalUrl)
      const fields = resolveCover(sanitizeSiteInput(input, metadata), canonicalUrl)
      requireCategory(data, fields.categoryId)
      if (!fields.name) throw new Error('Website name is required')
      const now = new Date().toISOString()
      const submission = {
        id: createId('submission'),
        ...fields,
        url: canonicalUrl,
        canonicalUrl,
        domain: new URL(canonicalUrl).hostname.replace(/^www\./, ''),
        submitterId: user.id,
        submitterName: user.display_name || user.username,
        status: 'pending',
        rejectionReason: '',
        createdAt: now,
        updatedAt: now,
      }
      data.submissions.push(submission)
      return submission
    })
    sendSuccess(response, result, 201)
    return
  }
  const submissionMatch = route.match(/^\/submissions\/([^/]+)$/)
  if (request.method === 'PUT' && submissionMatch) {
    const input = await readJson(request)
    const existingSubmission = (await store.load()).submissions.find((item) => item.id === submissionMatch[1])
    const canonicalUrl = canonicalizeUrl(input.url || existingSubmission?.url || '')
    await assertPublicUrl(canonicalUrl)
    const result = await store.update((data) => {
      const submission = data.submissions.find((item) => item.id === submissionMatch[1])
      if (!submission || String(submission.submitterId) !== String(user.id)) throw new Error('Submission not found')
      if (submission.status !== 'rejected') throw new Error('Only rejected submissions can be resubmitted')
      ensureUniqueUrl(data, canonicalUrl, submission.id)
      const fields = resolveCover(sanitizeSiteInput(input, submission), canonicalUrl)
      requireCategory(data, fields.categoryId)
      if (!fields.name) throw new Error('Website name is required')
      Object.assign(submission, fields, {
        url: canonicalUrl,
        canonicalUrl,
        domain: new URL(canonicalUrl).hostname.replace(/^www\./, ''),
        status: 'pending',
        rejectionReason: '',
        updatedAt: new Date().toISOString(),
      })
      return submission
    })
    sendSuccess(response, result)
    return
  }
  const visitMatch = route.match(/^\/websites\/([^/]+)\/visit$/)
  if (request.method === 'POST' && visitMatch) {
    const result = await store.update((data) => {
      const website = data.websites.find((item) => item.id === visitMatch[1] && item.status === 'active')
      if (!website) throw new Error('Website not found')
      return { counted: recordVisit(data, website.id, user.id), url: website.url }
    })
    sendSuccess(response, result)
    return
  }
  const reportMatch = route.match(/^\/websites\/([^/]+)\/report$/)
  if (request.method === 'POST' && reportMatch) {
    const input = await readJson(request)
    const allowedTypes = ['broken', 'prohibited', 'misinformation', 'phishing', 'other']
    if (!allowedTypes.includes(input.type)) throw new Error('Please select a report type')
    const result = await store.update((data) => {
      const website = data.websites.find((item) => item.id === reportMatch[1])
      if (!website) throw new Error('Website not found')
      return addReport(
        data,
        {
          websiteId: website.id,
          reporterId: user.id,
          reporterName: user.display_name || user.username,
          type: input.type,
          details: sanitizeSiteInput({ description: input.details }).description,
        },
        reportThreshold
      )
    })
    sendSuccess(response, result, 201)
    return
  }

  if (!isAdmin(user)) {
    sendError(response, 403, 'Administrator access is required', 'ADMIN_REQUIRED')
    return
  }
  if (request.method === 'GET' && route === '/admin/bootstrap') {
    sendSuccess(response, adminBootstrap(await store.load()))
    return
  }
  if (request.method === 'POST' && route === '/admin/websites') {
    const input = await readJson(request)
    const canonicalUrl = canonicalizeUrl(input.url)
    await assertPublicUrl(canonicalUrl)
    const metadata = await inspectMetadata(canonicalUrl).catch(() => ({}))
    const website = await store.update((data) => {
      ensureUniqueUrl(data, canonicalUrl)
      const fields = resolveCover(sanitizeSiteInput(input, metadata), canonicalUrl)
      requireCategory(data, fields.categoryId)
      if (!fields.name) throw new Error('Website name is required')
      const now = new Date().toISOString()
      const record = {
        id: createId('website'),
        ...fields,
        url: canonicalUrl,
        canonicalUrl,
        domain: new URL(canonicalUrl).hostname.replace(/^www\./, ''),
        featured: Boolean(input.featured),
        featuredOrder: data.websites.length,
        sort: data.websites.length,
        status: 'active',
        consecutiveFailures: 0,
        lastCheckedAt: '',
        createdAt: now,
        updatedAt: now,
      }
      data.websites.push(record)
      return record
    })
    sendSuccess(response, website, 201)
    return
  }
  const websiteMatch = route.match(/^\/admin\/websites\/([^/]+)$/)
  if (request.method === 'DELETE' && websiteMatch) {
    const deleted = await store.update((data) => deleteWebsite(data, websiteMatch[1]))
    if (!deleted) {
      sendError(response, 404, 'Website not found', 'NOT_FOUND')
      return
    }
    sendSuccess(response, { id: deleted.id })
    return
  }
  if (request.method === 'PATCH' && websiteMatch) {
    const input = await readJson(request)
    const existingWebsite = (await store.load()).websites.find((item) => item.id === websiteMatch[1])
    const canonicalUrl = canonicalizeUrl(input.url || existingWebsite?.url || '')
    await assertPublicUrl(canonicalUrl)
    const website = await store.update((data) => {
      const current = data.websites.find((item) => item.id === websiteMatch[1])
      if (!current) throw new Error('Website not found')
      ensureUniqueUrl(data, canonicalUrl, current.id)
      const fields = resolveCover(sanitizeSiteInput(input, current), canonicalUrl)
      requireCategory(data, fields.categoryId)
      Object.assign(current, fields, {
        url: canonicalUrl,
        canonicalUrl,
        domain: new URL(canonicalUrl).hostname.replace(/^www\./, ''),
        featured: input.featured === undefined ? current.featured : Boolean(input.featured),
        status: ['active', 'hidden', 'archived'].includes(input.status) ? input.status : current.status,
        updatedAt: new Date().toISOString(),
      })
      return current
    })
    sendSuccess(response, website)
    return
  }
  const reviewMatch = route.match(/^\/admin\/submissions\/([^/]+)\/review$/)
  if (request.method === 'POST' && reviewMatch) {
    const input = await readJson(request)
    const result = await store.update((data) => {
      const submission = data.submissions.find((item) => item.id === reviewMatch[1])
      if (!submission || submission.status !== 'pending') throw new Error('Pending submission not found')
      if (!['approved', 'rejected'].includes(input.decision)) throw new Error('Invalid review decision')
      const now = new Date().toISOString()
      submission.status = input.decision
      submission.rejectionReason = input.decision === 'rejected' ? String(input.reason || '').trim().slice(0, 360) : ''
      submission.reviewerId = user.id
      submission.reviewedAt = now
      submission.updatedAt = now
      if (input.decision === 'rejected') {
        if (!submission.rejectionReason) throw new Error('A rejection reason is required')
        return { submission }
      }
      ensureUniqueUrl(data, submission.canonicalUrl, submission.id)
      const website = {
        id: createId('website'),
        ...resolveCover(sanitizeSiteInput(input, submission), submission.canonicalUrl),
        url: submission.url,
        canonicalUrl: submission.canonicalUrl,
        domain: submission.domain,
        featured: Boolean(input.featured),
        featuredOrder: data.websites.length,
        sort: data.websites.length,
        status: 'active',
        consecutiveFailures: 0,
        lastCheckedAt: '',
        createdAt: now,
        updatedAt: now,
      }
      data.websites.push(website)
      submission.websiteId = website.id
      return { submission, website }
    })
    sendSuccess(response, result)
    return
  }
  const reportResolveMatch = route.match(/^\/admin\/reports\/([^/]+)\/resolve$/)
  if (request.method === 'POST' && reportResolveMatch) {
    const input = await readJson(request)
    const result = await store.update((data) => {
      const report = data.reports.find((item) => item.id === reportResolveMatch[1])
      if (!report || report.status !== 'open') throw new Error('Open report not found')
      const website = data.websites.find((item) => item.id === report.websiteId)
      const action = input.action === 'delist' ? 'delist' : 'restore'
      for (const item of data.reports) {
        if (item.websiteId === report.websiteId && item.status === 'open') {
          item.status = 'resolved'
          item.resolution = action
          item.resolvedAt = new Date().toISOString()
          item.resolverId = user.id
        }
      }
      if (website) {
        website.status = action === 'restore' ? 'active' : 'archived'
        website.hiddenReason = ''
        website.updatedAt = new Date().toISOString()
      }
      return { action, website }
    })
    sendSuccess(response, result)
    return
  }
  if (request.method === 'POST' && route === '/admin/categories') {
    const input = await readJson(request)
    const category = await store.update((data) => {
      const name = sanitizeSiteInput({ name: input.name }).name
      if (!name) throw new Error('Category name is required')
      const record = { id: createId('category'), name, sort: data.categories.length, active: true }
      data.categories.push(record)
      return record
    })
    sendSuccess(response, category, 201)
    return
  }
  const categoryMatch = route.match(/^\/admin\/categories\/([^/]+)$/)
  if (request.method === 'PATCH' && categoryMatch) {
    const input = await readJson(request)
    const category = await store.update((data) => {
      const current = data.categories.find((item) => item.id === categoryMatch[1])
      if (!current) throw new Error('Category not found')
      if (input.name !== undefined) current.name = sanitizeSiteInput({ name: input.name }).name || current.name
      if (input.active !== undefined) {
        const active = Boolean(input.active)
        if (!active && data.websites.some((website) => website.categoryId === current.id && website.status !== 'archived')) {
          throw new Error('Move or archive websites in this category before disabling it')
        }
        current.active = active
      }
      return current
    })
    sendSuccess(response, category)
    return
  }
  if (request.method === 'POST' && route === '/admin/reorder') {
    const input = await readJson(request)
    await store.update((data) => {
      const order = Array.isArray(input.websiteIds) ? input.websiteIds : []
      order.forEach((id, index) => {
        const website = data.websites.find((item) => item.id === id)
        if (website) website.featuredOrder = index
      })
      return true
    })
    sendSuccess(response, true)
    return
  }
  if (request.method === 'POST' && route === '/admin/link-check') {
    const input = await readJson(request)
    const results = await runLinkChecks(input.websiteId)
    sendSuccess(response, results)
    return
  }
  sendError(response, 404, 'Site Square API route not found', 'NOT_FOUND')
}

async function checkLink(rawUrl) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8_000)
  try {
    const url = await assertPublicUrl(rawUrl)
    const response = await fetch(url, {
      headers: { range: 'bytes=0-0', 'user-agent': 'SiteSquareBot/1.0 (+link check)' },
      redirect: 'manual',
      signal: controller.signal,
    })
    await response.body?.cancel()
    return response.status >= 200 && response.status < 500
  } catch {
    return false
  } finally {
    clearTimeout(timeout)
  }
}

async function runLinkChecks(websiteId = '') {
  const snapshot = await store.load()
  const targets = snapshot.websites.filter(
    (website) => website.status !== 'archived' && (!websiteId || website.id === websiteId)
  )
  const results = []
  for (const website of targets) {
    const healthy = await checkLink(website.url)
    results.push({ websiteId: website.id, healthy })
  }
  await store.update((data) => {
    const now = new Date().toISOString()
    for (const result of results) {
      const website = data.websites.find((item) => item.id === result.websiteId)
      if (!website) continue
      website.lastCheckedAt = now
      website.consecutiveFailures = result.healthy ? 0 : Number(website.consecutiveFailures || 0) + 1
      if (website.consecutiveFailures >= 3) {
        website.status = 'hidden'
        website.hiddenReason = 'link_check'
      }
    }
    return true
  })
  return results
}

async function serveStatic(response, relativePath) {
  const normalized = path.normalize(relativePath).replace(/^(\.\.[/\\])+/, '')
  const filePath = path.join(publicDirectory, normalized)
  if (!filePath.startsWith(publicDirectory)) {
    sendError(response, 403, 'Forbidden')
    return
  }
  try {
    const content = await fs.readFile(filePath)
    response.writeHead(200, {
      'cache-control': 'no-cache',
      'content-type': mimeTypes[path.extname(filePath)] || 'application/octet-stream',
    })
    response.end(content)
  } catch (error) {
    sendError(response, error.code === 'ENOENT' ? 404 : 500, 'Static asset not found')
  }
}

async function serveConsole(response, requestPath) {
  const normalized = path.normalize(requestPath || 'index.html').replace(/^([.][.][/\\])+/, '')
  const requestedFile = path.join(consoleDirectory, normalized)
  const filePath = requestedFile.startsWith(consoleDirectory) ? requestedFile : ''
  try {
    const content = filePath ? await fs.readFile(filePath) : null
    if (content) {
      const isHtml = path.extname(filePath).toLowerCase() === '.html'
      const body = isHtml ? Buffer.from(injectOverlayScript(content.toString('utf8'))) : content
      const contentType = isHtml ? 'text/html; charset=utf-8' : (mimeTypes[path.extname(filePath)] || 'application/octet-stream')
      response.writeHead(200, { 'cache-control': 'no-cache', 'content-type': contentType, 'content-length': body.length })
      response.end(body)
      return
    }
  } catch (error) {
    if (error.code !== 'ENOENT') {
      sendError(response, 500, 'Console asset unavailable', 'CONSOLE_ASSET_ERROR')
      return
    }
  }

  const index = await fs.readFile(path.join(consoleDirectory, 'index.html'))
  const body = Buffer.from(injectOverlayScript(index.toString('utf8')))
  response.writeHead(200, { 'cache-control': 'no-cache', 'content-type': 'text/html; charset=utf-8', 'content-length': body.length })
  response.end(body)
}

function proxyRequest(request, response, explicitTarget) {
  const target = explicitTarget || new URL(request.url, upstream)
  const transport = target.protocol === 'https:' ? https : http
  const headers = { ...request.headers, host: target.host, 'accept-encoding': 'identity' }
  const proxy = transport.request(target, { method: request.method, headers }, (upstreamResponse) => {
    const contentType = String(upstreamResponse.headers['content-type'] || '')
    if (request.method === 'GET' && contentType.includes('text/html')) {
      const chunks = []
      upstreamResponse.on('data', (chunk) => chunks.push(chunk))
      upstreamResponse.on('end', () => {
        const body = Buffer.from(injectOverlayScript(Buffer.concat(chunks).toString('utf8')))
        const responseHeaders = { ...upstreamResponse.headers, 'content-length': body.length }
        delete responseHeaders['content-encoding']
        delete responseHeaders['transfer-encoding']
        response.writeHead(upstreamResponse.statusCode || 502, responseHeaders)
        response.end(body)
      })
      return
    }
    response.writeHead(upstreamResponse.statusCode || 502, upstreamResponse.headers)
    upstreamResponse.pipe(response)
  })
  proxy.on('error', () => sendError(response, 502, 'The main application is unavailable', 'UPSTREAM_UNAVAILABLE'))
  request.pipe(proxy)
}

export function createServer() {
  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://overlay.local')
      if (request.method === 'POST' && url.pathname === '/api/user/auth/site-square-session') {
        await createSession(request, response)
        return
      }
      if (url.pathname === '/site-square' || url.pathname === '/site-square/') {
        await serveStatic(response, 'index.html')
        return
      }
      if (url.pathname.startsWith('/site-square-overlay/api/')) {
        await handleApi(request, response, url.pathname.slice('/site-square-overlay/api'.length))
        return
      }
      if (url.pathname.startsWith('/site-square-overlay/')) {
        await serveStatic(response, url.pathname.slice('/site-square-overlay/'.length))
        return
      }
      // 兜底：iframe 首次加载 /__canvas/canvas?embed=1 时直接送去落地页。
      // 前端 lib.js 里那段脚本会改写 iframe.src，但用户浏览器可能缓存着旧 HTML
      // 导致脚本压根没跑到。这一层不依赖任何客户端状态。
      // 必须排除 RSC 请求（_rsc 参数或 RSC header），否则 iframe 内部切换 tab 会被弹回。
      if (url.pathname === '/__canvas/canvas' &&
          url.searchParams.get('embed') === '1' &&
          !url.searchParams.has('_rsc') &&
          !request.headers['rsc']) {
        response.writeHead(302, { Location: '/__canvas?embed=1' })
        response.end()
        return
      }
      if (url.pathname === '/__canvas' || url.pathname.startsWith('/__canvas/')) {
        proxyRequest(request, response, new URL(request.url, canvasUpstream))
        return
      }
      if (url.pathname === '/__status' || url.pathname.startsWith('/__status/')) {
        const statusPath = url.pathname.slice('/__status'.length) || '/'
        proxyRequest(request, response, new URL(statusPath + url.search, statusUpstream))
        return
      }
      if (statusAssetPattern.test(url.pathname)) {
        proxyRequest(request, response, new URL(request.url, statusUpstream))
        return
      }
      if (url.pathname.startsWith('/api/embed/')) {
        proxyRequest(request, response, new URL(request.url, statusUpstream))
        return
      }
      if (url.pathname.startsWith('/api/') && canvasApiPattern.test(url.pathname)) {
        proxyRequest(request, response, new URL('/__canvas' + request.url, canvasUpstream))
        return
      }
      if (url.pathname === '/' || !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/v1/') && !url.pathname.startsWith('/mj/') && !url.pathname.startsWith('/pg/')) {
        await serveConsole(response, url.pathname.slice(1))
        return
      }
      proxyRequest(request, response)
    } catch (error) {
      const status = error instanceof SyntaxError ? 400 : 422
      sendError(response, status, error.message || 'Unable to process request')
    }
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await store.load()
  const server = createServer()
  server.listen(port, '127.0.0.1', () => {
    console.log(`Site Square overlay: http://127.0.0.1:${port}`)
    console.log(`Proxying main application: ${upstream.origin}`)
  })
  const interval = setInterval(() => runLinkChecks().catch(console.error), linkCheckHours * 60 * 60 * 1000)
  interval.unref()
}
