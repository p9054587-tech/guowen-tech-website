// 全站脚本：导航面板、手机菜单、图片状态切换、环节切换、拖动对比。没有依赖。
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion:reduce)').matches
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
const EASE = 'cubic-bezier(.3,.7,.2,1)'

// ---- 导航：点一项，往下展开一块；再点、按 Esc 或点别处收起 ----
const drop = $('#drop'), shade = $('#shade'), links = $$('.nav [data-pane]')
const openPane = (id) => {
  links.forEach((a) => a.setAttribute('aria-expanded', a.dataset.pane === id))
  if (id) $$('.pane', drop).forEach((p) => p.classList.toggle('on', p.id === id))
  drop.classList.toggle('open', !!id)
  shade.classList.toggle('open', !!id)
}
links.forEach((a) => {
  a.setAttribute('role', 'button')
  const go = (e) => { e.preventDefault(); openPane(a.getAttribute('aria-expanded') === 'true' ? null : a.dataset.pane) }
  a.addEventListener('click', go)
  a.addEventListener('keydown', (e) => { if (e.key === ' ') go(e) })
})
shade.addEventListener('click', () => openPane(null))

const burger = $('.burger'), menu = $('#menu')
const openMenu = (on) => {
  burger.setAttribute('aria-expanded', on)
  burger.textContent = on ? '关闭' : '菜单'
  menu.hidden = !on
  document.documentElement.style.overflow = on ? 'hidden' : ''
}
burger.addEventListener('click', () => openMenu(menu.hidden))
menu.addEventListener('click', (e) => { if (e.target.closest('a')) openMenu(false) })
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return
  const a = links.find((x) => x.getAttribute('aria-expanded') === 'true')
  if (a) { openPane(null); a.focus() }
  if (!menu.hidden) { openMenu(false); burger.focus() }
})
matchMedia('(min-width:901px)').addEventListener('change', () => { openMenu(false); openPane(null) })

// ---- 图片状态切换：新的一张从左到右划开，蓝线跟着走 ----
const load = (im) => {
  if (im.dataset.src) {
    im.srcset = im.dataset.srcset
    im.src = im.dataset.src
    delete im.dataset.src
    delete im.dataset.srcset
  }
  return im.decode ? im.decode().catch(() => {}) : Promise.resolve()
}
// 改造范围的外框：每种状态点数相同，切换时从一间房连续长到整栋楼
function Scope(svg) {
  const poly = $('polygon', svg), read = (t) => t.trim().split(/[ ,]+/).map(Number)
  const to = { point: read(svg.dataset.point), flow: read(svg.dataset.flow), full: read(svg.dataset.full) }
  const mid = [0, 1].map((k) => { const v = to.point.filter((_, i) => i % 2 === k); return (Math.min(...v) + Math.max(...v)) / 2 })
  to.before = to.point.map((_, i) => mid[i % 2])
  let now = poly.classList.contains('off') ? to.before : read(poly.getAttribute('points')), raf = 0
  const draw = (p) => { now = p; poly.setAttribute('points', p.map((v) => v.toFixed(2)).join(' ')) }
  return (s, ms) => {
    cancelAnimationFrame(raf)
    const from = now, end = to[s], t0 = performance.now()
    poly.classList.toggle('off', s === 'before')
    if (still || !ms) return draw(end)
    const step = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - k) ** 4
      draw(end.map((v, i) => from[i] + (v - from[i]) * e))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  }
}
const boxes = new Map()
function Box(el) {
  const imgs = $$('img[data-s]', el), edge = $('.edge', el), svg = $('.scope', el.parentElement), scope = svg && Scope(svg)
  const box = { el, now: imgs[0].dataset.s, turn: 0, anims: [] }
  const settle = () => {
    box.anims.forEach((a) => a.cancel())
    box.anims = []
    imgs.forEach((im) => {
      const on = im.dataset.s === box.now
      im.style.zIndex = on ? 1 : 0
      if (im !== imgs[0]) im.hidden = !on
    })
  }
  box.preload = () => imgs.forEach((im) => { if (im.dataset.srcset) { const p = new Image(); p.sizes = im.sizes; p.srcset = im.dataset.srcset } })
  box.show = async (s, ms = 850) => {
    if (s === box.now) return
    settle()
    const turn = ++box.turn, next = imgs.find((im) => im.dataset.s === s)
    if (next !== imgs[0]) { next.style.zIndex = -1; next.hidden = false }
    await load(next)
    if (turn !== box.turn) return
    box.now = s
    el.classList.remove(...imgs.map((im) => im.dataset.s))
    el.classList.add(s)
    scope?.(s, ms)
    if (still || !ms) return settle()
    next.style.zIndex = 2
    const opt = { duration: ms, easing: EASE, fill: 'both' }
    box.anims = [
      next.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], opt),
      edge.animate([{ left: '0%', opacity: 1 }, { left: '100%', opacity: 1 }], opt),
    ]
    await box.anims[0].finished.catch(() => {})
    if (turn === box.turn) settle()
  }
  el.classList.add(box.now)
  return box
}
$$('.pics[id]').forEach((el) => { if ($('img[data-s]', el)) boxes.set(el.id, Box(el)) })

