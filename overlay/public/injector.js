;(() => {
  const itemId = 'site-square-overlay-nav-item'
  const viewId = 'site-square-overlay-view'
  const styleId = 'site-square-overlay-host-style'
  const themeVariables = [
    'background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground',
    'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted',
    'muted-foreground', 'accent', 'accent-foreground', 'border', 'input', 'ring', 'radius',
  ]
  let previousActiveItems = []

  function installStyle() {
    if (document.getElementById(styleId)) return
    const style = document.createElement('style')
    style.id = styleId
    style.textContent = `
      #${itemId} a{display:flex;width:100%;align-items:center;gap:.5rem;overflow:hidden;border-radius:.375rem;padding:.5rem;font-size:.875rem;line-height:1.25rem;color:inherit;text-decoration:none;outline:none;transition:background-color .15s,color .15s}
      #${itemId} a:hover,#${itemId} a:focus-visible{background:var(--muted,rgba(127,127,127,.12))}
      #${itemId} a[data-active="true"]{background:var(--sidebar-accent,var(--muted,rgba(127,127,127,.12)));color:var(--sidebar-accent-foreground,var(--foreground,inherit));font-weight:500}
      body[data-site-square-active="true"] [data-sidebar="menu-button"][data-active="true"]:not(#${itemId} a),body[data-site-square-active="true"] [data-slot="sidebar-menu-button"][data-active="true"]:not(#${itemId} a){background:transparent!important;color:inherit!important;font-weight:400!important}
      #${itemId} .ss-icon{position:relative;width:1rem;height:1rem;flex:none;display:grid;grid-template-columns:repeat(2,1fr);gap:2px;padding:1px}
      #${itemId} .ss-icon i{display:block;border:1.4px solid currentColor;border-radius:1px}
      #${itemId} .ss-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      [data-collapsible="icon"] #${itemId} a{width:2rem;height:2rem;padding:.5rem}
      [data-collapsible="icon"] #${itemId} .ss-label{display:none}
      #${viewId}{position:fixed;inset:0;z-index:40;display:none;overflow:hidden;background:var(--background,#fff);pointer-events:none}
      #${viewId}[data-open="true"]{display:block}
      #${viewId}[data-open="true"] iframe{pointer-events:auto}
      #${viewId} iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:var(--background,#fff)}
      @media(max-width:767px){#${viewId}{left:0!important}}
    `
    document.head.appendChild(style)
  }

  function sidebarRight() {
    const sidebar = document.querySelector('[data-slot="sidebar"], [data-sidebar="sidebar"]')
    if (!sidebar) return 216
    const rect = sidebar.getBoundingClientRect()
    return Math.max(0, Math.round(rect.right))
  }

  function hostHeaderHeight() {
    const candidates = [...document.querySelectorAll('header')]
      .map((header) => ({ header, rect: header.getBoundingClientRect() }))
      .filter(({ rect }) => rect.top <= 1 && rect.height > 0 && rect.width > window.innerWidth * 0.6)
      .sort((left, right) => right.rect.width - left.rect.width)
    return Math.max(0, Math.round(candidates[0]?.rect.height || 48))
  }

  function positionView(view) {
    view.style.left = `${sidebarRight()}px`
    view.style.top = `${hostHeaderHeight()}px`
  }

  function syncTheme() {
    const frame = document.getElementById(viewId)?.querySelector('iframe')
    const frameRoot = frame?.contentDocument?.documentElement
    if (!frameRoot) return
    const hostRoot = document.documentElement
    const hostBody = document.body
    const styles = getComputedStyle(hostBody)
    frameRoot.dataset.hostTheme = hostRoot.classList.contains('dark') ? 'dark' : 'light'
    for (const name of themeVariables) {
      const value = styles.getPropertyValue(`--${name}`).trim()
      if (value) frameRoot.style.setProperty(`--host-${name}`, value)
    }
    frameRoot.style.setProperty('--host-font', styles.fontFamily)
    for (const attribute of ['data-theme-preset', 'data-theme-font', 'data-theme-radius', 'data-theme-scale']) {
      const value = hostBody.getAttribute(attribute)
      if (value) frameRoot.setAttribute(attribute, value)
      else frameRoot.removeAttribute(attribute)
    }
  }

  function ensureView() {
    let view = document.getElementById(viewId)
    if (view) return view
    view = document.createElement('section')
    view.id = viewId
    view.setAttribute('data-open', 'false')
    view.setAttribute('aria-label', '站点广场')
    view.innerHTML = '<iframe title="站点广场" src="/site-square?embed=1"></iframe>'
    document.body.appendChild(view)
    view.querySelector('iframe').addEventListener('load', syncTheme)
    return view
  }

  function openView() {
    const view = ensureView()
    setNavigationActive()
    positionView(view)
    view.dataset.open = 'true'
    syncTheme()
  }

  function closeView() {
    const view = document.getElementById(viewId)
    if (view) view.dataset.open = 'false'
    restoreNavigationActive()
  }

  function setNavigationActive() {
    const item = document.getElementById(itemId)
    if (!item || item.dataset.active === 'true') return
    const buttons = [...document.querySelectorAll('[data-sidebar="menu-button"], [data-slot="sidebar-menu-button"]')]
    previousActiveItems = buttons.filter((button) => button !== item.querySelector('a') && button.dataset.active === 'true')
    for (const button of buttons) button.removeAttribute('data-active')
    item.dataset.active = 'true'
    item.querySelector('a').dataset.active = 'true'
    document.body.dataset.siteSquareActive = 'true'
  }

  function restoreNavigationActive() {
    const item = document.getElementById(itemId)
    if (item) item.removeAttribute('data-active')
    item?.querySelector('a')?.removeAttribute('data-active')
    for (const button of previousActiveItems) button.setAttribute('data-active', 'true')
    previousActiveItems = []
    delete document.body.dataset.siteSquareActive
  }

  function injectNavigation() {
    const existingItem = document.getElementById(itemId)
    if (existingItem) {
      if (document.getElementById(viewId)?.dataset.open === 'true') {
        existingItem.dataset.active = 'true'
        existingItem.querySelector('a')?.setAttribute('data-active', 'true')
      }
      return
    }
    const groups = [...document.querySelectorAll('[data-slot="sidebar-group"]')]
    const applicationGroup = groups.find((group) => {
      const label = group.querySelector('[data-slot="sidebar-group-label"]')?.textContent?.trim() || ''
      return /^(应用|applications?|apps?)$/i.test(label)
    })
    const menu = applicationGroup?.querySelector('[data-slot="sidebar-menu"]')
    if (!menu) return
    const item = document.createElement('li')
    item.id = itemId
    item.setAttribute('data-slot', 'sidebar-menu-item')
    item.setAttribute('data-sidebar', 'menu-item')
    const link = document.createElement('a')
    link.href = '/site-square'
    link.title = '站点广场'
    link.setAttribute('data-slot', 'sidebar-menu-button')
    link.setAttribute('data-sidebar', 'menu-button')
    link.innerHTML = '<span class="ss-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="ss-label">站点广场</span>'
    link.addEventListener('click', (event) => {
      event.preventDefault()
      openView()
    })
    item.appendChild(link)
    menu.appendChild(item)
  }

  installStyle()
  injectNavigation()
  new MutationObserver(injectNavigation).observe(document.documentElement, { childList: true, subtree: true })
  const themeObserver = new MutationObserver(syncTheme)
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  if (document.body) {
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'style', 'data-theme-preset', 'data-theme-font', 'data-theme-radius', 'data-theme-scale'] })
  }
  document.addEventListener('click', (event) => {
    if (!event.target.closest(`#${itemId}`) && !event.target.closest(`#${viewId}`)) closeView()
  }, true)
  window.addEventListener('resize', () => {
    const view = document.getElementById(viewId)
    if (view?.dataset.open === 'true') positionView(view)
  })
})()

