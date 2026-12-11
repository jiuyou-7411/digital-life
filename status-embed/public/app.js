import {
  createThemeController,
  isAllowedThemeOrigin,
  isThemeMessage
} from './theme.js';

const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const queryTheme = new URLSearchParams(window.location.search).get('theme');

const themeController = createThemeController({
  queryTheme,
  mediaQuery: systemTheme,
  root: document.documentElement
});

window.addEventListener('message', (event) => {
  if (
    event.source !== window.parent ||
    !isAllowedThemeOrigin(event.origin) ||
    !isThemeMessage(event.data)
  ) {
    return;
  }

  themeController.applyHostTheme(event.data.theme);
});

export const state = {
  config: null,
  window: null,
  countdown: 0,
  timer: null,
  refreshPromise: null
};

const windowLabelMap = {
  '1h': '最近 1 小时',
  '6h': '最近 6 小时',
  '12h': '最近 12 小时',
  '24h': '最近 24 小时'
};

const titleEl = document.getElementById('title');
const subtitleEl = document.getElementById('subtitle');
const countdownEl = document.getElementById('countdown');
const updatedAtEl = document.getElementById('updatedAt');
const modelCountEl = document.getElementById('modelCount');
const overallSuccessEl = document.getElementById('overallSuccess');
const groupCountEl = document.getElementById('groupCount');
const errorTotalEl = document.getElementById('errorTotal');
const requestTotalEl = document.getElementById('requestTotal');
const stateMessageEl = document.getElementById('stateMessage');
const cardsEl = document.getElementById('cards');
const windowSwitcherEl = document.getElementById('windowSwitcher');
const cardTemplate = document.getElementById('cardTemplate');
const tooltipEl = document.getElementById('tooltip');
const settingsDialog = document.getElementById('settingsDialog');
const settingsButton = document.getElementById('settingsButton');
const settingsClose = document.getElementById('settingsClose');
const settingsDone = document.getElementById('settingsDone');
const settingsReset = document.getElementById('settingsReset');

const SETTINGS_KEY = 'newapi-status-appearance-v2';
const defaultSettings = { theme: 'system', preset: 'default', font: 'auto', radius: 'auto', density: 'comfortable' };
let settings = { ...defaultSettings };

function setText(element, value) {
  if (element) element.textContent = value;
}

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    const next = { ...defaultSettings, ...saved };
    if (!['system', 'light', 'dark'].includes(next.theme)) next.theme = defaultSettings.theme;
    if (!['default', 'anthropic', 'mono', 'forest', 'violet', 'sunset'].includes(next.preset)) next.preset = defaultSettings.preset;
    if (!['auto', 'sans', 'serif'].includes(next.font)) next.font = defaultSettings.font;
    if (!['auto', '0', '0.5', '1'].includes(next.radius)) next.radius = defaultSettings.radius;
    if (!['compact', 'comfortable'].includes(next.density)) next.density = defaultSettings.density;
    settings = next;
  } catch {
    settings = { ...defaultSettings };
  }
}

function applySettings() {
  const root = document.documentElement;
  root.dataset.preset = settings.preset;
  root.dataset.font = settings.font;
  root.dataset.radius = settings.radius;
  root.dataset.density = settings.density;
  if (settings.theme === 'system') themeController.clearUserTheme();
  else themeController.setUserTheme(settings.theme);
  document.querySelectorAll('.option-card[data-setting]').forEach((button) => {
    button.classList.toggle('selected', button.dataset.value === settings[button.dataset.setting]);
  });
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Embedded browsers may disable storage; the current selection still applies.
  }
}

function setupSettings() {
  readSettings();
  applySettings();
  document.querySelectorAll('.option-card[data-setting]').forEach((button) => {
    button.addEventListener('click', () => {
      settings[button.dataset.setting] = button.dataset.value;
      applySettings();
      saveSettings();
    });
  });
  settingsButton?.addEventListener('click', () => { settingsDialog?.showModal(); settingsButton.setAttribute('aria-expanded', 'true'); });
  const closeSettings = () => { settingsDialog?.close(); settingsButton?.setAttribute('aria-expanded', 'false'); };
  settingsClose?.addEventListener('click', closeSettings);
  settingsDone?.addEventListener('click', closeSettings);
  settingsDialog?.addEventListener('click', (event) => { if (event.target === settingsDialog) closeSettings(); });
  settingsReset?.addEventListener('click', () => { settings = { ...defaultSettings }; applySettings(); saveSettings(); });
}

