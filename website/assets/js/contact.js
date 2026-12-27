// 联系页：根据选择生成一段需求文字，由访客自己复制发送。页面不会提交任何内容。
{
const form = document.getElementById('memo-form'), memo = document.getElementById('memo')
const note = document.getElementById('memo-note'), now = document.getElementById('now')
const draw = () => {
  const trade = form.querySelector('[name=trade]:checked')?.value
  const stages = [...form.querySelectorAll('[name=stage]:checked')].map((x) => x.value)
  memo.textContent = [
    '您好，我们希望预约一次现场调研。',
    `所在行业：${trade || '（未选择）'}`,
    `拟改造环节：${stages.join('、') || '（未选择）'}`,
    `当前处理方式：${now.value.trim() || '（未填写）'}`,
  ].join('\n')
}
form.addEventListener('input', draw)
form.addEventListener('change', draw)
draw()
form.addEventListener('submit', async (e) => {
  e.preventDefault()
  try {
    await navigator.clipboard.writeText(memo.textContent)
    note.textContent = '已复制，可以粘贴到微信中发送'
  } catch {
    const r = document.createRange(), s = getSelection()
    r.selectNodeContents(memo)
    s.removeAllRanges()
    s.addRange(r)
    note.textContent = '浏览器未允许复制，文字已选中，请按 Ctrl+C 或 ⌘C'
  }
})
}
