const API_ROOT = '/site-square-overlay/api'

const messages = {
  zh: {
    back: '返回控制台', square: '站点广场', mySubmissions: '我的投稿', submitSite: '投稿网站', admin: '管理后台',
    headline: '发现值得打开的下一站', intro: '由社区发现、人工审核。每一次点击，都通往真实的网站。',
    allSites: '全部站点', search: '搜索站点', searchPlaceholder: '搜索名称、简介或标签', signals: ' 个有效站点信号',
    loginRequired: '登录后进入站点广场', loginDescription: '这里的站点由社区成员共同发现和维护。', goLogin: '前往登录',
    websiteUrl: '网站地址', autoFetch: '自动获取', metadataHint: '自动读取名称、简介和封面，可继续修改。',
    name: '名称', category: '分类', description: '简介', cover: '封面图地址', coverMode: '封面展示', coverModeImage: '图片地址', coverModeScreenshot: '自动截图', coverModeEmbed: '直接显示网页', coverModeHint: '自动截图会生成网页首页快照；直接显示网页可能受目标网站嵌入策略限制。', coverPreviewEmpty: '填写网站地址后可预览封面', coverPreviewLoading: '正在加载封面预览…', coverPreviewBlocked: '该网站拒绝嵌入，无法直接预览', tags: '标签', tagsPlaceholder: 'AI, 设计, 效率',
    featured: '置顶推荐', cancel: '取消', sendReview: '提交审核', save: '保存', reportSite: '举报站点', reportType: '问题类型',
    broken: '链接失效', prohibited: '违规内容', misinformation: '虚假信息', phishing: '钓鱼风险', other: '其他', details: '补充说明',
    reportNotice: '达到 3 位不同用户举报后，站点将自动隐藏并等待管理员复核。', confirmReport: '确认举报',
    adminConsole: '站点广场管理', reviewQueue: '审核队列', siteManagement: '站点管理', reports: '举报复核', categoryManagement: '分类管理',
    all: '全部', weeklyVisits: '本周访问', hot: '热门', emptyTitle: '等待第一束站点信号', emptyText: '还没有符合条件的网站，换个筛选条件或提交一个新站点。',
    submitFirst: '提交站点', noFeatured: '置顶推荐将在这里自动轮播。管理员可在管理台设置推荐站点。',
    pending: '待审核', approved: '已通过', rejected: '已驳回', active: '展示中', hidden: '已隐藏', archived: '已下架',
    noSubmissions: '你还没有提交过网站。', resubmit: '修改并重新提交', fetching: '正在读取网站信息…', fetched: '已自动填充网站信息',
    submissionSent: '投稿已提交，等待管理员审核', reportSent: '举报已提交', duplicateReport: '你已经举报过这个站点', autoHidden: '该站点已自动隐藏，等待管理员复核',
    activeSites: '展示中站点', pendingReviews: '待审核投稿', hiddenSites: '隐藏站点', openReports: '待处理举报',
    addSite: '添加站点', edit: '编辑', check: '检测', hide: '隐藏', restore: '恢复', delist: '下架', remove: '删除', confirmDelete: '确定永久删除这个站点吗？此操作不可撤销。', deleted: '站点已删除', approve: '通过', reject: '驳回',
    rejectionReason: '驳回理由', submitter: '投稿人', createdAt: '提交时间', status: '状态', actions: '操作', site: '站点', visits: '访问',
    noPending: '目前没有待审核投稿。', noReports: '目前没有待处理举报。', addCategory: '添加分类', disable: '停用', enable: '启用',
    checking: '检测中…', healthy: '链接可访问', unhealthy: '检测失败', saved: '已保存', operationDone: '操作已完成', loading: '正在连接站点广场…',
    reportTarget: '举报', reportDetails: '举报说明', reviewerDecision: '复核操作', dragHint: '拖拽行可调整推荐顺序', unknown: '未命名',
  },
  en: {
    back: 'Back to console', square: 'Site Square', mySubmissions: 'My submissions', submitSite: 'Submit site', admin: 'Manage',
    headline: 'Discover the next place worth opening', intro: 'Found by the community and reviewed by people. Every click leads to a real website.',
    allSites: 'All sites', search: 'Search sites', searchPlaceholder: 'Search names, descriptions or tags', signals: ' active site signals',
    loginRequired: 'Sign in to enter Site Square', loginDescription: 'This directory is discovered and maintained by community members.', goLogin: 'Sign in',
    websiteUrl: 'Website URL', autoFetch: 'Fetch details', metadataHint: 'Name, description and cover are fetched automatically and remain editable.',
    name: 'Name', category: 'Category', description: 'Description', coverMode: 'Cover display', coverModeImage: 'Image URL', coverModeScreenshot: 'Automatic screenshot', coverModeEmbed: 'Show website directly', coverModeHint: 'Automatic screenshots capture the homepage; direct website previews may be limited by the target site’s embedding policy.', coverPreviewEmpty: 'Enter a website URL to preview the cover', coverPreviewLoading: 'Loading cover preview…', coverPreviewBlocked: 'This website refused embedding, so it cannot be previewed directly.', cover: 'Cover image URL', tags: 'Tags', tagsPlaceholder: 'AI, design, productivity',
    featured: 'Featured', cancel: 'Cancel', sendReview: 'Send for review', save: 'Save', reportSite: 'Report site', reportType: 'Issue type',
    broken: 'Broken link', prohibited: 'Prohibited content', misinformation: 'Misinformation', phishing: 'Phishing risk', other: 'Other', details: 'Details',
    reportNotice: 'Reports from 3 distinct users automatically hide a site pending administrator review.', confirmReport: 'Submit report',
    adminConsole: 'Site Square administration', reviewQueue: 'Review queue', siteManagement: 'Site management', reports: 'Reports', categoryManagement: 'Categories',
    all: 'All', weeklyVisits: 'Visits this week', hot: 'Hot', emptyTitle: 'Waiting for the first site signal', emptyText: 'No sites match this view. Try another filter or submit a new site.',
    submitFirst: 'Submit a site', noFeatured: 'Featured sites will rotate here. Administrators can feature sites in the console.',
    pending: 'Pending', approved: 'Approved', rejected: 'Rejected', active: 'Active', hidden: 'Hidden', archived: 'Archived',
    noSubmissions: 'You have not submitted any sites yet.', resubmit: 'Edit and resubmit', fetching: 'Reading website details…', fetched: 'Website details filled automatically',
    submissionSent: 'Submission sent for administrator review', reportSent: 'Report submitted', duplicateReport: 'You already reported this site', autoHidden: 'This site is now hidden pending administrator review',
    activeSites: 'Active sites', pendingReviews: 'Pending reviews', hiddenSites: 'Hidden sites', openReports: 'Open reports',
    addSite: 'Add site', edit: 'Edit', check: 'Check', hide: 'Hide', restore: 'Restore', delist: 'Delist', remove: 'Delete', confirmDelete: 'Permanently delete this site? This action cannot be undone.', deleted: 'Site deleted', approve: 'Approve', reject: 'Reject',
    rejectionReason: 'Rejection reason', submitter: 'Submitter', createdAt: 'Submitted', status: 'Status', actions: 'Actions', site: 'Site', visits: 'Visits',
    noPending: 'There are no submissions waiting for review.', noReports: 'There are no open reports.', addCategory: 'Add category', disable: 'Disable', enable: 'Enable',
    checking: 'Checking…', healthy: 'Link is reachable', unhealthy: 'Link check failed', saved: 'Saved', operationDone: 'Operation completed', loading: 'Connecting to Site Square…',
    reportTarget: 'Report', reportDetails: 'Report details', reviewerDecision: 'Resolution', dragHint: 'Drag rows to change featured order', unknown: 'Untitled',
  },
}

