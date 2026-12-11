import dns from 'node:dns/promises'
import net from 'node:net'

export function canonicalizeUrl(rawUrl) {
  const url = new URL(String(rawUrl || '').trim())
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS URLs are supported')
  }
  url.hash = ''
  url.hostname = url.hostname.toLowerCase()
  if ((url.protocol === 'https:' && url.port === '443') || (url.protocol === 'http:' && url.port === '80')) {
    url.port = ''
  }
  url.pathname = url.pathname.replace(/\/{2,}/g, '/').replace(/\/$/, '') || '/'
  const trackingKeys = []
  for (const key of url.searchParams.keys()) {
    if (/^(utm_|fbclid$|gclid$)/i.test(key)) trackingKeys.push(key)
  }
  trackingKeys.forEach((key) => url.searchParams.delete(key))
  url.searchParams.sort()
  return url.toString()
}

export function isPrivateAddress(address) {
  const normalized = String(address || '').toLowerCase().split('%')[0]
  if (!net.isIP(normalized)) return true
  if (net.isIPv4(normalized)) {
    const [a, b] = normalized.split('.').map(Number)
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    )
  }
  return (
    normalized === '::' ||
    normalized === '::1' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb') ||
    normalized.startsWith('::ffff:127.') ||
    normalized.startsWith('::ffff:10.') ||
    normalized.startsWith('::ffff:192.168.')
  )
}

export async function assertPublicUrl(rawUrl) {
  const canonical = canonicalizeUrl(rawUrl)
  const url = new URL(canonical)
  const records = await dns.lookup(url.hostname, { all: true, verbatim: true })
  if (!records.length || records.some((record) => isPrivateAddress(record.address))) {
    throw new Error('The URL resolves to a private or unavailable address')
  }
  return canonical
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
}

function cleanText(value, maxLength) {
  return decodeEntities(String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, maxLength)
}

function metaValue(html, keys) {
  const tags = html.match(/<meta\b[^>]*>/gi) || []
  for (const tag of tags) {
    const attributes = {}
    tag.replace(/([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g, (_, name, double, single, bare) => {
      attributes[name.toLowerCase()] = double ?? single ?? bare ?? ''
      return ''
    })
    const key = String(attributes.property || attributes.name || '').toLowerCase()
    if (keys.includes(key) && attributes.content) return attributes.content
  }
  return ''
}

export function extractMetadata(html, sourceUrl) {
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)
  const name = cleanText(metaValue(html, ['og:title', 'twitter:title']) || titleMatch?.[1], 120)
  const description = cleanText(metaValue(html, ['og:description', 'twitter:description', 'description']), 360)
  const imageValue = metaValue(html, ['og:image', 'twitter:image', 'twitter:image:src'])
  let cover = ''
  if (imageValue) {
    try {
      const imageUrl = new URL(imageValue, sourceUrl)
      if (['http:', 'https:'].includes(imageUrl.protocol)) cover = imageUrl.toString()
    } catch {
      cover = ''
    }
  }
  const url = new URL(sourceUrl)
  return {
    name: name || url.hostname.replace(/^www\./, ''),
    description,
    cover,
    domain: url.hostname.replace(/^www\./, ''),
  }
}

export function injectOverlayScript(html) {
  const marker = 'data-site-square-injector'
  if (html.includes(marker)) return html
  // 主站左侧「画布」菜单是 iframe 嵌入，src 由编译后的 chunk 决定（/__canvas/canvas?embed=1）。
  // 那批 chunk 带 hash，浏览器缓存住就不会重新下载，改文件没用。
  //
  // 这里在 <head> 最前面插一段同步脚本，赶在 React 之前劫持 iframe 地址：
  //   1. 拦 .src = value 的属性赋值
  //   2. 拦 setAttribute('src', value)
  // 两条路都堵上，因为 React 在不同路径下会用不同方式设置。
  // 只改 embed=1 的请求，直接访问 /__canvas/canvas 不受影响。
  const canvasDefault = `<script data-canvas-default>(function(){try{
document.documentElement.setAttribute('data-canvas-guard','v2');
function fix(v){try{if(typeof v==='string'&&v.indexOf('/__canvas/canvas')!==-1&&v.indexOf('embed=1')!==-1){return v.replace('/__canvas/canvas','/__canvas')}}catch(e){}return v}
var d=Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,'src');
if(d&&d.set&&d.get){Object.defineProperty(HTMLIFrameElement.prototype,'src',{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){return d.set.call(this,fix(v))}})}
var sa=Element.prototype.setAttribute;
Element.prototype.setAttribute=function(n,v){if(this&&this.tagName==='IFRAME'&&String(n).toLowerCase()==='src'){v=fix(v)}return sa.call(this,n,v)};
}catch(e){}})();</script>`
  const script = `<script ${marker} defer src="/site-square-overlay/injector.js?v=20260905-group-switch-7"></script>`
  const bundle = canvasDefault + script
  // 必须插在 <head> 之后的第一位 —— 放在 </head> 之前会被 React 的同步脚本抢在前面执行，
  // 那时 iframe 已经创建好了，劫持就晚了。
  if (/<head[^>]*>/i.test(html)) {
    const withHead = html.replace(/<head[^>]*>/i, (m) => `${m}${canvasDefault}`)
    return withHead.includes('</body>') ? withHead.replace('</body>', `${script}</body>`) : `${withHead}${script}`
  }
  return html.includes('</body>') ? html.replace('</body>', `${bundle}</body>`) : `${html}${bundle}`
}

export function sanitizeSiteInput(input, fallback = {}) {
  const tags = Array.isArray(input.tags)
    ? input.tags
    : String(input.tags || '').split(/[,，]/)
  return {
    name: cleanText(input.name ?? fallback.name, 120),
    description: cleanText(input.description ?? fallback.description, 360),
    cover: String(input.cover ?? fallback.cover ?? '').trim().slice(0, 2000),
    coverMode: ['image', 'screenshot', 'embed'].includes(input.coverMode)
      ? input.coverMode
      : (['image', 'screenshot', 'embed'].includes(fallback.coverMode) ? fallback.coverMode : 'image'),
    categoryId: cleanText(input.categoryId ?? fallback.categoryId, 80),
    tags: [...new Set(tags.map((tag) => cleanText(tag, 24)).filter(Boolean))].slice(0, 8),
  }
}

export function screenshotCoverUrl(url) {
  return `https://s.wordpress.com/mshots/v1/${encodeURIComponent(url)}?w=1200&h=675`
}
