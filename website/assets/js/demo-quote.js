// 演示：识别一条微信询价，生成报价。价格和规则都是示意。
{
const $ = (id) => document.getElementById(id)
const still = matchMedia('(prefers-reduced-motion:reduce)').matches
const wait = (ms) => new Promise((ok) => setTimeout(ok, still ? 0 : ms))
const money = (n) => n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const num = (n) => n.toLocaleString('zh-CN')

const READ = [['a1', '外六角螺栓'], ['a2', 'M8×30'], ['a3', '304 不锈钢'], ['a4', ''], ['b2', 'M8'], ['b1', '法兰螺母'], ['b3', '镀锌'], ['b4', ''], ['d', '下周五前'], ['p', '佛山']]
const BASE = { a: { price: .43, from: '历史订单 2026-09-18，同规格 3,000 支，单价 0.43' }, 8: { price: .12, from: '价格表，M8 镀锌 8 级，单价 0.12' }, 10: { price: .15, from: '价格表，M8 镀锌 10 级，单价 0.15' } }
const off = (q) => q >= 20000 ? 6 : q >= 5000 ? 3 : 0
const START = { step: 0, a: 5000, b: 5000, grade: '', done: false }
let S = { ...START }, busy = false

const row = (k, base, q) => {
  const cut = off(q), price = Math.round(base.price * (100 - cut) * 10) / 1000  // 单价保留三位小数，再乘数量
  $(k + '5').textContent = price.toFixed(3)
  $(k + '6').textContent = money(price * q)
  $('why-' + k).textContent = `依据：${base.from}${cut ? `；数量达到 ${cut === 6 ? '20,000' : '5,000'}，下调 ${cut}%` : '；数量未达到 5,000，不下调'}`
  return price * q
}
function draw() {
  const read = S.step > 0
  document.querySelectorAll('#q mark').forEach((m) => m.classList.toggle('on', read))
  READ.forEach(([id, t]) => { if (t) $(id).textContent = read ? t : (id === 'd' || id === 'p' ? '待识别' : '') })
  for (const k of ['a', 'b']) { const f = $('qty-' + k); f.hidden = !read; if (+f.value !== S[k] && document.activeElement !== f) f.value = S[k] }
  $('q-go').hidden = read; $('q-again').hidden = !read
  const priced = S.step > 1
  for (const id of ['a5', 'a6', 'why-a', 'b5', 'b6', 'why-b']) $(id).textContent = ''
  $('q-ask').hidden = !priced
  let sum = 0
  if (priced) {
    sum += row('a', BASE.a, S.a)
    if (S.grade) sum += row('b', BASE[S.grade], S.b)
    else $('b5').textContent = '待确认'
  }
  document.querySelectorAll('#q-ask .choice').forEach((b) => b.setAttribute('aria-pressed', b.dataset.g === S.grade))
  const ready = priced && !!S.grade
  $('q-sum').textContent = ready ? money(sum) + ' 元' : priced ? '缺少一项单价' : '待计算'
  $('q-sum').classList.toggle('ok', ready)
  $('q-ok').disabled = !ready
  $('q-reply').hidden = !(ready && S.done)
  if (ready && S.done) $('q-reply').textContent = `您好，报价如下：\n外六角螺栓 M8×30，304 不锈钢，${num(S.a)} 支，单价 ${$('a5').textContent} 元\n法兰螺母 M8，镀锌 ${S.grade} 级，${num(S.b)} 个，单价 ${$('b5').textContent} 元\n合计 ${money(sum)} 元。可在下周五前送达佛山。`
}
// 识别时一处一处来：原文标出一段，表里填上一格
async function read() {
  if (busy) return
  busy = true; $('q-go').disabled = true
  for (const [id, t] of READ) {
    document.querySelector(`#q mark[data-f="${id}"]`).classList.add('on')
    if (t) $(id).textContent = t; else $('qty-' + id[0]).hidden = false
    await wait(190)
  }
  S.step = 1; await wait(350)
  S.step = 2; busy = false; $('q-go').disabled = false; draw()
}
$('q-go').addEventListener('click', read)
$('q-again').addEventListener('click', () => { S = { ...START }; $('qty-a').value = $('qty-b').value = 5000; draw(); $('q-go').focus() })
for (const k of ['a', 'b']) $('qty-' + k).addEventListener('input', (e) => { S[k] = Math.min(200000, Math.max(0, Math.round(+e.target.value || 0))); if (S.step > 1) draw() })
document.querySelectorAll('#q-ask .choice').forEach((b) => b.addEventListener('click', () => { S.grade = b.dataset.g; draw() }))
$('q-ok').addEventListener('click', () => { S.done = true; draw() })
const hot = window.claude?.hot, start = (d) => { S = { ...START, ...d }; $('qty-a').value = S.a; $('qty-b').value = S.b; draw() }
hot?.snapshot?.(() => S)
hot?.ready ? hot.ready(start) : start(hot?.data ?? {})
}