const state = {
  language: 'zh',
  token: '',
  user: null,
  data: { categories: [], websites: [], submissions: [] },
  adminData: null,
  adminTab: 'submissions',
  activeCategory: 'all',
  search: '',
  carouselIndex: 0,
  carouselTimer: null,
  reportWebsiteId: '',
  formMode: 'submission',
  editingWebsiteId: '',
}

const elements = {
  adminBody: document.querySelector('#adminBody'),
  adminButton: document.querySelector('#adminButton'),
  adminDialog: document.querySelector('#adminDialog'),
  adminStats: document.querySelector('#adminStats'),
  adminTabs: document.querySelector('#adminTabs'),
  authGate: document.querySelector('#authGate'),
  categoryStrip: document.querySelector('#categoryStrip'),
  featuredField: document.querySelector('#featuredField'),
  featuredViewport: document.querySelector('#featuredViewport'),
  formTitle: document.querySelector('#formTitle'),
  metadataStatus: document.querySelector('#metadataStatus'),
  reportDialog: document.querySelector('#reportDialog'),
  reportForm: document.querySelector('#reportForm'),
  resultCount: document.querySelector('#resultCount'),
  searchInput: document.querySelector('#searchInput'),
  siteForm: document.querySelector('#siteForm'),
  siteFormDialog: document.querySelector('#siteFormDialog'),
  siteGrid: document.querySelector('#siteGrid'),
  submissionList: document.querySelector('#submissionList'),
  submissionsDialog: document.querySelector('#submissionsDialog'),
}