// 一组开关控制一张图。先自己走一遍，访客一碰就停
const seen = (el, amount) => new Promise((ok) => {
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); ok() } }, { threshold: amount })
  io.observe(el)
})
function control(box, keys, mark, { start, first, hold }) {
  let touched = false
  const to = (s, ms) => { mark(s); return box.show(s, ms) }
  const pick = (s) => { touched = true; to(s) }
  start.then(async () => {
    if (touched) return
    box.preload()
    if (still) return
    await load($('img', box.el))
    await wait(first)
    for (const s of keys.slice(1)) {
      if (touched) return
      await to(s, 1000)
      await wait(hold)
    }
  })
  return { pick, stop: () => { touched = true } }
}

// 首页：图下四格
$$('[data-ctl]').forEach((ctl) => {
  const box = boxes.get(ctl.dataset.ctl), cells = $$('[data-to]', ctl)
  const mark = (s) => cells.forEach((x) => {
    x.classList.toggle('cur', x.dataset.to === s)
    $('button', x).setAttribute('aria-pressed', x.dataset.to === s)
  })
  const c = control(box, cells.map((x) => x.dataset.to), mark, { start: Promise.resolve(), first: 1100, hold: 1500 })
  cells.forEach((x) => $('button', x).addEventListener('click', () => c.pick(x.dataset.to)))
  box.el.closest('.strip').addEventListener('pointerdown', c.stop, { once: true })
})

// 对照表：小的一种在手机上一次看一列；大的一种点列头切换图片和标注
$$('.mx').forEach((mx) => {
  const btns = $$('button[data-to]', mx), box = boxes.get(mx.dataset.box)
  const mark = (s) => {
    mx.dataset.s = s
    btns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.to === s))
  }
  if (!box) return btns.forEach((b) => b.addEventListener('click', () => mark(b.dataset.to)))
  const keys = btns.map((b) => b.dataset.to), c = control(box, keys, mark, { start: seen(box.el, .55), first: 1800, hold: 2600 })
  btns.forEach((b) => b.addEventListener('click', () => c.pick(b.dataset.to)))
  // 触屏上左右划图也能切换
  let x0 = 0
  box.el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX }, { passive: true })
  box.el.addEventListener('touchend', (e) => {
    const d = e.changedTouches[0].clientX - x0, s = keys[keys.indexOf(mx.dataset.s) + (d < 0 ? 1 : -1)]
    if (Math.abs(d) > 48 && s) c.pick(s)
  }, { passive: true })
})

// 没有开关的图：打开页面后走一次
$$('[data-play]').forEach((w) => {
  const box = boxes.get(w.dataset.play)
  load($('img', box.el)).then(() => wait(700)).then(() => box.show(w.dataset.playTo, 1200))
})

// ---- 环节切换：手机上换环节时，停在刚才看的那一列 ----
$$('[role=tablist]').forEach((list) => {
  const tabs = $$('[role=tab]', list), panel = (t) => document.getElementById(t.getAttribute('aria-controls'))
  const pick = (t, focus) => {
    const s = $('.mx', panel(tabs.find((x) => x.getAttribute('aria-selected') === 'true'))).dataset.s
    tabs.forEach((x) => {
      const on = x === t
      x.setAttribute('aria-selected', on)
      x.tabIndex = on ? 0 : -1
      panel(x).hidden = !on
    })
    $(`.seg [data-to=${s}]`, panel(t)).click()
    if (focus) t.focus()
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t))
    t.addEventListener('keydown', (e) => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
      if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true) }
    })
  })
})

// ---- 手机上的横滑大图：先停在有房间名的那一段 ----
$$('.strip').forEach((s) => {
  if (s.scrollWidth < s.clientWidth + 40) return
  const here = $('.here', s)
  if ($('.cmp', s)) s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2 // 分界线在正中
  else s.scrollLeft = s.scrollWidth * (here ? parseFloat(here.style.left) / 100 - .02 : .25)
})

// ---- 拖动对比 ----
$$('.cmp').forEach((c) => {
  const r = $('input', c), set = () => c.style.setProperty('--x', r.value + '%')
  r.addEventListener('input', set)
  set()
})
}