function formatTime(ts) {
  return new Date(ts * 1000).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatCompact(ts) {
  return new Date(ts * 1000).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function getSlotHeight(slot) {
  if (!slot.total_requests) return 18;
  if (slot.total_requests <= 2) return 26;
  if (slot.total_requests <= 5) return 38;
  if (slot.total_requests <= 10) return 52;
  return 66;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function setMessage(text, type = 'loading') {
  if (!stateMessageEl) return;
  stateMessageEl.textContent = text;
  stateMessageEl.className = `state-message ${type}`;
  stateMessageEl.hidden = false;
}

function hideMessage() {
  stateMessageEl.hidden = true;
}

function setUpdatedAt(timestamp) {
  setText(updatedAtEl, timestamp ? formatTime(timestamp) : '--');
}

function formatNumber(value) {
  return new Intl.NumberFormat('zh-CN').format(Number(value || 0));
}

export function renderWindowSwitcher() {
  const windows = state.config?.available_windows || ['6h'];
  const focusedWindow = document.activeElement?.dataset?.windowKey;
  let focusTarget = null;
  windowSwitcherEl.innerHTML = '';

  windows.forEach((windowKey) => {
    const button = document.createElement('button');
    const isActive = state.window === windowKey;
    button.type = 'button';
    button.textContent = windowLabelMap[windowKey] || windowKey;
    button.dataset.windowKey = windowKey;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
    button.addEventListener('click', () => {
      if (state.window === windowKey) return;
      state.window = windowKey;
      renderWindowSwitcher();
      loadStatus();
    });
    windowSwitcherEl.appendChild(button);
    if (focusedWindow === windowKey) {
      focusTarget = button;
    }
  });

  focusTarget?.focus();
}

let activeTooltipTrigger = null;
let tooltipPinnedByTouch = false;

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function getTooltipPosition({
  clientX,
  clientY,
  targetRect,
  tooltipRect,
  viewportWidth,
  viewportHeight,
  usePointer
}) {
  const padding = 8;
  const offset = 12;
  const pointerAvailable = usePointer && Number.isFinite(clientX) && Number.isFinite(clientY);
  const anchorX = pointerAvailable ? clientX : targetRect.left + targetRect.width / 2;
  const anchorY = pointerAvailable ? clientY : targetRect.bottom;
  const maximumLeft = Math.max(padding, viewportWidth - tooltipRect.width - padding);
  const maximumTop = Math.max(padding, viewportHeight - tooltipRect.height - padding);
  let left = clamp(anchorX + offset, padding, maximumLeft);
  let top = anchorY + offset;

  if (top + tooltipRect.height > viewportHeight - padding) {
    top = targetRect.top - tooltipRect.height - offset;
  }

  left = clamp(left, padding, maximumLeft);
  top = clamp(top, padding, maximumTop);
  return { left, top };
}

function showTooltip(event, slot, modelName, { pinTouch = false } = {}) {
  tooltipEl.innerHTML = `
    <p class="tooltip-title">${escapeHtml(modelName)}</p>
    <div class="tooltip-row"><span>时间段</span><strong>${formatCompact(slot.start_time)} - ${formatCompact(slot.end_time)}</strong></div>
    <div class="tooltip-row"><span>请求数</span><strong>${slot.total_requests}</strong></div>
    <div class="tooltip-row"><span>成功数</span><strong>${slot.success_count}</strong></div>
    <div class="tooltip-row"><span>失败数</span><strong>${slot.error_count}</strong></div>
    <div class="tooltip-row"><span>成功率</span><strong>${slot.success_rate}%</strong></div>
  `;
  tooltipEl.hidden = false;
  const trigger = event.currentTarget;
  const position = getTooltipPosition({
    clientX: event.clientX,
    clientY: event.clientY,
    targetRect: trigger.getBoundingClientRect(),
    tooltipRect: tooltipEl.getBoundingClientRect(),
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    usePointer: event.type.startsWith('pointer') && event.pointerType !== 'touch'
  });
  tooltipEl.style.left = `${position.left}px`;
  tooltipEl.style.top = `${position.top}px`;
  activeTooltipTrigger = trigger;
  tooltipPinnedByTouch = pinTouch;
}

function hideTooltip() {
  tooltipEl.hidden = true;
  activeTooltipTrigger = null;
  tooltipPinnedByTouch = false;
}

export function createTimeline(model) {
  const scrollRegion = document.createElement('div');
  scrollRegion.className = 'timeline-scroll';
  scrollRegion.setAttribute('role', 'region');
  scrollRegion.setAttribute('aria-label', `${model.model_name} 时间轴`);
  scrollRegion.setAttribute('tabindex', '0');

  const timeline = document.createElement('div');
  timeline.className = 'timeline';
  timeline.style.gridTemplateColumns = `repeat(${model.slot_data.length}, minmax(44px, 1fr))`;

  for (const slot of model.slot_data) {
    const button = document.createElement('button');
    let suppressTouchFocus = false;
    button.type = 'button';
    button.className = 'timeline-slot';
    button.style.minWidth = '44px';
    button.style.minHeight = '44px';
    button.setAttribute('aria-label', `${model.model_name} ${formatCompact(slot.start_time)}-${formatCompact(slot.end_time)} ${slot.success_rate}%`);
    button.setAttribute('aria-describedby', 'tooltip');

    const bar = document.createElement('span');
    bar.className = `timeline-bar ${slot.status}`;
    const barHeight = getSlotHeight(slot);
    bar.style.height = `${barHeight}px`;
    bar.style.minHeight = `${barHeight}px`;
    bar.title = `${model.model_name} | ${formatCompact(slot.start_time)} - ${formatCompact(slot.end_time)} | ${slot.success_rate}%`;

    button.appendChild(bar);
    button.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'touch') {
        suppressTouchFocus = false;
        showTooltip(event, slot, model.model_name);
      }
    });
    button.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'touch') showTooltip(event, slot, model.model_name);
    });
    button.addEventListener('pointerleave', () => {
      if (!tooltipPinnedByTouch) hideTooltip();
    });
    button.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'touch') return;
      suppressTouchFocus = true;
      if (activeTooltipTrigger === button && !tooltipEl.hidden && tooltipPinnedByTouch) {
        hideTooltip();
        return;
      }
      showTooltip(event, slot, model.model_name, { pinTouch: true });
    });
    button.addEventListener('keydown', () => {
      suppressTouchFocus = false;
    });
    button.addEventListener('focus', (event) => {
      if (!suppressTouchFocus) showTooltip(event, slot, model.model_name);
    });
    button.addEventListener('blur', () => {
      suppressTouchFocus = false;
      if (!tooltipPinnedByTouch) hideTooltip();
    });
    timeline.appendChild(button);
  }

  scrollRegion.appendChild(timeline);
  return scrollRegion;
}