function t(key) {
  return messages[state.language][key] || messages.zh[key] || key
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function applyLanguage() {
  document.documentElement.lang = state.language === 'zh' ? 'zh-CN' : 'en'
  document.title = t('square')
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(node.dataset.i18n)
  })
  document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    node.placeholder = t(node.dataset.i18nPlaceholder)
  })
}

function toast(message, type = '') {
  const item = document.createElement('div')
  item.className = `toast ${type}`
  item.textContent = message
  document.querySelector('#toastRegion').appendChild(item)
  setTimeout(() => item.remove(), 3600)
}

async function requestApi(route, options = {}) {
  const headers = { ...(options.headers || {}) }
  if (state.token) headers.authorization = `Bearer ${state.token}`
  if (options.body && typeof options.body !== 'string') {
    headers['content-type'] = 'application/json'
    options.body = JSON.stringify(options.body)
  }
  const response = await fetch(`${API_ROOT}${route}`, { ...options, headers, credentials: 'same-origin' })
  const payload = await response.json().catch(() => ({ success: false, message: `HTTP ${response.status}` }))
  if (!response.ok || !payload.success) throw new Error(payload.message || 'Request failed')
  return payload.data
}

async function requestSession() {
  const response = await fetch('/api/user/auth/site-square-session', { method: 'POST', credentials: 'same-origin' })
  const payload = await response.json().catch(() => ({ success: false }))
  if (!response.ok || !payload.success) throw new Error(payload.message || 'Authentication required')
  return payload.data
}

function categoryName(categoryId) {
  return state.data.categories.find((category) => category.id === categoryId)?.name || categoryId
}

function statusLabel(status) {
  return t(status) || status
}

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(state.language === 'zh' ? 'zh-CN' : 'en', { dateStyle: 'medium' }).format(new Date(value))
}

function imageMarkup(site, className = '') {
  const fallback = escapeHtml((site.name || site.domain || '?').slice(0, 1))
  if (site.coverMode === 'embed') {
    return `<iframe class="cover-embed" src="${escapeHtml(site.url)}" title="${escapeHtml(site.name || site.domain || 'Website')}" loading="lazy" scrolling="no" sandbox="allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts" referrerpolicy="no-referrer"></iframe><div class="cover-fallback ${className}" hidden>${fallback}</div>`
  }
  if (!site.cover) return `<div class="cover-fallback ${className}">${fallback}</div>`
  return `<img src="${escapeHtml(site.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer" /><div class="cover-fallback ${className}" hidden>${fallback}</div>`
}

function bindImageFallbacks(container = document) {
  container.querySelectorAll('img').forEach((image) => {
    image.addEventListener('error', () => {
      image.hidden = true
      const fallback = image.nextElementSibling
      if (fallback) fallback.hidden = false
    }, { once: true })
  })
}

function renderCategories() {
  const categories = [{ id: 'all', name: t('all') }, ...state.data.categories]
  elements.categoryStrip.innerHTML = categories.map((category) => `
    <button class="category-chip ${state.activeCategory === category.id ? 'active' : ''}" type="button" data-category="${escapeHtml(category.id)}" aria-pressed="${state.activeCategory === category.id}">${escapeHtml(category.name)}</button>
  `).join('')
}

function filteredWebsites() {
  const needle = state.search.trim().toLocaleLowerCase()
  return state.data.websites.filter((site) => {
    if (state.activeCategory !== 'all' && site.categoryId !== state.activeCategory) return false
    if (!needle) return true
    return [site.name, site.description, site.domain, ...(site.tags || [])].join(' ').toLocaleLowerCase().includes(needle)
  })
}

function renderGallery() {
  const websites = filteredWebsites()
  elements.resultCount.textContent = websites.length
  if (!websites.length) {
    elements.siteGrid.innerHTML = `<div class="empty-state"><div><h3>${escapeHtml(t('emptyTitle'))}</h3><p>${escapeHtml(t('emptyText'))}</p><button class="button primary" type="button" data-open-submit>${escapeHtml(t('submitFirst'))}</button></div></div>`
    return
  }
  elements.siteGrid.innerHTML = websites.map((site) => `
    <article class="site-card">
      <div class="site-cover">${imageMarkup(site)}</div>
      <div class="site-body">
        <div class="site-meta"><span>${escapeHtml(categoryName(site.categoryId))}</span><span class="${site.hot ? 'hot-label' : ''}">${site.hot ? `${escapeHtml(t('hot'))} · ` : ''}${escapeHtml(t('weeklyVisits'))} ${Number(site.weeklyVisits || 0)}</span></div>
        <h3>${escapeHtml(site.name)}</h3>
        <p>${escapeHtml(site.description || site.domain)}</p>
        <div class="tag-row">${(site.tags || []).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div>
      </div>
      <a class="card-link" href="${escapeHtml(site.url)}" target="_blank" rel="noopener noreferrer" data-site-id="${escapeHtml(site.id)}" aria-label="${escapeHtml(site.name)}"></a>
      <button class="report-button" type="button" data-report-id="${escapeHtml(site.id)}" title="${escapeHtml(t('reportTarget'))}" aria-label="${escapeHtml(t('reportTarget'))}">!</button>
    </article>
  `).join('')
  bindImageFallbacks(elements.siteGrid)
}

