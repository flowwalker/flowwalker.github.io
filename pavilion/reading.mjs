const $ = (s, root = document) => root.querySelector(s)
const $$ = (s, root = document) => [...root.querySelectorAll(s)]
const wrap = (n, length) => (n + length) % length

// 只索引服务端已经渲染出的公开标题、专栏和标签。
export function setupReading(notify) {
  const posts = $$('#shelf-list li').map(row => {
    const title = $('h3', row).textContent
    const topic = row.dataset.category
    const link = $('a', row)
    return {
      row, title, topic, address: link.getAttribute('href'), date: $('time', row).dateTime,
      words: [title, topic, row.dataset.tags].join(' ').normalize('NFKC').toLowerCase(),
      bookmark: $('.bookmark', row)
    }
  })
  const storageKey = 'pavilion:bookmarks'
  const readSaved = () => {
    try {
      const list = JSON.parse(localStorage.getItem(storageKey))
      return new Set(Array.isArray(list) ? list.filter(s => typeof s === 'string') : [])
    } catch { return new Set() }
  }
  let saved = readSaved()
  let filter = 'all'
  let page = 0
  const perPage = 8
  const input = $('#query')
  const tally = $('#tally')
  const empty = $('#no-match')
  const turn = $('.page-turn')
  const groups = $$('.filters button')
  function update() {
    const words = input.value.trim().normalize('NFKC').toLowerCase().split(/\s+/)
    const matches = posts.filter(p => {
      const available = filter === 'all' || (filter === 'kept' ? saved.has(p.address) : filter === p.topic)
      return available && words.every(word => p.words.includes(word))
    })
    const pages = Math.ceil(matches.length / perPage)
    page = Math.max(0, Math.min(page, pages - 1))
    const subset = matches.slice(page * perPage, (page + 1) * perPage)
    posts.forEach(p => {
      p.row.hidden = !subset.includes(p)
      const kept = saved.has(p.address)
      p.bookmark.setAttribute('aria-pressed', String(kept))
      p.bookmark.title = kept ? '取消书签' : '添加书签'
      p.bookmark.setAttribute('aria-label', (kept ? '取消收藏' : '收藏') + '《' + p.title + '》')
    })
    for (const b of groups) b.setAttribute('aria-pressed', String(b.dataset.filter === filter))
    $('#kept-count').textContent = posts.filter(p => saved.has(p.address)).length
    empty.hidden = matches.length > 0
    $('p', empty).textContent = filter === 'kept' && !input.value ?
      '点文章旁的书签，就能在这里重逢。' : '没有找到，试试别的字句。'
    tally.hidden = !matches.length || (!input.value.trim() && filter === 'all')
    tally.textContent = '找到 ' + matches.length + ' 篇'
    turn.hidden = pages < 2
    $('#prev-page').disabled = page === 0
    $('#next-page').disabled = page >= pages - 1
    $('span', turn).textContent = (page + 1) + ' / ' + pages
  }
  function reset(kind) {
    filter = kind
    page = 0
    update()
  }
  groups.forEach(el => el.onclick = () => reset(el.dataset.filter))
  input.oninput = () => reset(filter)
  $('button', empty).onclick = () => {
    input.value = ''
    reset('all')
    input.focus({preventScroll:true})
  }
  posts.forEach(p => {
    p.bookmark.onclick = () => {
      if (saved.has(p.address)) saved.delete(p.address)
      else saved.add(p.address)
      try { localStorage.setItem(storageKey, JSON.stringify([...saved])) }
      catch { notify('浏览器限制了存储，书签仅在本页保留') }
      update()
      if (p.row.hidden) $('.filters [aria-pressed=true]').focus({preventScroll:true})
    }
  })
  window.addEventListener('storage', e => {
    if (e.key === storageKey) { saved = readSaved(); update() }
  })
  function changePage(diff) {
    page += diff
    update()
    const paper=$('#library .paper')
    paper.scrollTo({top:0,behavior:document.body.classList.contains('still')?'instant':'smooth'})
    paper.focus({preventScroll:true})
  }
  $('#prev-page').onclick = () => changePage(-1)
  $('#next-page').onclick = () => changePage(1)
  update()

  // 茶、猫和随手翻阅的纸签各有选文范围，上一张纸签不会立即重出。
  let remaining = []
  let source
  let previous
  const lot = $('#lot')
  function draw(kind) {
    if (kind !== source || !remaining.length) {
      source = kind
      const subjects = {
        tea:['拾光文学斋','素履居','横纵经纬斋'],
        cat:['浮光绘馆','藏在米花的银弹','探微问渠阁']
      }[kind]
      remaining = subjects ? posts.filter(p => subjects.includes(p.topic)) : posts.slice()
      if (!remaining.length) remaining = posts.slice()
      if (remaining.length > 1) remaining = remaining.filter(p => p !== previous)
    }
    if (!remaining.length) return
    const post = remaining.splice(Math.floor(Math.random() * remaining.length),1)[0]
    previous = post
    $('#lot-heading').textContent = {tea:'一盏茶的工夫', cat:'小猫替你挑了一篇'}[kind] || '随风读一篇'
    $('#lot-info').textContent = post.topic + '　·　' + post.date.replaceAll('-', '.')
    $('#lot-link').href = post.address
    $('#lot-link strong').textContent = post.title
    if (!lot.open) lot.showModal()
  }
  $('#shuffle').onclick = () => draw('all')
  $('#again').onclick = () => draw(source)

  const gallery = $('#gallery')
  const paintings = $$('.painting',gallery)
  let index = 0
  function viewPhoto(btn, full) {
    const title = $('img', btn).alt.split(' · ')[0]
    btn.setAttribute('aria-pressed', String(full))
    btn.setAttribute('aria-label', '查看《'+title+'》'+(full ? '画作' : '原照'))
    $('.inspect span',btn).textContent = full ? '看画作' : '看原照'
  }
  function showWork(step = 0) {
    if (!paintings.length) { notify('绘馆待开'); return }
    index = wrap(index + step, paintings.length)
    for (const [i, article] of paintings.entries()) {
      article.hidden = i !== index
      if (article.hidden) continue
      const photo = $('img', article)
      if (!photo.hasAttribute('src')) photo.src = photo.dataset.src
      viewPhoto($('.mount',article), false)
    }
    $('#art-number').textContent = (index + 1) + ' / ' + paintings.length
    if (!gallery.open) gallery.showModal()
    gallery.scrollTop = 0
  }
  for (const b of $$('.mount', gallery)) b.onclick = () => viewPhoto(b, b.getAttribute('aria-pressed') !== 'true')
  for (const b of $$('[data-shift]',gallery)) b.onclick = () => showWork(Number(b.dataset.shift))
  gallery.addEventListener('keydown', e => {
    if (['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault()
      showWork(e.key === 'ArrowLeft' ? -1 : 1)
    }
  })
  let finger
  gallery.addEventListener('touchstart', e => {
    finger = e.touches.length === 1 ? e.touches[0] : null
  }, {passive:true})
  gallery.addEventListener('touchend', e => {
    if (!finger) return
    const dx = e.changedTouches[0].clientX - finger.clientX
    const dy = e.changedTouches[0].clientY - finger.clientY
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 2) showWork(dx < 0 ? 1 : -1)
    finger = null
  }, {passive:true})
  return {posts, draw, showWork, input}
}