function statusForRate(rate, total) {
  if (!total) return { key: 'empty', label: '空闲' };
  if (rate >= 95) return { key: 'green', label: '稳定' };
  if (rate >= 80) return { key: 'yellow', label: '波动' };
  return { key: 'red', label: '告警' };
}

function renderGauge(gaugeEl, value) {
  const progress = gaugeEl.querySelector('.gauge-progress');
  const needle = gaugeEl.querySelector('.gauge-needle');
  const ticks = gaugeEl.querySelector('.gauge-ticks');
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  if (ticks && ticks.childElementCount === 0) {
    for (let index = 0; index <= 20; index += 1) {
      const angle = -180 + index * 9;
      const radians = (angle * Math.PI) / 180;
      const inner = 58;
      const outer = index % 5 === 0 ? 66 : 63;
      const x1 = 80 + Math.cos(radians) * inner;
      const y1 = 84 + Math.sin(radians) * inner;
      const x2 = 80 + Math.cos(radians) * outer;
      const y2 = 84 + Math.sin(radians) * outer;
      const tick = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      tick.setAttribute('x1', x1.toFixed(2)); tick.setAttribute('y1', y1.toFixed(2));
      tick.setAttribute('x2', x2.toFixed(2)); tick.setAttribute('y2', y2.toFixed(2));
      tick.classList.add('gauge-tick'); ticks.appendChild(tick);
    }
  }
  if (progress) progress.style.strokeDashoffset = String(207 - (207 * safeValue) / 100);
  if (needle) needle.style.transform = `rotate(${(-90 + safeValue * 1.8).toFixed(2)}deg)`;
}

