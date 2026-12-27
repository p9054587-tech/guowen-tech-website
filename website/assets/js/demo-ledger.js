// 演示：十二张送货单与订单、发票比对，处理两项差异。
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion:reduce)').matches
const wait = (ms) => new Promise((ok) => setTimeout(ok, still ? 0 : ms))
const docs = $$('#l-docs button'), go = $('#l-go'), note = $('#l-note'), box = $('#l-diff')
const DIFF = {
  7: { name: '不锈钢合页', what: '数量不一致', cols: [['订单', '500 件', '6.20 元'], ['送货单', '480 件', '6.20 元'], ['发票', '500 件', '6.20 元']], bad: [1, 1], acts: ['发票按 480 件更正', '要求补发 20 件'] },
  11: { name: '十字槽螺钉', what: '单价不一致', cols: [['订单', '2,000 盒', '3.60 元'], ['送货单', '2,000 盒', '3.60 元'], ['发票', '2,000 盒', '3.80 元']], bad: [2, 2], acts: ['发票按 3.60 元更正', '转业务确认调价'] },
}
let step = 0, done = {}

const show = (no) => {
  const d = DIFF[no]
  docs.forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === +no))
  box.innerHTML = `<div class="diff"><p class="dh"><b>${no} 号送货单</b><span class="mute">${d.name}，${d.what}</span></p>
<div class="cmp3">${d.cols.map((c, i) => `<div><h3>${c[0]}</h3><p${d.bad[0] === i && d.bad[1] === 1 ? ' class="bad"' : ''}>${c[1]}</p><p${d.bad[0] === i && d.bad[1] === 2 ? ' class="bad"' : ''}>${c[2]}</p></div>`).join('')}</div>
<p class="pick">${d.acts.map((a, i) => `<button type="button" class="choice" data-i="${i}" aria-pressed="${done[no] === i}">${a}</button>`).join('')}</p></div>`
  $$('.choice', box).forEach((b) => b.addEventListener('click', () => {
    done[no] = +b.dataset.i
    docs[no - 1].className = 'same'
    $$('.choice', box).forEach((x) => x.setAttribute('aria-pressed', x === b))
    const left = Object.keys(DIFF).filter((k) => !(k in done))
    if (left.length) { note.textContent = `已处理 ${no} 号，剩余 ${left[0]} 号`; go.textContent = `处理 ${left[0]} 号`; go.disabled = false; step = 2 }
    else { note.textContent = '12 张单据已核对，2 项差异已处理'; go.textContent = '确认开票'; go.disabled = false; step = 3 }
  }))
}
const reset = () => {
  step = 0; done = {}
  docs.forEach((b) => { b.className = ''; b.disabled = true; b.removeAttribute('aria-pressed') })
  box.innerHTML = ''; go.textContent = '开始比对'; go.disabled = false
  note.textContent = '12 张送货单，对应 12 笔订单与 12 张发票'
}
const run = async () => {
  go.disabled = true; note.textContent = '正在比对'
  for (const [i, b] of docs.entries()) {
    b.className = 'read'; await wait(110)
    const off = DIFF[i + 1]
    b.className = off ? 'off' : 'same'; b.disabled = !off
  }
  note.textContent = '10 张一致，2 张存在差异'; go.textContent = '处理 7 号'; go.disabled = false; step = 1
  show(7)
}
docs.forEach((b, i) => b.addEventListener('click', () => show(i + 1)))
go.addEventListener('click', () => {
  if (step === 0) run()
  else if (step === 1) $('.choice', box).focus()
  else if (step === 2) show(Object.keys(DIFF).find((k) => !(k in done)))
  else if (step === 3) { step = 4; note.textContent = '结果写回财务软件（示意）'; go.textContent = '重新开始'; box.innerHTML = '' ; docs.forEach((b) => { b.disabled = true; b.removeAttribute('aria-pressed') }) }
  else reset()
})
}
