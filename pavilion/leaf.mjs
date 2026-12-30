// 正文随翻页按需读取。只接受目录里的本站链接，不复制原站脚本、播放器、样式或评论区。
const blocks=new Set('p div section aside blockquote figure figcaption h1 h2 h3 h4 h5 h6 ul ol li pre code kbd strong b u i em s del ins sub sup cite span br hr a img time small mark abbr details summary table caption thead tbody tfoot th tr td'.split(' '))
const omit=new Set('header footer script style iframe svg object embed template noscript audio video form button input'.split(' '))
const mathTags=new Set('math semantics mrow mi mn mo ms mtext mspace mfrac msqrt mroot msub msup msubsup munder mover munderover mstyle mpadded mphantom mfenced menclose mtable mtr mtd mmultiscripts mprescripts none'.split(' '))
const mathNS='http://www.w3.org/1998/Math/MathML'

function urlOf(path,base){
  if(!path)return null
  try{
    const u=new URL(path,base)
    if(u.protocol==='https:'||u.protocol==='http:')return u.href
  }catch{}
  return null
}
function compose(html,post,base){
  // template 内的文档片段不加载原页的页头资源。仅重新创建经过筛选的正文节点。
  const sandbox=document.createElement('template')
  sandbox.innerHTML=html
  const root=sandbox.content.querySelector('article#article-container')
  if(!root)throw Error('找不到原文')
  const page=document.createDocumentFragment()
  const heading=root.querySelector(':scope > h1')
  function copy(source,parent){
    if(source.nodeType===3){parent.append(source.data);return}
    if(source.nodeType!==1)return
    const tag=source.localName
    if(omit.has(tag)||source.classList.contains('katex-html')||source.classList.contains('headerlink')||
       source===heading&&source.textContent.trim()===post.title)return
    let next
    if(source.namespaceURI===mathNS){
      if(!mathTags.has(tag))return
      next=document.createElementNS(mathNS,tag)
      for(const attr of ['mathvariant','stretchy','displaystyle','display','accent','fence','separator','largeop']){
        if(source.hasAttribute(attr))next.setAttribute(attr,source.getAttribute(attr))
      }
      if(tag==='math'&&source.closest('.katex-display'))next.setAttribute('display','block')
    }else if(blocks.has(tag)){
      next=document.createElement(tag)
      if(tag==='a'){
        const href=urlOf(source.getAttribute('href'),base)
        if(href){next.href=href;next.target='_blank';next.rel='noopener noreferrer'}
      }else if(tag==='img'){
        const src=urlOf(source.dataset.src||source.getAttribute('src'),base)
        if(!src)return
        next.alt=source.getAttribute('alt')||post.title
        next.loading='lazy';next.decoding='async';next.referrerPolicy='no-referrer'
        next.onerror=()=>{next.replaceWith(document.createTextNode('〔图片未载入，可打开原文查看〕'))}
        next.src=src
      }else if(tag==='ol'&&source.hasAttribute('start'))next.start=source.start
      else if(tag==='td'||tag==='th'){
        next.colSpan=source.colSpan;next.rowSpan=source.rowSpan
      }
      if(source.classList.contains('katex-display')||
        source.classList.contains('katex')&&source.querySelector('math[display="block"]'))next.className='equation'
    }
    if(next)parent.append(next)
    for(const child of source.childNodes)copy(child,next||parent)
  }
  for(const child of root.childNodes)copy(child,page)
  if(!page.textContent.trim()&&!page.querySelector('img'))throw Error('正文为空')
  return page
}

export function bindLeaf(posts,requestPost){
  const $=s=>document.querySelector(s)
  const paper=$('#library .paper'),shelf=$('#library .shelf'),page=$('#leaf')
  const label=$('.back-hill span'),close=$('.back-hill')
  const copy=$('#leaf-copy'),title=$('#leaf-title'),source=$('#leaf-source')
  const links=$('#library .shortcuts'),dialog=$('#library')
  const list=new Map(posts.map(p=>[p.address,p]))
  let current=null,loading=null,previousPosition=0,previousFocus
  function progress(){
    if(!current)return
    const h=paper.scrollHeight-paper.clientHeight
    paper.style.setProperty('--progress',Math.min(100,h>0?100*paper.scrollTop/h:100)+'%')
  }
  paper.addEventListener('scroll',progress,{passive:true})
  new ResizeObserver(progress).observe(page)
  function leave(){
    if(!current)return
    loading?.abort()
    current=null
    page.hidden=source.hidden=true
    links.hidden=shelf.hidden=false
    label.textContent='合卷'
    close.setAttribute('aria-label','合卷，回到山中')
    dialog.setAttribute('aria-labelledby','shelf-title')
    paper.classList.remove('in-leaf')
    copy.replaceChildren()
    paper.scrollTop=previousPosition
    if(dialog.open&&previousFocus?.isConnected)previousFocus.focus({preventScroll:true})
  }
  async function open(address){
    const post=list.get(address)
    if(!post){leave();return}
    if(current===post)return
    if(!current){
      previousPosition=paper.scrollTop
      previousFocus=document.activeElement
    }
    loading?.abort()
    const ctrl=loading=new AbortController()
    current=post
    links.hidden=shelf.hidden=true
    label.textContent='目录'
    close.setAttribute('aria-label','返回藏书阁目录')
    dialog.setAttribute('aria-labelledby','leaf-title')
    source.href=post.address
    page.hidden=source.hidden=false
    title.textContent=post.title
    $('#leaf-meta').textContent=post.topic+'　·　'+post.date.replaceAll('-','.')
    copy.textContent='正在翻页…'
    copy.setAttribute('aria-busy','true')
    paper.classList.add('in-leaf')
    paper.scrollTop=0
    close.focus({preventScroll:true})
    const timer=setTimeout(()=>ctrl.abort(),9000)
    try{
      const url=new URL(post.address,location.href)
      if(url.origin!==location.origin)throw Error('站外链接')
      const response=await fetch(url,{signal:ctrl.signal,mode:'same-origin',redirect:'error'})
      if(!response.ok)throw Error('无法读取')
      const text=await response.text()
      if(ctrl.signal.aborted)throw Error('加载已取消')
      copy.replaceChildren(compose(text,post,url))
    }catch{
      if(current===post&&loading===ctrl)copy.textContent='这一页暂时没能载入。可以从右上角打开原文。'
    }finally{
      clearTimeout(timer)
      if(current===post&&loading===ctrl){copy.setAttribute('aria-busy','false');progress()}
    }
  }
  $('#query').addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.repeat||event.isComposing||event.keyCode===229)return
    const results=posts.filter(item=>!item.row.hidden)
    if(results.length===1){
      event.preventDefault()
      requestPost(results[0].address)
    }
  })
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.shiftKey||event.altKey||event.ctrlKey)return
    const link=event.target.closest('a.article,#lot-link,#astral-link,#gallery a')
    if(!link)return
    const address=link.getAttribute('href')
    if(!list.has(address))return
    event.preventDefault()
    if($('#lot').open)$('#lot').close()
    requestPost(address)
  })
  return {open,leave,get current(){return current}}
}