function renderModelRow(model, listEl, expanded = false) {
  const row = document.createElement('article');
  row.className = `model-row model-row-${model.current_status || 'empty'}`;
  row.tabIndex = 0;
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', `${model.model_name} 模型状态`);
  const status = statusForRate(Number(model.success_rate || 0), Number(model.total_requests || 0));
  row.innerHTML = `<div class="model-row-main"><span class="status-dot ${status.key}"></span><div class="model-row-name"><strong>${escapeHtml(model.model_name)}</strong><small>${escapeHtml(model.current_status_label || status.label)}</small></div><div class="model-row-metric"><span><small>成功率</small><b>${model.success_rate}%</b></span><span><small>请求数</small><b>${formatNumber(model.total_requests)}</b></span></div><span class="model-row-arrow">⌄</span></div><div class="model-progress"><i style="width:${Math.max(2, Math.min(100, Number(model.success_rate || 0)))}%"></i></div>`;
  const detail = document.createElement('div');
  detail.className = 'model-detail';
  detail.hidden = !expanded;
  if (Array.isArray(model.slot_data) && model.slot_data.length > 0) detail.appendChild(createTimeline(model));
  row.appendChild(detail);
  const toggle = () => {
    const next = detail.hidden;
    detail.hidden = !next;
    row.classList.toggle('is-expanded', next);
  };
  row.addEventListener('click', (event) => { if (!event.target.closest('.timeline-slot')) toggle(); });
  row.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); } });
  row.classList.toggle('is-expanded', expanded);
  listEl.appendChild(row);
}

