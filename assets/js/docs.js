const byId = id => document.getElementById(id)
const header = document.querySelector('.cabecera')
const toggles = Array.from(header.querySelectorAll('button[aria-controls]'))
const sections = Array.from(byId('temas').querySelectorAll('a'), link => ({
  link, title: byId(link.getAttribute('href').slice(1))
})).filter(section => section.title)

function menus(active = null) {
  for (const button of toggles) {
    const open = button === active
    button.setAttribute('aria-expanded', open)
    byId(button.getAttribute('aria-controls')).classList.toggle('abierto', open)
  }
}
for (const button of toggles) {
  button.onclick = () => menus(button.getAttribute('aria-expanded') === 'true' ? null : button)
}
document.addEventListener('click', event => {
  if (!event.target.closest('.menus')) menus()
})
document.addEventListener('focusin', event => {
  if (!event.target.closest('.menus, #paginas, #temas')) menus()
})
for (const query of ['(max-width:800px)', '(max-width:1080px)']) {
  matchMedia(query).addEventListener('change', () => menus())
}

for (const {link, title} of sections) {
  const anchor = document.createElement('a')
  anchor.className = 'ancla'
  anchor.href = link.href
  anchor.textContent = '#'
  anchor.setAttribute('aria-label', 'Enlace a ' + title.textContent)
  title.append(anchor)
}
for (const code of document.querySelectorAll('#texto code')) {
  if (/^#[a-f0-9]{6}$/i.test(code.textContent)) {
    code.style.setProperty('--tono', code.textContent)
    code.classList.add('muestra')
  }
}

// Las últimas secciones pueden compartir la misma posición final de desplazamiento.
let current
function highlight() {
  if (!sections.length) return
  const top = header.getBoundingClientRect().bottom + 42
  let next = sections[0]
  for (const section of sections) {
    if (section.title.getBoundingClientRect().top > top) break
    next = section
  }
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
    const target = sections.find(s => s.link.hash === location.hash && s.title.getBoundingClientRect().top >= top - 45)
    if (target) next = target
    else if (scrollY > 1) next = sections.at(-1)
  }
  if (current === next) return
  current?.link.removeAttribute('aria-current')
  next.link.setAttribute('aria-current', 'location')
  current = next
}
for (const name of ['scroll', 'resize', 'hashchange', 'pageshow']) {
  window.addEventListener(name, highlight, {passive: true})
}
highlight()

const copy = byId('copiar')
copy.hidden = false
let revert
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href)
    copy.querySelector('span').textContent = 'Enlace copiado'
    copy.classList.add('copiado')
    clearTimeout(revert)
    revert = setTimeout(() => {
      copy.querySelector('span').textContent = 'Copiar enlace'
      copy.classList.remove('copiado')
    }, 2200)
  } catch {
    window.prompt('Copia el enlace de esta página', location.href)
  }
}

// El índice se carga al buscar por primera vez. Si falla, se buscan los títulos del menú.
const dialog = byId('buscador')
const search = byId('buscar')
const input = byId('consulta')
const results = byId('resultados')
const status = dialog.querySelector('.estado')
const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
let index = Array.from(byId('paginas').querySelectorAll('a'), link => ({
  page: link.textContent.trim(), url: link.href, heading: '', body: ''
}))
let loaded = false
function readPage({titulo, url, texto}) {
  const content = document.createElement('template')
  content.innerHTML = texto
  const entries = [{page: titulo, url, heading: '', body: ''}]
  for (const block of content.content.children) {
    if (/^H[1-6]$/.test(block.tagName) && block.id) {
      entries.push({page: titulo, url: url + '#' + block.id, heading: block.textContent, body: ''})
    } else entries.at(-1).body += ' ' + block.textContent
  }
  return entries
}
function render() {
  const query = normalize(input.value.trim())
  const terms = query.split(/\s+/)
  const matches = []
  for (const item of index) {
    if (!query && item.heading) continue
    const title = normalize(item.heading || item.page)
    const all = normalize(item.page + ' ' + item.heading + item.body)
    if (terms.every(word => all.includes(word))) {
      const rank = title.includes(query) ? 0 : normalize(item.body).includes(query) ? 1 : 2
      matches.push({item, rank})
    }
  }
  results.replaceChildren()
  results.scrollTop = 0
  for (const {item} of matches.sort((a, b) => a.rank - b.rank)) {
    const link = document.createElement('a')
    link.href = item.url
    link.textContent = item.heading || item.page
    if (item.heading) {
      const page = document.createElement('span')
      page.textContent = item.page
      link.append(page)
    }
    link.onclick = () => dialog.close()
    results.append(link)
  }
  const n = matches.length
  status.textContent = !n ? 'Sin resultados. Prueba con otra palabra.' :
    !loaded ? 'Búsqueda por título' : n === 1 ? '1 resultado' : n + ' resultados'
}
async function openSearch() {
  if (dialog.open) return
  menus()
  input.value = ''
  render()
  dialog.showModal()
  input.focus()
  if (loaded) return
  try {
    const response = await fetch(dialog.dataset.indice)
    if (!response.ok) return
    const pages = await response.json()
    index = pages.flatMap(readPage)
    loaded = true
    render()
  } catch { /* La navegación por título sigue disponible sin conexión. */ }
}
search.hidden = false
if (/Mac|iPhone|iPad/.test(navigator.platform)) search.querySelector('kbd').textContent = '⌘ K'
search.onclick = openSearch
input.oninput = render
dialog.querySelector('button').onclick = () => dialog.close()
dialog.onclick = event => {
  if (event.target === dialog) dialog.close()
}
dialog.onkeydown = event => {
  const items = Array.from(results.children)
  if (!items.length) return
  const i = items.indexOf(document.activeElement)
  if (event.key === 'Enter' && event.target === input) items[0].click()
  else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const next = i + (event.key === 'ArrowDown' ? 1 : -1)
    if (next < 0 || next >= items.length) input.focus()
    else items[next].focus()
  }
}
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openSearch()
  } else if (event.key === 'Escape' && !dialog.open) {
    toggles.find(b => b.getAttribute('aria-expanded') === 'true')?.focus()
    menus()
  }
})
window.lucide?.createIcons({attrs: {'aria-hidden': 'true'}})
