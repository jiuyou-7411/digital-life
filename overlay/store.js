import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

const initialData = () => ({
  version: 1,
  categories: [
    { id: 'discover', name: '发现', sort: 0, active: true },
    { id: 'ai-tools', name: 'AI 工具', sort: 1, active: true },
    { id: 'design', name: '设计灵感', sort: 2, active: true },
    { id: 'developer', name: '开发工具', sort: 3, active: true },
  ],
  websites: [],
  submissions: [],
  visits: [],
  reports: [],
})

function normalizeData(value) {
  const fallback = initialData()
  if (!value || typeof value !== 'object') return fallback
  return {
    version: 1,
    categories: Array.isArray(value.categories) ? value.categories : fallback.categories,
    websites: Array.isArray(value.websites) ? value.websites : [],
    submissions: Array.isArray(value.submissions) ? value.submissions : [],
    visits: Array.isArray(value.visits) ? value.visits : [],
    reports: Array.isArray(value.reports) ? value.reports : [],
  }
}

export class SiteSquareStore {
  constructor(filePath) {
    this.filePath = path.resolve(filePath)
    this.data = initialData()
    this.ready = false
    this.queue = Promise.resolve()
  }

  async load() {
    if (this.ready) return this.snapshot()
    await fs.mkdir(path.dirname(this.filePath), { recursive: true })
    try {
      this.data = normalizeData(JSON.parse(await fs.readFile(this.filePath, 'utf8')))
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      await this.persist()
    }
    this.ready = true
    return this.snapshot()
  }

  snapshot() {
    return structuredClone(this.data)
  }

  async update(mutator) {
    const operation = this.queue.then(async () => {
      await this.load()
      const draft = this.snapshot()
      const result = await mutator(draft)
      this.data = normalizeData(draft)
      await this.persist()
      return structuredClone(result)
    })
    this.queue = operation.catch(() => undefined)
    return operation
  }

  async persist() {
    const temporaryPath = `${this.filePath}.tmp`
    await fs.writeFile(temporaryPath, `${JSON.stringify(this.data, null, 2)}\n`, 'utf8')
    await fs.rename(temporaryPath, this.filePath)
  }
}

export function createId(prefix) {
  return `${prefix}_${randomUUID()}`
}

export function recordVisit(data, websiteId, userId, now = new Date()) {
  const date = now.toISOString().slice(0, 10)
  const key = `${websiteId}:${userId}:${date}`
  if (data.visits.some((visit) => visit.key === key)) return false
  data.visits.push({ key, websiteId, userId, date, createdAt: now.toISOString() })
  const cutoff = new Date(now)
  cutoff.setUTCDate(cutoff.getUTCDate() - 90)
  data.visits = data.visits.filter((visit) => new Date(visit.createdAt) >= cutoff)
  return true
}

export function addReport(data, input, threshold, now = new Date()) {
  const openDuplicate = data.reports.find(
    (report) =>
      report.websiteId === input.websiteId &&
      report.reporterId === input.reporterId &&
      report.status === 'open'
  )
  if (openDuplicate) return { report: openDuplicate, hidden: false, duplicate: true }

  const report = {
    id: createId('report'),
    websiteId: input.websiteId,
    reporterId: input.reporterId,
    reporterName: input.reporterName,
    type: input.type,
    details: input.details,
    status: 'open',
    createdAt: now.toISOString(),
  }
  data.reports.push(report)
  const reporters = new Set(
    data.reports
      .filter((item) => item.websiteId === input.websiteId && item.status === 'open')
      .map((item) => item.reporterId)
  )
  const website = data.websites.find((item) => item.id === input.websiteId)
  const hidden = Boolean(website && reporters.size >= threshold)
  if (hidden) {
    website.status = 'hidden'
    website.hiddenReason = 'report_threshold'
    website.updatedAt = now.toISOString()
  }
  return { report, hidden, duplicate: false }
}

export function summarizeWebsites(data, now = new Date()) {
  const cutoff = new Date(now)
  cutoff.setUTCDate(cutoff.getUTCDate() - 6)
  const counts = new Map()
  for (const visit of data.visits) {
    if (new Date(`${visit.date}T00:00:00.000Z`) < cutoff) continue
    counts.set(visit.websiteId, (counts.get(visit.websiteId) || 0) + 1)
  }
  const topCount = Math.max(0, ...counts.values())
  return data.websites.map((website) => {
    const weeklyVisits = counts.get(website.id) || 0
    return {
      ...website,
      weeklyVisits,
      hot: weeklyVisits > 0 && weeklyVisits === topCount,
    }
  })
}

export function deleteWebsite(data, websiteId) {
  const index = data.websites.findIndex((website) => website.id === websiteId)
  if (index < 0) return null
  const [deleted] = data.websites.splice(index, 1)
  data.visits = data.visits.filter((visit) => visit.websiteId !== websiteId)
  data.reports = data.reports.filter((report) => report.websiteId !== websiteId)
  data.submissions = data.submissions.filter((submission) => submission.websiteId !== websiteId)
  return deleted
}
