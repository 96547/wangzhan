const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
function animateUI(node, frames, duration = 230, delay = 0) {
  if (!node?.animate || reduceMotion.matches) return;
  return node.animate(frames, {duration, delay, fill:'backwards', easing:'cubic-bezier(.22,.72,.27,1)'});
}
function enterView(node) {
  animateUI(node, [{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'none'}],275);
}
function bounce(el) {
  animateUI(el,[{scale:'.88'},{scale:'1.2'},{scale:'1'}],240);
}
let homeVisits = ['', '#', '#home'].includes(location.hash) ? 0 : 1;
function mountHero(hero) {
  hero.classList.toggle('returning', homeVisits++ > 0);
  const scene = hero.querySelector('.cart-scene');
  scene.append(...cartElements);
  if (!matchMedia('(hover:hover) and (min-width:761px)').matches) return;
  hero.onpointermove = e => {
    if (reduceMotion.matches) return;
    scene.style.setProperty('--drift', (e.clientX / window.innerWidth - .5) * 15 + 'px');
  };
  hero.onpointerleave = () => scene.style.setProperty('--drift','0px');
}

function openPhoto(source) {
  const modal = document.createElement('dialog');
  modal.className = 'photo-viewer';
  modal.setAttribute('aria-label',source.alt || '图片预览');
  modal.innerHTML = '<div class="zoom-stage"></div><div class="zoom-controls"><button aria-label="缩小">−</button><button aria-label="还原图片">100%</button><button aria-label="放大">＋</button><button aria-label="关闭图片">关闭</button></div>';
  const img = new Image();
  img.src = source.tagName==='CANVAS' ? source.toDataURL() : source.currentSrc || source.src;
  img.alt = source.alt || '步骤示意图';
  img.draggable = false;
  const stage = modal.firstElementChild;
  stage.append(img);
  const [minus,reset,plus,close] = modal.querySelectorAll('button');
  let scale=1, x=0, y=0, base, moved=false;
  const points=new Map();
  function zoom(next,dx=x,dy=y) {
    scale=Math.min(5,Math.max(1,next));
    const boundX=Math.max(0,(img.offsetWidth*scale-stage.clientWidth)/2);
    const boundY=Math.max(0,(img.offsetHeight*scale-stage.clientHeight)/2);
    x=Math.max(-boundX,Math.min(dx,boundX));
    y=Math.max(-boundY,Math.min(dy,boundY));
    img.style.transform=`translate(${x}px,${y}px) scale(${scale})`;
    img.style.cursor=scale>1?'grab':'zoom-in';
    reset.textContent=Math.round(scale*100)+'%';
    minus.disabled=scale<=1; plus.disabled=scale>=5;
  }
  function snapshot(){
    const [a,b]=[...points.values()];
    return a && {x:a.clientX,y:a.clientY,dist:b?Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)):1,scale,panX:x,panY:y};
  }
  img.onpointerdown=e=>{
    if (!points.size) moved=false;
    img.setPointerCapture(e.pointerId);
    points.set(e.pointerId,e);
    if(points.size>1)moved=true;
    base=snapshot();
  };
  img.onpointermove=e=>{
    if(!points.has(e.pointerId))return;
    points.set(e.pointerId,e);
    const pos=snapshot(), dx=pos.x-base.x, dy=pos.y-base.y;
    if(Math.hypot(dx,dy)>4)moved=true;
    if(points.size===2)zoom(base.scale*pos.dist/base.dist);
    else zoom(scale,base.panX+dx,base.panY+dy);
  };
  img.onpointerup=img.onpointercancel=e=>{points.delete(e.pointerId);base=snapshot()};
  img.onclick=()=>{if(!moved)zoom(scale===1?2:1)};
  minus.onclick=()=>zoom(scale-.5);
  plus.onclick=()=>zoom(scale+.5);
  reset.onclick=()=>zoom(1,0,0);
  close.onclick=()=>modal.close();
  modal.onclick=e=>{if(e.target===stage||e.target===modal)modal.close()};
  modal.onclose=()=>modal.remove();
  document.body.append(modal);
  modal.showModal();
  zoom(1);
  close.focus();
  animateUI(stage,[{opacity:0,scale:'.94'},{opacity:1,scale:'1'}]);
}

let feedbackTimer;
function favoriteFeedback(id) {
  let box = document.getElementById('favorite-status');
  if (!box) {
    box=document.createElement('div');
    box.id='favorite-status';
    box.setAttribute('role','status');
    document.body.append(box);
  }
  box.innerHTML=(saved.includes(id)?'已收藏':'已取消收藏')+'<button>撤销</button>';
  const dismiss=()=>{clearTimeout(feedbackTimer);box.replaceChildren()};
  const schedule=()=>{clearTimeout(feedbackTimer);feedbackTimer=setTimeout(dismiss,3600)};
  box.onpointerenter=box.onfocusin=()=>clearTimeout(feedbackTimer);
  box.onpointerleave=box.onfocusout=schedule;
  box.firstElementChild.onclick=()=>{dismiss();toggleFavorite(id,false)};
  animateUI(box,[{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}]);
  schedule();
}
function toggleFavorite(id,notify=true) {
  const active=!saved.includes(id);
  saved=active?[...saved,id]:saved.filter(key=>key!==id);
  try {localStorage.setItem('shopping-favorites',JSON.stringify(saved))}catch{}
  const count=document.querySelector('#count');
  count.textContent=saved.length;
  bounce(count);
  const button=root.querySelector('[data-save="'+id+'"]');
  if(location.hash==='#saved'){
    const grid=root.querySelector('.grid');
    const before=new Map([...grid.querySelectorAll('[data-save]')].map(b=>[b.dataset.save,b.closest('.card').getBoundingClientRect()]));
    const gone=button?.closest('.card');
    if(gone&&!active&&!reduceMotion.matches) {
      const rect=gone.getBoundingClientRect();
      const ghost=gone.cloneNode(true);
      ghost.inert=true;
      Object.assign(ghost.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',pointerEvents:'none'});
      document.body.append(ghost);
      animateUI(ghost,[{opacity:1},{opacity:0,scale:'.92'}],170)?.finished.finally(()=>ghost.remove());
    }
    grid.innerHTML=cards(products.filter(p=>saved.includes(p.id)));
    for(const b of grid.querySelectorAll('[data-save]')) {
      const card=b.closest('.card'), rect=card.getBoundingClientRect(), prev=before.get(b.dataset.save);
      if(rect.top>innerHeight||rect.bottom<0)continue;
      if(!prev)enterView(card);
      else if(prev.x!==rect.x||prev.y!==rect.y)animateUI(card,[{translate:`${prev.x-rect.x}px ${prev.y-rect.y}px`},{translate:'0 0'}],260,55);
    }
  } else if(button) {
    button.setAttribute('aria-pressed',String(active));
    if(button.classList.contains('product-save'))button.innerHTML=favoriteLabel(active);
    else {
      button.classList.toggle('on',active);
      button.setAttribute('aria-label',(active?'取消收藏':'收藏')+products.find(p=>p.id===id).name);
    }
    bounce(button.querySelector('svg'));
  }
  if(notify)favoriteFeedback(id);
}
