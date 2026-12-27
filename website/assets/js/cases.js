// 行业参考：按环节筛选
{
const chips = [...document.querySelectorAll('.chips button')]
const rows = [...document.querySelectorAll('#industry .tb a')]
const count = document.getElementById('count')
chips.forEach((b) => b.addEventListener('click', () => {
  chips.forEach((x) => x.setAttribute('aria-pressed', x === b))
  rows.forEach((r) => { r.hidden = !!b.dataset.f && r.dataset.stage !== b.dataset.f })
  count.textContent = `${b.textContent}：${rows.filter((r) => !r.hidden).length} 个案例`
}))
}