// Independent API-key group switcher. It decorates the rendered table and
// updates the token through the existing API endpoint, so the main frontend
// source remains untouched by this customization.
;(() => {
  const styleId = 'site-square-api-key-group-style'
  const popoverId = 'site-square-api-key-group-popover'
  const noticeId = 'site-square-api-key-group-notice'
  let groups = []
  let groupsPromise
  let tokensPromise
  let accessToken = ''
  let activeRow = null

  function installStyle() {
    if (document.getElementById(styleId)) return
    const style = document.createElement('style')
    style.id = styleId
    style.textContent = `
      tbody [data-column-id="group"]{overflow:visible!important;min-width:190px}
      tbody [data-column-id="group"] [data-slot="truncated-cell"]{max-width:none!important;overflow:visible!important}
      tbody [data-column-id="group"] > :not(.ss-api-key-group-trigger){display:none!important}
      .ss-api-key-group-trigger{display:inline-flex;align-items:center;justify-content:space-between;gap:8px;min-width:150px;max-width:260px;padding:5px 9px;border:1px solid var(--border,#d5dbe0);border-radius:7px;background:var(--background,#fff);color:var(--foreground,#172027);font:inherit;font-size:12px;line-height:1.2;text-align:left;cursor:pointer;white-space:nowrap}
      .ss-api-key-group-trigger:hover{border-color:var(--ring,#1686b0);background:var(--muted,#f1f4f6)}
      .ss-api-key-group-trigger span:first-child{overflow:visible;white-space:nowrap}
      #${popoverId}{position:fixed;z-index:1000;width:min(320px,calc(100vw - 24px));max-height:min(420px,calc(100vh - 24px));overflow:hidden;border:1px solid var(--border,#d5dbe0);border-radius:12px;background:var(--popover,#fff);color:var(--popover-foreground,#172027);box-shadow:0 14px 32px rgba(0,0,0,.18)}
      #${popoverId} input{display:block;width:calc(100% - 16px);margin:8px;padding:8px 10px;border:1px solid var(--input,#d5dbe0);border-radius:8px;background:var(--background,#fff);color:inherit;outline:none}
      #${popoverId} input:focus{border-color:var(--ring,#1686b0);box-shadow:0 0 0 3px color-mix(in srgb,var(--ring,#1686b0) 20%,transparent)}
      #${popoverId} .ss-api-key-group-list{max-height:350px;overflow:auto;padding:0 6px 6px}
      #${popoverId} button{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;padding:9px 10px;border:0;border-radius:8px;background:transparent;color:inherit;text-align:left;cursor:pointer}
      #${popoverId} button:hover,#${popoverId} button[data-current="true"]{background:var(--muted,#f1f4f6)}
      #${popoverId} button span:first-child{min-width:0;overflow:visible;white-space:nowrap}
      #${popoverId} .ss-api-key-group-ratio{flex:none;padding:2px 7px;border:1px solid #78cdb2;border-radius:999px;color:#15936e;background:#e8f8f1;font-size:11px;white-space:nowrap}
      #${popoverId} .ss-api-key-group-empty{padding:12px;color:var(--muted-foreground,#66727a);font-size:12px}
      #${noticeId}{position:fixed;left:50%;top:18px;z-index:1100;transform:translateX(-50%);display:none;padding:9px 14px;border:1px solid var(--border,#d5dbe0);border-radius:8px;background:var(--popover,#fff);color:var(--popover-foreground,#172027);box-shadow:0 8px 24px rgba(0,0,0,.16);font-size:13px}
      #${noticeId}[data-visible="true"]{display:block}
      #${noticeId}[data-kind="error"]{border-color:#f0a1a1;color:#b42318}
    `
    document.head.appendChild(style)
  }

  function isVisible(element) {
    if (!element) return false
    const style = window.getComputedStyle(element)
    return style.display !== 'none' && style.visibility !== 'hidden' && element.getBoundingClientRect().width > 0
  }

  function waitFor(predicate, timeout = 4000) {
    return new Promise((resolve) => {
      const started = Date.now()
      const check = () => {
        const value = predicate()
        if (value) {
          resolve(value)
          return
        }
        if (Date.now() - started >= timeout) {
          resolve(null)
          return
        }
        window.setTimeout(check, 50)
      }
      check()
    })
  }

  async function loadGroups() {
    if (!groupsPromise) {
      // This endpoint is intentionally public and returns the configured group
      // names and ratios without depending on the console auth refresh state.
      groupsPromise = fetch('/api/user/groups', { credentials: 'include' })
        .then((response) => (response.ok ? response.json() : null))
        .then((payload) => {
          if (!payload?.success || !payload.data) return []
          return Object.entries(payload.data).map(([value, info]) => ({
            value,
            label: value,
            ratio: info?.ratio,
          }))
        })
        .catch(() => [])
    }
    groups = await groupsPromise
    return groups
  }

  function closePopover() {
    document.getElementById(popoverId)?.remove()
    activeRow = null
  }

  function groupLabel(option) {
    return option.label || option.value
  }

  function ratioLabel(ratio) {
    if (ratio === undefined || ratio === null || ratio === '') return ''
    return `${ratio}x 倍率`
  }

  function showNotice(message, kind = 'info') {
    let notice = document.getElementById(noticeId)
    if (!notice) {
      notice = document.createElement('div')
      notice.id = noticeId
      document.body.appendChild(notice)
    }
    notice.textContent = message
    notice.dataset.kind = kind
    notice.dataset.visible = 'true'
    window.clearTimeout(showNotice.timer)
    showNotice.timer = window.setTimeout(() => {
      notice.dataset.visible = 'false'
    }, 2600)
  }

  async function loadTokens() {
    if (!tokensPromise) {
      tokensPromise = authorizedFetch('/api/token/?p=1&size=100')
        .then(async (response) => {
          const payload = await response.json().catch(() => null)
          if (!response.ok || !payload?.success || !Array.isArray(payload.data?.items)) {
            throw new Error(payload?.message || `加载令牌失败 (${response.status})`)
          }
          return payload.data.items
        })
        .catch((error) => {
          tokensPromise = null
          throw error
        })
    }
    return tokensPromise
  }

  async function refreshAccessToken() {
    const response = await fetch('/api/user/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
    const payload = await response.json().catch(() => null)
    const token = payload?.success ? payload.data?.access_token : ''
    if (!response.ok || !token) throw new Error('登录状态已失效，请重新登录')
    accessToken = token
    return token
  }

  async function authorizedFetch(url, options = {}) {
    const baseHeaders = { ...(options.headers || {}) }
    if (accessToken) baseHeaders.Authorization = `Bearer ${accessToken}`
    let response = await fetch(url, { ...options, credentials: 'include', headers: baseHeaders })
    if (response.status !== 401) return response
    const token = await refreshAccessToken()
    response = await fetch(url, {
      ...options,
      credentials: 'include',
      headers: { ...baseHeaders, Authorization: `Bearer ${token}` },
    })
    return response
  }

  function cellText(row, columnId) {
    return row.querySelector(`[data-column-id="${columnId}"]`)?.textContent?.replace(/\s+/g, ' ').trim() || ''
  }

  function findTokenForRow(tokens, row) {
    const name = cellText(row, 'name')
    const key = cellText(row, 'key')
    const candidates = tokens.filter((token) => !name || token.name === name)
    return candidates.find((token) => {
      const tokenKey = String(token.key || '').trim()
      if (!tokenKey || !key) return false
      if (key === tokenKey || key.includes(tokenKey) || tokenKey.includes(key)) return true
      return key.slice(0, 4) === tokenKey.slice(0, 4) && key.slice(-4) === tokenKey.slice(-4)
    }) || (candidates.length === 1 ? candidates[0] : null)
  }

  async function applyGroup(row, group, trigger) {
    const nextGroup = group.value || group.label
    const currentGroup = trigger.querySelector('span')?.textContent?.trim() || ''
    if (!nextGroup || nextGroup === currentGroup) return
    trigger.disabled = true
    trigger.dataset.loading = 'true'
    try {
      const tokens = await loadTokens()
      const token = findTokenForRow(tokens, row)
      if (!token?.id) throw new Error('无法定位当前 API 密钥，请刷新页面后重试')
      const response = await authorizedFetch('/api/token/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: token.id,
          name: token.name || '',
          remain_quota: Number(token.remain_quota) || 0,
          expired_time: Number(token.expired_time),
          unlimited_quota: Boolean(token.unlimited_quota),
          model_limits_enabled: Boolean(token.model_limits_enabled),
          model_limits: token.model_limits || '',
          allow_ips: token.allow_ips || '',
          group: nextGroup,
          auto_groups: token.auto_groups || [],
          cross_group_retry: Boolean(token.cross_group_retry),
        }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || `更新失败 (${response.status})`)
      }
      const label = trigger.querySelector('span')
      if (label) label.textContent = nextGroup
      trigger.title = nextGroup
      showNotice('分组已更新')
    } catch (error) {
      console.error('[site-square] api key group update failed', error)
      showNotice(error instanceof Error ? error.message : '分组更新失败', 'error')
    } finally {
      trigger.disabled = false
      delete trigger.dataset.loading
    }
  }

  function showPopover(trigger, row, currentText) {
    closePopover()
    const popover = document.createElement('div')
    popover.id = popoverId
    const input = document.createElement('input')
    input.type = 'search'
    input.placeholder = '搜索分组...'
    input.setAttribute('aria-label', '搜索分组')
    const list = document.createElement('div')
    list.className = 'ss-api-key-group-list'
    popover.append(input, list)
    document.body.appendChild(popover)

    const rect = trigger.getBoundingClientRect()
    const left = Math.min(rect.left, window.innerWidth - popover.offsetWidth - 12)
    const top = Math.min(rect.bottom + 6, window.innerHeight - popover.offsetHeight - 12)
    popover.style.left = `${Math.max(12, left)}px`
    popover.style.top = `${Math.max(12, top)}px`
    activeRow = row

    const render = () => {
      const search = input.value.trim().toLowerCase()
      list.replaceChildren()
      const visibleGroups = groups.filter((group) => {
        return !search || `${group.value} ${group.label}`.toLowerCase().includes(search)
      })
      if (!visibleGroups.length) {
        const empty = document.createElement('div')
        empty.className = 'ss-api-key-group-empty'
        empty.textContent = '没有找到分组'
        list.appendChild(empty)
        return
      }
      for (const group of visibleGroups) {
        const option = document.createElement('button')
        option.type = 'button'
        option.dataset.current = groupLabel(group) === currentText ? 'true' : 'false'
        const label = document.createElement('span')
        label.textContent = groupLabel(group)
        const ratio = document.createElement('span')
        ratio.className = 'ss-api-key-group-ratio'
        ratio.textContent = ratioLabel(group.ratio)
        option.append(label)
        if (ratio.textContent) option.append(ratio)
        option.addEventListener('click', () => {
          closePopover()
          void applyGroup(row, group, trigger)
        })
        list.appendChild(option)
      }
    }
    input.addEventListener('input', render)
    render()
    input.focus()
  }

  function getGroupCells() {
    const directCells = [...document.querySelectorAll('tbody [data-column-id="group"]')]
    if (directCells.length) return directCells

    const table = document.querySelector('table')
    const header = [...(table?.querySelectorAll('thead th') || [])].find((candidate) => {
      return /^(分组|Group)$/i.test(candidate.textContent?.trim() || '')
    })
    if (!header) return []
    if (!header.parentElement) return []
    const columnIndex = [...header.parentElement.children].indexOf(header)
    if (columnIndex < 0) return []
    return [...(table?.querySelectorAll('tbody tr') || [])]
      .map((row) => row.querySelectorAll('td')[columnIndex])
      .filter(Boolean)
  }

  function decorate() {
    if (!/^\/keys\/?$/.test(window.location.pathname)) return
    const cells = getGroupCells()
    if (!cells.length) return
    void loadGroups()
    for (const cell of cells) {
      if (cell.dataset.siteSquareGroupReady === 'true') continue
      const row = cell.closest('tr')
      if (!row) continue
      const currentText = (cell.textContent?.trim().replace(/\s+/g, ' ') || '-')
        .replace(/\s*\d+(?:\.\d+)?x(?:倍率)?$/i, '')
      if (cell.querySelector('.ss-api-key-group-trigger')) continue
      cell.dataset.siteSquareGroupReady = 'true'
      const trigger = document.createElement('button')
      trigger.type = 'button'
      trigger.className = 'ss-api-key-group-trigger'
      trigger.title = currentText
      const label = document.createElement('span')
      label.textContent = currentText
      const arrow = document.createElement('span')
      arrow.textContent = '⌄'
      trigger.append(label, arrow)
      trigger.addEventListener('click', () => {
        void loadGroups().then(() => showPopover(trigger, row, currentText))
      })
      // Keep the React-owned cell content in place. Removing it causes the
      // next React render (after saving) to crash the console error boundary.
      cell.appendChild(trigger)
    }
  }

  function ensureActive() {
    if (!/^\/keys\/?$/.test(window.location.pathname)) {
      closePopover()
      return
    }
    installStyle()
    decorate()
  }

  ensureActive()
  window.setTimeout(ensureActive, 500)
  new MutationObserver(ensureActive).observe(document.documentElement, {
    childList: true,
    subtree: true,
  })
  window.addEventListener('popstate', ensureActive)
  document.addEventListener('click', (event) => {
    const popover = document.getElementById(popoverId)
    if (popover && !popover.contains(event.target) && !event.target.closest('.ss-api-key-group-trigger')) {
      closePopover()
    }
  }, true)
})()