function featuredWebsites() {
  return state.data.websites.filter((site) => site.featured).sort((a, b) => (a.featuredOrder || 0) - (b.featuredOrder || 0))
}

function renderFeatured() {
  const featured = featuredWebsites()
  clearInterval(state.carouselTimer)
  state.carouselIndex = featured.length ? state.carouselIndex % featured.length : 0
  if (!featured.length) {
    elements.featuredViewport.innerHTML = `<div class="featured-empty"><p>${escapeHtml(t('noFeatured'))}</p></div>`
    document.querySelector('#carouselControls').innerHTML = ''
    return
  }
  elements.featuredViewport.innerHTML = featured.map((site, index) => `
    <article class="featured-slide ${index === state.carouselIndex ? 'active' : ''}" aria-hidden="${index !== state.carouselIndex}">
      ${imageMarkup(site)}
      <div class="featured-content"><span class="featured-domain">${escapeHtml(site.domain)}</span><h2>${escapeHtml(site.name)}</h2><p>${escapeHtml(site.description || site.domain)}</p></div>
      <a class="featured-link" href="${escapeHtml(site.url)}" target="_blank" rel="noopener noreferrer" data-site-id="${escapeHtml(site.id)}" aria-label="${escapeHtml(site.name)}"></a>
    </article>
  `).join('')
  const controls = document.querySelector('#carouselControls')
  controls.innerHTML = featured.map((site, index) => `<button class="carousel-dot ${index === state.carouselIndex ? 'active' : ''}" type="button" data-slide="${index}" aria-label="${escapeHtml(site.name)}"></button>`).join('')
  bindImageFallbacks(elements.featuredViewport)
  if (featured.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    state.carouselTimer = setInterval(() => showSlide((state.carouselIndex + 1) % featured.length), 6500)
  }
}

function showSlide(index) {
  const slides = [...elements.featuredViewport.querySelectorAll('.featured-slide')]
  if (!slides.length) return
  state.carouselIndex = index
  slides.forEach((slide, slideIndex) => {
    slide.classList.toggle('active', slideIndex === index)
    slide.setAttribute('aria-hidden', String(slideIndex !== index))
  })
  document.querySelectorAll('.carousel-dot').forEach((dot, dotIndex) => dot.classList.toggle('active', dotIndex === index))
}

function renderPage() {
  renderCategories()
  renderFeatured()
  renderGallery()
  renderSubmissionList()
  fillCategorySelect()
}

function fillCategorySelect() {
  const select = elements.siteForm.elements.categoryId
  const selected = select.value
  select.innerHTML = state.data.categories.map((category) => `<option value="${escapeHtml(category.id)}">${escapeHtml(category.name)}</option>`).join('')
  if (state.data.categories.some((category) => category.id === selected)) select.value = selected
}

function renderSubmissionList() {
  if (!state.data.submissions.length) {
    elements.submissionList.innerHTML = `<div class="empty-state"><div><p>${escapeHtml(t('noSubmissions'))}</p></div></div>`
    return
  }
  elements.submissionList.innerHTML = state.data.submissions.map((submission) => `
    <div class="list-item"><div><h3>${escapeHtml(submission.name)}</h3><p>${escapeHtml(submission.domain)} · ${escapeHtml(formatDate(submission.updatedAt))}</p>${submission.rejectionReason ? `<p class="hot-label">${escapeHtml(t('rejectionReason'))}: ${escapeHtml(submission.rejectionReason)}</p>` : ''}${submission.status === 'rejected' ? `<button class="button small secondary" type="button" data-resubmit-id="${escapeHtml(submission.id)}">${escapeHtml(t('resubmit'))}</button>` : ''}</div><span class="status ${escapeHtml(submission.status)}">${escapeHtml(statusLabel(submission.status))}</span></div>
  `).join('')
}

function resetSiteForm() {
  state.formMode = 'submission'
  state.editingWebsiteId = ''
  elements.siteForm.reset()
  elements.siteForm.elements.coverMode.value = 'image'
  elements.featuredField.classList.add('hidden')
  elements.formTitle.textContent = t('submitSite')
  elements.siteForm.querySelector('[type="submit"]').textContent = t('sendReview')
  elements.metadataStatus.textContent = t('metadataHint')
  fillCategorySelect()
}