// 每个专栏构成一组星。路径是阅读导航，并非真实天文星位。
export function makeSky(posts) {
  const root = $('#constellations')
  const link = $('#astral-link')
  const clusters = new Map()
  for (const p of posts) {
    if (!clusters.has(p.topic)) clusters.set(p.topic, [])
    clusters.get(p.topic).push(p)
  }
  const sky = []
  let current = 0
  function choose(n) {
    if (!sky.length) return
    current = wrap(n,sky.length)
    const p = sky[current]
    for (const star of sky) {
      star.element.setAttribute('aria-pressed',String(p === star))
      star.group.classList.toggle('lit', p.group === star.group)
    }
    $('strong',link).textContent = p.title
    $('small',link).textContent = p.topic + '　·　' + p.date.replaceAll('-','.')
    link.href = p.address
  }
  const plots = [
    [[5,42],[25,18],[50,53],[72,28],[89,58]],
    [[5,18],[25,54],[43,19],[57,63],[74,39],[94,12],[90,69]],
    [[50,42]],
    [[9,62],[18,14],[42,27],[61,63],[79,52],[91,8]],
    [[14,40],[51,14],[84,56]],
    [[26,59],[79,20]]
  ]
  // 新增专栏和文章仍可浏览，星位随内容扩展。
  let clusterIndex = 0
  for (const [topic, entries] of clusters) {
    const group = document.createElement('div')
    group.className = 'cluster'
    const name = document.createElement('h3')
    name.textContent = topic
    const preset = plots[clusterIndex++]
    const points = preset && entries.length === preset.length ? preset : entries.map((p,i) =>
      [8+84*((i+0.5)/entries.length), 40+28*Math.sin((i+1)*2.4)])
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 100 100')
    svg.setAttribute('preserveAspectRatio','none')
    svg.setAttribute('aria-hidden','true')
    const path = document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('d','M' + points.map(z => z.join(' ')).join('L'))
    svg.append(path)
    group.append(svg,name)
    entries.forEach((p,i) => {
      const b = document.createElement('button')
      const n = sky.length
      b.className = 'star'
      b.type = 'button'
      b.style.left = points[i][0] + '%'
      b.style.top = points[i][1] + '%'
      b.setAttribute('aria-label', p.title)
      b.title = p.title
      b.innerHTML = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#wind-star"/></svg>'
      b.onclick = () => choose(n)
      b.onfocus = () => choose(n)
      group.append(b)
      sky.push({...p, element:b, group})
    })
    root.append(group)
  }
  if (clusters.size > 6) root.classList.add('many-clusters')
  choose(0)
  function shift(delta) { choose(current + delta) }
  $('#prev-star').onclick = () => shift(-1)
  $('#next-star').onclick = () => shift(1)
  return shift
}
