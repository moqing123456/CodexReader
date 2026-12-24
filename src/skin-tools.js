// Track temporary controls and edits without replacing the shared reader or composer.
export function skinTools() {
  const undo = []
  const find = selector => document.querySelector(selector)
  function insert(selector, markup, first = false) {
    const target = find(selector)
    const template = document.createElement('template')
    template.innerHTML = markup
    const added = Array.from(template.content.childNodes)
    target.insertBefore(template.content, first ? target.firstChild : null)
    undo.push(() => added.forEach(n => n.remove()))
    return added[0]
  }
  function swap(selector, html) {
    const node = find(selector)
    const old = Array.from(node.childNodes)
    node.innerHTML = html
    undo.push(() => node.replaceChildren(...old))
  }
  function placeholder(text) {
    const input = find('#input')
    const prev = input.placeholder
    input.placeholder = text
    undo.push(() => {input.placeholder = prev})
  }
  return {insert, swap, placeholder, cleanup: () => undo.reverse().forEach(fn => fn())}
}
export function lineIcon(d) {
  return `<svg class="ic" width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`
}