function syncCoverModeField() {
  const mode = elements.siteForm.elements.coverMode.value
  const isImage = mode === 'image'
  document.querySelector('#coverUrlField').classList.toggle('hidden', !isImage)
  document.querySelector('#coverModeHint').textContent = t('coverModeHint')
  renderCoverPreview()
}

function renderCoverPreview() {
  const preview = document.querySelector('#coverPreview')
  const mode = elements.siteForm.elements.coverMode.value
  const url = elements.siteForm.elements.url.value.trim()
  const cover = elements.siteForm.elements.cover.value.trim()
  if (!url && (mode !== 'image' || !cover)) {
    preview.innerHTML = `<span>${escapeHtml(t('coverPreviewEmpty'))}</span>`
    return
  }
  if (mode === 'embed') {
    preview.innerHTML = `<iframe src="${escapeHtml(url)}" title="${escapeHtml(t('coverModeEmbed'))}" loading="lazy" sandbox="allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts" referrerpolicy="no-referrer"></iframe><span class="cover-preview-error hidden">${escapeHtml(t('coverPreviewBlocked'))}</span>`
    preview.querySelector('iframe').addEventListener('load', () => { preview.classList.add('is-loaded') }, { once: true })
    return
  }
  const source = mode === 'screenshot' ? `https://s.wordpress.com/mshots/v1/${encodeURIComponent(url)}?w=1200&h=675` : cover
  preview.innerHTML = `<img src="${escapeHtml(source)}" alt="" loading="lazy"><span class="cover-preview-error hidden">${escapeHtml(t('coverPreviewBlocked'))}</span>`
  preview.querySelector('img').addEventListener('error', () => {
    preview.querySelector('.cover-preview-error').classList.remove('hidden')
  }, { once: true })
}

function openSiteForm(mode = 'submission', record = null) {
  resetSiteForm()
  state.formMode = mode
  if (mode === 'admin-add' || mode === 'admin-edit') {
    elements.featuredField.classList.remove('hidden')
    elements.formTitle.textContent = mode === 'admin-edit' ? t('edit') : t('addSite')
    elements.siteForm.querySelector('[type="submit"]').textContent = t('save')
  }
  if (record) {
    state.editingWebsiteId = record.id
    for (const key of ['url', 'name', 'description', 'cover', 'categoryId', 'coverMode']) {
      if (elements.siteForm.elements[key]) {
        elements.siteForm.elements[key].value = key === 'coverMode' ? (record[key] || 'image') : (record[key] || '')
      }
    }
    elements.siteForm.elements.tags.value = (record.tags || []).join(', ')
    elements.siteForm.elements.featured.checked = Boolean(record.featured)
  }
  elements.siteFormDialog.showModal()
  syncCoverModeField()
}

async function inspectFormUrl() {
  const url = elements.siteForm.elements.url.value.trim()
  if (!url) return
  elements.metadataStatus.textContent = t('fetching')
  document.querySelector('#inspectButton').disabled = true
  try {
    const metadata = await requestApi('/metadata', { method: 'POST', body: { url, ignoredId: state.editingWebsiteId } })
    for (const key of ['url', 'name', 'description', 'cover']) {
      if (metadata[key]) elements.siteForm.elements[key].value = metadata[key]
    }
    renderCoverPreview()
    elements.metadataStatus.textContent = t('fetched')
  } catch (error) {
    elements.metadataStatus.textContent = error.message
    toast(error.message, 'error')
  } finally {
    document.querySelector('#inspectButton').disabled = false
  }
}

async function submitSiteForm(event) {
  event.preventDefault()
  const formData = new FormData(elements.siteForm)
  const body = Object.fromEntries(formData)
  body.tags = String(body.tags || '').split(/[,，]/).map((tag) => tag.trim()).filter(Boolean)
  body.featured = elements.siteForm.elements.featured.checked
  body.coverMode = elements.siteForm.elements.coverMode.value
  let route = '/submissions'
  let method = 'POST'
  if (state.formMode === 'admin-add') route = '/admin/websites'
  if (state.formMode === 'admin-edit') {
    route = `/admin/websites/${encodeURIComponent(state.editingWebsiteId)}`
    method = 'PATCH'
  }
  if (state.formMode === 'resubmit') {
    route = `/submissions/${encodeURIComponent(state.editingWebsiteId)}`
    method = 'PUT'
  }
  const submit = elements.siteForm.querySelector('[type="submit"]')
  submit.disabled = true
  try {
    await requestApi(route, { method, body })
    elements.siteFormDialog.close()
    toast(state.formMode === 'submission' || state.formMode === 'resubmit' ? t('submissionSent') : t('saved'))
    await loadBootstrap()
    if (state.adminData) await loadAdmin()
  } catch (error) {
    toast(error.message, 'error')
  } finally {
    submit.disabled = false
  }
}

