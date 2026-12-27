// 演示：检查一张货架照片，派发整改任务，再看复检照片。
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion:reduce)').matches
const pic = $('#s-pic'), go = $('#s-go'), note = $('#s-note'), list = $('#s-list')
const bugs = $$('.bug', pic), tasks = $$('li', list), [before, after] = $$('img', pic)
let step = 0

const reset = () => {
  step = 0
  pic.classList.remove('fixed'); after.hidden = true; list.hidden = true
  bugs.forEach((b) => b.classList.remove('on'))
  tasks.forEach((t) => { t.hidden = true; const b = $('button', t); b.setAttribute('aria-pressed', false); b.disabled = false; b.textContent = '派发' })
  go.textContent = '检查照片'; go.disabled = false
  note.textContent = '陈列标准共 4 层，每层位置固定'
}
// 扫描线从左到右，经过一处就标一处
const scan = async () => {
  go.disabled = true; list.hidden = false
  if (after.dataset.src) { const p = new Image(); p.sizes = after.sizes; p.srcset = after.dataset.srcset }
  const order = bugs.map((b) => [parseFloat(b.style.left) + parseFloat(b.style.width), b]).sort((x, y) => x[0] - y[0])
  const ms = still ? 0 : 2200
  if (ms) $('.scan', pic).animate([{ left: '0%', opacity: 1 }, { left: '100%', opacity: 1 }], { duration: ms, easing: 'linear' })
  let n = 0
  for (const [x, b] of order) {
    await new Promise((ok) => setTimeout(ok, ms ? ms * x / 100 - n : 0)); n = ms * x / 100
    b.classList.add('on')
    tasks.find((t) => t.dataset.id === b.dataset.id).hidden = false
  }
  step = 1; note.textContent = '4 处问题，派发后由店员整改并重新拍摄'
  go.textContent = '全部派发'; go.disabled = false
}
const send = (t) => { const b = $('button', t); b.setAttribute('aria-pressed', true); b.textContent = '已派发'; b.disabled = true; if (tasks.every((x) => $('button', x).disabled)) sent() }
const sent = () => { step = 2; go.textContent = '查看整改照片'; go.disabled = false; note.textContent = '4 项任务已派发至门店' }
const fix = async () => {
  go.disabled = true
  if (after.dataset.src) { after.srcset = after.dataset.srcset; after.src = after.dataset.src; after.removeAttribute('data-src'); after.removeAttribute('data-srcset') }
  after.style.zIndex = -1; after.hidden = false
  await after.decode().catch(() => {})
  after.style.zIndex = 1
  bugs.forEach((b) => b.classList.remove('on'))
  if (!still) {
    const opt = { duration: 1100, easing: 'cubic-bezier(.3,.7,.2,1)' }
    $('.edge', pic).animate([{ left: '0%', opacity: 1 }, { left: '100%', opacity: 1 }], opt)
    await after.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], opt).finished
  }
  pic.classList.add('fixed')
  bugs.forEach((b) => b.classList.add('on'))
  tasks.forEach((t) => { $('button', t).textContent = '已复检' })
  step = 3; note.textContent = '复检通过 4 项'; go.textContent = '重新开始'; go.disabled = false
}
go.addEventListener('click', () => [scan, () => tasks.forEach((t) => { if (!$('button', t).disabled) send(t) }), fix, reset][step]())
tasks.forEach((t) => $('button', t).addEventListener('click', () => { if (step === 1) send(t) }))
}