function renderCards(payload) {
  cardsEl.innerHTML = '';
  const groups = Array.isArray(payload.groups) ? payload.groups : (Array.isArray(payload.data) ? payload.data : []);
  if (groups.length === 0) {
    setText(modelCountEl, '0');
    setText(overallSuccessEl, '--');
    setText(requestTotalEl, '0');
    setText(groupCountEl, '0');
    setText(errorTotalEl, '0');
    cardsEl.hidden = true;
    setMessage('当前时间窗口内暂无日志数据。', 'loading');
    return;
  }

  const uniqueModels = new Set(groups.flatMap((group) => (Array.isArray(group.models) ? group.models : []).map((model) => model.model_name)));
  setText(modelCountEl, formatNumber(uniqueModels.size));
  const overallTotal = groups.reduce((sum, group) => sum + Number(group.total_requests || 0), 0);
  const overallSuccess = groups.reduce((sum, group) => sum + Number(group.success_count || 0), 0);
  const overallErrors = groups.reduce((sum, group) => sum + Number(group.error_count || 0), 0);
  setText(overallSuccessEl, overallTotal ? `${Math.round((overallSuccess / overallTotal) * 1000) / 10}%` : '--');
  setText(requestTotalEl, formatNumber(overallTotal));
  setText(groupCountEl, formatNumber(groups.length));
  setText(errorTotalEl, formatNumber(overallErrors));

  groups.forEach((group, groupIndex) => {
    const name = group.group_name || '未分组';
    const groupModels = Array.isArray(group.models) ? group.models : [];
    const fragment = cardTemplate.content.cloneNode(true);
    const card = fragment.querySelector('.group-card');
    const header = fragment.querySelector('.group-header');
    const groupNameEl = fragment.querySelector('.group-name');
    const groupMetaEl = fragment.querySelector('.group-meta');
    const groupStatusEl = fragment.querySelector('.group-status');
    const gaugeEl = fragment.querySelector('.health-gauge');
    const gaugeValueEl = fragment.querySelector('.gauge-value');
    const groupSuccessEl = fragment.querySelector('.group-success');
    const groupTotalEl = fragment.querySelector('.group-total');
    const groupErrorsEl = fragment.querySelector('.group-errors');
    const countLabelEl = fragment.querySelector('.model-count-label');
    const listEl = fragment.querySelector('.group-model-list');
    const body = fragment.querySelector('.group-body');
    if (!card || !header || !groupNameEl || !groupMetaEl || !groupStatusEl || !gaugeEl || !gaugeValueEl || !groupSuccessEl || !groupTotalEl || !groupErrorsEl || !countLabelEl || !listEl || !body) throw new Error('分组模板结构不完整，请刷新页面后重试。');
    const total = Number(group.total_requests || 0);
    const errors = Number(group.error_count || 0);
    const rate = Number(group.success_rate || 0);
    const status = statusForRate(rate, total);
    groupNameEl.textContent = name;
    groupMetaEl.textContent = `${groupModels.length} 个模型 · 聚合信号`;
    groupStatusEl.textContent = status.label;
    groupStatusEl.classList.add(status.key);
    gaugeEl.classList.add(status.key);
    renderGauge(gaugeEl, rate);
    gaugeValueEl.textContent = total ? `${rate}%` : '--';
    groupSuccessEl.textContent = `${rate}%`;
    groupTotalEl.textContent = formatNumber(total);
    groupErrorsEl.textContent = formatNumber(errors);
    countLabelEl.textContent = `${groupModels.length} 个模型`;
    groupModels.sort((a, b) => Number(b.total_requests || 0) - Number(a.total_requests || 0)).forEach((model, modelIndex) => renderModelRow(model, listEl, groupIndex === 0 && modelIndex === 0));
    header.addEventListener('click', () => { const collapsed = body.hidden; body.hidden = !collapsed; header.setAttribute('aria-expanded', String(collapsed)); card.classList.toggle('is-collapsed', !collapsed); });
    cardsEl.appendChild(fragment);
  });
  hideMessage();
  cardsEl.hidden = false;
}

async function fetchJson(url) {
  const response = await fetch(url, { cache: 'no-store' });
  const json = await response.json();
  if (!response.ok || json.success === false) {
    throw new Error(json.message || 'Request failed');
  }
  return json;
}

function startCountdown() {
  if (state.timer) window.clearInterval(state.timer);
  state.countdown = state.config?.refresh_interval || 60;
  countdownEl.textContent = String(state.countdown);

  state.timer = window.setInterval(() => {
    state.countdown -= 1;
    if (state.countdown <= 0) {
      state.countdown = state.config?.refresh_interval || 60;
      countdownEl.textContent = String(state.countdown);
      loadStatus();
      return;
    }
    countdownEl.textContent = String(state.countdown);
  }, 1000);
}

async function loadConfig() {
  const config = await fetchJson('/api/embed/config');
  state.config = config;
  state.window = new URLSearchParams(window.location.search).get('window') || config.default_window || '6h';
  titleEl.textContent = config.title || '模型状态监控';
  subtitleEl.textContent = config.subtitle || '基于 New API 日志聚合的实时模型健康视图';
  renderWindowSwitcher();
  startCountdown();
}

async function loadStatus() {
  if (state.refreshPromise) {
    return state.refreshPromise;
  }

  if (cardsEl.hidden) {
    setMessage('正在加载实时状态...', 'loading');
  }

  state.refreshPromise = fetchJson(`/api/embed/status?window=${encodeURIComponent(state.window)}`)
    .then((payload) => {
      setUpdatedAt(payload.updated_at);
      renderCards(payload);
    })
    .catch((error) => {
      cardsEl.hidden = true;
      setMessage(error.message || '加载实时状态失败。', 'error');
    })
    .finally(() => {
      state.refreshPromise = null;
    });

  return state.refreshPromise;
}

async function init() {
  try {
    setupSettings();
    await loadConfig();
    await loadStatus();
  } catch (error) {
    setMessage(error.message || '初始化页面失败。', 'error');
  }
}

init();