async function loadBootstrap() {
  state.data = await requestApi('/bootstrap')
  state.user = state.data.user
  elements.adminButton.classList.toggle('hidden', Number(state.user.role || 0) < 10)
  renderPage()
}

async function submitReport(event) {
  event.preventDefault()
  const body = Object.fromEntries(new FormData(elements.reportForm))
  try {
    const result = await requestApi(`/websites/${encodeURIComponent(state.reportWebsiteId)}/report`, { method: 'POST', body })
    elements.reportDialog.close()
    elements.reportForm.reset()
    if (result.duplicate) toast(t('duplicateReport'))
    else if (result.hidden) toast(t('autoHidden'))
    else toast(t('reportSent'))
    await loadBootstrap()
  } catch (error) {
    toast(error.message, 'error')
  }
}

async function loadAdmin() {
  state.adminData = await requestApi('/admin/bootstrap')
  renderAdmin()
}

function renderAdmin() {
  const stats = state.adminData.stats
  elements.adminStats.innerHTML = [
    [stats.active, t('activeSites')], [stats.pending, t('pendingReviews')], [stats.hidden, t('hiddenSites')], [stats.openReports, t('openReports')],
  ].map(([value, label]) => `<div class="stat-cell"><strong>${Number(value)}</strong><span>${escapeHtml(label)}</span></div>`).join('')
  elements.adminTabs.querySelectorAll('button').forEach((button) => button.classList.toggle('active', button.dataset.tab === state.adminTab))
  if (state.adminTab === 'submissions') renderAdminSubmissions()
  if (state.adminTab === 'websites') renderAdminWebsites()
  if (state.adminTab === 'reports') renderAdminReports()
  if (state.adminTab === 'categories') renderAdminCategories()
}

function renderAdminSubmissions() {
  const pending = state.adminData.submissions.filter((submission) => submission.status === 'pending')
  if (!pending.length) {
    elements.adminBody.innerHTML = `<div class="empty-state"><p>${escapeHtml(t('noPending'))}</p></div>`
    return
  }
  elements.adminBody.innerHTML = `<table class="admin-table"><thead><tr><th>${escapeHtml(t('site'))}</th><th>${escapeHtml(t('submitter'))}</th><th>${escapeHtml(t('createdAt'))}</th><th>${escapeHtml(t('actions'))}</th></tr></thead><tbody>${pending.map((item) => `
    <tr><td><strong>${escapeHtml(item.name)}</strong><br><small>${escapeHtml(item.domain)} · ${escapeHtml(categoryName(item.categoryId))}</small></td><td>${escapeHtml(item.submitterName)}</td><td>${escapeHtml(formatDate(item.createdAt))}</td><td><div class="row-actions"><input class="inline-field reason-field" data-reason-for="${escapeHtml(item.id)}" placeholder="${escapeHtml(t('rejectionReason'))}"><button class="button small primary" data-review-id="${escapeHtml(item.id)}" data-decision="approved">${escapeHtml(t('approve'))}</button><button class="button small danger" data-review-id="${escapeHtml(item.id)}" data-decision="rejected">${escapeHtml(t('reject'))}</button></div></td></tr>
  `).join('')}</tbody></table>`
}

function renderAdminWebsites() {
  elements.adminBody.innerHTML = `<div class="admin-toolbar"><span class="notice">${escapeHtml(t('dragHint'))}</span><button class="button primary" type="button" data-admin-add>＋ ${escapeHtml(t('addSite'))}</button></div><table class="admin-table"><thead><tr><th></th><th>${escapeHtml(t('site'))}</th><th>${escapeHtml(t('category'))}</th><th>${escapeHtml(t('status'))}</th><th>${escapeHtml(t('weeklyVisits'))}</th><th>${escapeHtml(t('actions'))}</th></tr></thead><tbody>${state.adminData.websites.map((site) => `
    <tr draggable="true" data-drag-id="${escapeHtml(site.id)}"><td class="drag-handle">⋮⋮</td><td><strong>${escapeHtml(site.name)}</strong><br><small>${escapeHtml(site.domain)} ${site.featured ? `· ${escapeHtml(t('featured'))}` : ''}</small></td><td>${escapeHtml(categoryName(site.categoryId))}</td><td><span class="status ${escapeHtml(site.status)}">${escapeHtml(statusLabel(site.status))}</span></td><td>${Number(site.weeklyVisits || 0)}</td><td><div class="row-actions"><button class="button small secondary" data-edit-site="${escapeHtml(site.id)}">${escapeHtml(t('edit'))}</button><button class="button small secondary" data-check-site="${escapeHtml(site.id)}">${escapeHtml(t('check'))}</button><button class="button small secondary" data-toggle-site="${escapeHtml(site.id)}" data-next-status="${site.status === 'active' ? 'hidden' : 'active'}">${escapeHtml(site.status === 'active' ? t('hide') : t('restore'))}</button><button class="button small danger" data-toggle-site="${escapeHtml(site.id)}" data-next-status="archived">${escapeHtml(t('delist'))}</button><button class="button small danger" data-delete-site="${escapeHtml(site.id)}">${escapeHtml(t('remove'))}</button></div></td></tr>
  `).join('')}</tbody></table>`
  bindDragSorting()
}

function renderAdminReports() {
  const reports = state.adminData.reports.filter((report) => report.status === 'open')
  if (!reports.length) {
    elements.adminBody.innerHTML = `<div class="empty-state"><p>${escapeHtml(t('noReports'))}</p></div>`
    return
  }
  elements.adminBody.innerHTML = `<table class="admin-table"><thead><tr><th>${escapeHtml(t('site'))}</th><th>${escapeHtml(t('reportType'))}</th><th>${escapeHtml(t('reportDetails'))}</th><th>${escapeHtml(t('reviewerDecision'))}</th></tr></thead><tbody>${reports.map((report) => {
    const site = state.adminData.websites.find((item) => item.id === report.websiteId)
    return `<tr><td><strong>${escapeHtml(site?.name || report.websiteId)}</strong><br><small>${escapeHtml(report.reporterName)} · ${escapeHtml(formatDate(report.createdAt))}</small></td><td>${escapeHtml(t(report.type))}</td><td>${escapeHtml(report.details || '—')}</td><td><div class="row-actions"><button class="button small secondary" data-resolve-report="${escapeHtml(report.id)}" data-action="restore">${escapeHtml(t('restore'))}</button><button class="button small danger" data-resolve-report="${escapeHtml(report.id)}" data-action="delist">${escapeHtml(t('delist'))}</button></div></td></tr>`
  }).join('')}</tbody></table>`
}

function renderAdminCategories() {
  elements.adminBody.innerHTML = `<div class="category-manager"><div class="category-add"><input class="inline-field" id="newCategoryName" placeholder="${escapeHtml(t('name'))}"><button class="button primary" data-add-category>${escapeHtml(t('addCategory'))}</button></div>${state.adminData.categories.map((category) => `<div class="list-item"><div><input class="inline-field" data-category-name="${escapeHtml(category.id)}" value="${escapeHtml(category.name)}"><p>${escapeHtml(category.id)}</p></div><div class="row-actions"><button class="button small secondary" data-save-category="${escapeHtml(category.id)}">${escapeHtml(t('save'))}</button><button class="button small secondary" data-toggle-category="${escapeHtml(category.id)}" data-active="${category.active === false}">${escapeHtml(category.active === false ? t('enable') : t('disable'))}</button></div></div>`).join('')}</div>`
}

function bindDragSorting() {
  let dragging = null
  elements.adminBody.querySelectorAll('[data-drag-id]').forEach((row) => {
    row.addEventListener('dragstart', () => { dragging = row; row.classList.add('dragging') })
    row.addEventListener('dragend', async () => {
      row.classList.remove('dragging')
      dragging = null
      const websiteIds = [...elements.adminBody.querySelectorAll('[data-drag-id]')].map((item) => item.dataset.dragId)
      try { await requestApi('/admin/reorder', { method: 'POST', body: { websiteIds } }); toast(t('saved')); await loadAdmin(); await loadBootstrap() } catch (error) { toast(error.message, 'error') }
    })
    row.addEventListener('dragover', (event) => {
      event.preventDefault()
      if (!dragging || dragging === row) return
      const box = row.getBoundingClientRect()
      row.parentNode.insertBefore(dragging, event.clientY < box.top + box.height / 2 ? row : row.nextSibling)
    })
  })
}

async function handleAdminAction(event) {
  const button = event.target.closest('button')
  if (!button) return
  let completionMessage = t('operationDone')
  try {
    if (button.dataset.adminAdd !== undefined) { openSiteForm('admin-add'); return }
    if (button.dataset.editSite) {
      const website = state.adminData.websites.find((item) => item.id === button.dataset.editSite)
      if (website) openSiteForm('admin-edit', website)
      return
    }
    if (button.dataset.reviewId) {
      const reason = elements.adminBody.querySelector(`[data-reason-for="${CSS.escape(button.dataset.reviewId)}"]`)?.value || ''
      await requestApi(`/admin/submissions/${encodeURIComponent(button.dataset.reviewId)}/review`, { method: 'POST', body: { decision: button.dataset.decision, reason } })
    } else if (button.dataset.toggleSite) {
      await requestApi(`/admin/websites/${encodeURIComponent(button.dataset.toggleSite)}`, { method: 'PATCH', body: { status: button.dataset.nextStatus } })
    } else if (button.dataset.deleteSite) {
      if (!window.confirm(t('confirmDelete'))) return
      await requestApi(`/admin/websites/${encodeURIComponent(button.dataset.deleteSite)}`, { method: 'DELETE' })
      completionMessage = t('deleted')
    } else if (button.dataset.checkSite) {
      button.textContent = t('checking')
      const results = await requestApi('/admin/link-check', { method: 'POST', body: { websiteId: button.dataset.checkSite } })
      toast(results[0]?.healthy ? t('healthy') : t('unhealthy'), results[0]?.healthy ? '' : 'error')
    } else if (button.dataset.resolveReport) {
      await requestApi(`/admin/reports/${encodeURIComponent(button.dataset.resolveReport)}/resolve`, { method: 'POST', body: { action: button.dataset.action } })
    } else if (button.dataset.addCategory !== undefined) {
      const name = document.querySelector('#newCategoryName').value.trim()
      if (!name) return
      await requestApi('/admin/categories', { method: 'POST', body: { name } })
    } else if (button.dataset.saveCategory) {
      const name = elements.adminBody.querySelector(`[data-category-name="${CSS.escape(button.dataset.saveCategory)}"]`)?.value.trim()
      if (!name) return
      await requestApi(`/admin/categories/${encodeURIComponent(button.dataset.saveCategory)}`, { method: 'PATCH', body: { name } })
    } else if (button.dataset.toggleCategory) {
      await requestApi(`/admin/categories/${encodeURIComponent(button.dataset.toggleCategory)}`, { method: 'PATCH', body: { active: button.dataset.active === 'true' } })
    } else {
      return
    }
    toast(completionMessage)
    await loadAdmin()
    await loadBootstrap()
  } catch (error) {
    toast(error.message, 'error')
  }
}

document.querySelector('#submitButton').addEventListener('click', () => openSiteForm())
document.querySelector('#mySubmissionsButton').addEventListener('click', () => elements.submissionsDialog.showModal())
elements.adminButton.addEventListener('click', async () => {
  try { await loadAdmin(); elements.adminDialog.showModal() } catch (error) { toast(error.message, 'error') }
})
document.querySelectorAll('.close-dialog').forEach((button) => button.addEventListener('click', () => button.closest('dialog').close()))
document.querySelector('#inspectButton').addEventListener('click', inspectFormUrl)
elements.siteForm.elements.coverMode.addEventListener('change', syncCoverModeField)
elements.siteForm.elements.url.addEventListener('input', renderCoverPreview)
elements.siteForm.elements.cover.addEventListener('input', renderCoverPreview)
elements.siteForm.addEventListener('submit', submitSiteForm)
elements.reportForm.addEventListener('submit', submitReport)
elements.searchInput.addEventListener('input', (event) => { state.search = event.target.value; renderGallery() })
elements.categoryStrip.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]')
  if (!button) return
  state.activeCategory = button.dataset.category
  renderCategories()
  renderGallery()
})
document.querySelector('#carouselControls').addEventListener('click', (event) => {
  const button = event.target.closest('[data-slide]')
  if (button) showSlide(Number(button.dataset.slide))
})
document.addEventListener('click', (event) => {
  const submitTrigger = event.target.closest('[data-open-submit]')
  if (submitTrigger) openSiteForm()
  const reportTrigger = event.target.closest('[data-report-id]')
  if (reportTrigger) {
    state.reportWebsiteId = reportTrigger.dataset.reportId
    elements.reportDialog.showModal()
  }
  const link = event.target.closest('[data-site-id]')
  if (link) requestApi(`/websites/${encodeURIComponent(link.dataset.siteId)}/visit`, { method: 'POST', body: {} }).catch(() => undefined)
  const resubmit = event.target.closest('[data-resubmit-id]')
  if (resubmit) {
    const submission = state.data.submissions.find((item) => item.id === resubmit.dataset.resubmitId)
    if (submission) {
      elements.submissionsDialog.close()
      openSiteForm('resubmit', submission)
    }
  }
})
elements.adminTabs.addEventListener('click', (event) => {
  const button = event.target.closest('[data-tab]')
  if (!button) return
  state.adminTab = button.dataset.tab
  renderAdmin()
})
elements.adminBody.addEventListener('click', handleAdminAction)

async function initialize() {
  if (new URLSearchParams(location.search).get('embed') === '1') {
    document.documentElement.classList.add('embedded')
  }
  applyLanguage()
  elements.siteGrid.innerHTML = `<div class="empty-state"><p>${escapeHtml(t('loading'))}</p></div>`
  try {
    const session = await requestSession()
    state.token = session.access_token
    state.user = session.user
    await loadBootstrap()
  } catch {
    document.querySelector('.shell').classList.add('hidden')
    elements.authGate.classList.remove('hidden')
  }
}

initialize()
