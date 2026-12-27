const lastSearchKey = 'shopping-recent-searches';
function recentSearches() {
  try {
    const arr = JSON.parse(localStorage.getItem(lastSearchKey));
    if(Array.isArray(arr))return arr.filter(x=>typeof x==='string').slice(0,5);
  }catch{}
  return [];
}
function rememberSearch(term) {
  term=term.trim().slice(0,60);
  if(!term)return;
  try {localStorage.setItem(lastSearchKey, JSON.stringify([term,...recentSearches().filter(t=>t!==term)].slice(0,5)))}catch{}
}
function bindSearch(input,homePage=false) {
  const host=input.parentElement;
  const panel=document.createElement('div');
  panel.className='suggestions';panel.id='suggestions';panel.hidden=true;
  panel.setAttribute('role','listbox');
  panel.setAttribute('aria-label','搜索建议');
  host.append(panel);
  input.autocomplete='off';
  input.setAttribute('role','combobox');
  input.setAttribute('aria-controls',panel.id);
  input.setAttribute('aria-autocomplete','list');
  let selected=-1,choices=[];
  function fit(){
    const bottom=host.getBoundingClientRect().bottom;
    const vp=window.visualViewport;
    const available=(vp?vp.height+vp.offsetTop:innerHeight)-bottom-20;
    panel.style.maxHeight=Math.max(110,Math.min(available,390))+'px';
  }
  function dismiss(){
    window.visualViewport?.removeEventListener('resize',fit);
    panel.hidden=true;
    selected=-1;
    input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');
  }
  dismiss();
  function choose(option) {
    const term=option.dataset.term;
    dismiss();
    if(option.dataset.open){
      rememberSearch(input.value||term);
      location.hash='product/'+option.dataset.open;
    } else {
      input.value=term;
      rememberSearch(term);
      if(homePage)host.requestSubmit();
      else {query=term;refreshList();input.blur()}
    }
  }
  function show(){
    const term=input.value.trim();
    let html='';
    const tag=t=>`<button type="button" role="option" data-term="${guideEscape(t)}">${guideEscape(t)}</button>`;
    const group=(title,values)=>`<div class="suggest-title">${title}</div><div class="suggest-tags">${values.map(tag).join('')}</div>`;
    if(!term){
      const recent=recentSearches();
      if(recent.length)html+=group('最近搜索<button type="button" data-forget>清空记录</button>',recent);
      html+=group('热门商品',['蓝牙耳机','咖啡','抽纸','洗衣液','充电宝']);
      html+=group('常用分类',['数码电子','食品饮品','居家日用','个护洗护']);
    } else {
      const matches=matchingItems(term,homePage?defaultFilters():currentFilters());
      if(!matches.length){dismiss();return}
      html=matches.slice(0,5).map(p=>`<button type="button" class="suggest-product" role="option" data-open="${p.id}" data-term="${guideEscape(p.name)}">
        <img src="${p.img}" alt=""><span><strong>${guideEscape(p.name)}</strong><small>${guideEscape(p.spec)}</small></span>
        <span>${money(min(p))}<small>${hasQuotes(p)?'我的记录':'示例价'}</small></span></button>`).join('')
        +`<button type="button" class="all-hits" role="option" data-term="${guideEscape(term)}">查看全部 ${matches.length} 件商品 →</button>`;
    }
    panel.innerHTML=html;
    choices=[...panel.querySelectorAll('[role=option]')];
    choices.forEach((b,i)=>{b.id='choice-'+i;b.tabIndex=-1});
    selected=-1;
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded','true');
    if(panel.hidden){panel.hidden=false;enterView(panel)}
    fit();
    window.visualViewport?.addEventListener('resize',fit);
    panel.scrollTop=0;
  }
  input.onfocus=show;
  input.onclick=()=>{if(panel.hidden)show()};
  input.oninput=()=>{if(!homePage){query=input.value;refreshList()}show()};
  panel.onmousedown=e=>e.preventDefault();
  panel.onclick=e=>{
    if(e.target.hasAttribute('data-forget')){
      try{localStorage.removeItem(lastSearchKey)}catch{}
      show();
      return;
    }
    const b=e.target.closest('[role=option]');
    if(b)choose(b);
  };

  input.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'&&!panel.hidden){e.preventDefault();dismiss();return}
    if(e.key==='Enter'){
      if(!panel.hidden&&selected>=0){e.preventDefault();choose(choices[selected]);return}
      rememberSearch(input.value);dismiss();
      if(!homePage)input.blur();
    }
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    if(panel.hidden)show();
    if(panel.hidden)return;
    e.preventDefault();
    selected=(selected+(e.key==='ArrowDown'?1:selected<0?0:-1)+choices.length)%choices.length;
    choices.forEach((b,i)=>b.setAttribute('aria-selected',String(i===selected)));
    input.setAttribute('aria-activedescendant',choices[selected].id);
    choices[selected].scrollIntoView({block:'nearest'});
  };
  input.onblur=()=>setTimeout(()=>{if(!host.contains(document.activeElement))dismiss()},120);
  root.onpointerdown=e=>{if(!host.contains(e.target))dismiss()};
  root.querySelector('.catalog-results')?.addEventListener('wheel',dismiss,{passive:true});
}

const defaultFilters=()=>({category:'全部',subgroup:'全部',band:'全部',order:'默认'});
const currentFilters=()=>({category,subgroup,band,order});
function matchingItems(text,filters) {
  const terms=text.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const {category,subgroup,band}=filters;
  return browseOrder.filter(p=>{
    if(category!=='全部'&&p.category!==category)return false;
    if(subgroup!=='全部'&&p.subgroup!==subgroup)return false;
    if(band!=='全部'){
      const low=min(p);
      if(band==='100 元以下'&&low>=100||band==='100–499 元'&&(low<100||low>=500)||band==='500 元及以上'&&low<500)return false;
    }
    return terms.every(t=>searchText(p).includes(t));
  });
}
function filtersHTML(f) {
  const groups=[...(catalogSections.get(f.category)?.keys()||[])];
  return filterRow('商品大类','category',['全部',...catalogSections.keys()],f.category)
    +(groups.length?filterRow('细分品类','subgroup',['全部',...groups],f.subgroup):'')
    +filterRow('最低报价','band',['全部','100 元以下','100–499 元','500 元及以上'],f.band)
    +filterRow('排序','order',['默认','价格升序','价格降序'],f.order);
}
function compare(){
  const groupCount=[...catalogSections.values()].reduce((n,m)=>n+m.size,0);
  return sub('我的比价清单',catalogSections.size+' 个大类 · '+groupCount+' 个细分品类 · '+products.length+' 件商品')
    +`<div class="search">${icon('search')}<input type="search" id="search" aria-label="搜索商品" placeholder="搜索商品、品牌、型号或规格"></div>
      <div class="catalog-layout">
        <section class="panel catalog-filters"><h2>筛选商品</h2>
          <button id="filter-toggle" aria-haspopup="dialog" aria-controls="sheet" aria-expanded="false">筛选与排序</button>
          <div id="filter-options">${filtersHTML(currentFilters())}</div>
        </section>
        <section class="catalog-results" tabindex="0" aria-label="商品列表">
          <div class="result-head"><p id="matches" class="note" role="status"></p><button class="chip" data-reset>清除条件</button></div>
          <div id="applied" aria-label="已选条件"></div><div id="items" class="grid"></div>
          <form id="pager" aria-label="商品翻页"></form>
        </section>
      </div>
      <dialog id="sheet" aria-labelledby="sheet-title">
        <div class="sheet-head"><h2 id="sheet-title">筛选与排序</h2><button data-dismiss aria-label="关闭筛选">×</button></div>
        <div class="sheet-body"></div>
        <div class="sheet-actions"><button data-restart>重置</button><button data-apply></button></div>
      </dialog>`;
}
function updateTags() {
  const tags=Object.entries(currentFilters()).filter(([k,v])=>v!==defaultFilters()[k]);
  const panel=root.querySelector('#applied');
  panel.innerHTML=tags.map(([key,value])=>`<button data-filter="${key}" data-value="${defaultFilters()[key]}" aria-label="移除${value}">${value} <span>×</span></button>`).join('');
  root.querySelector('#filter-toggle').textContent='筛选与排序'+(tags.length?' · 已选 '+tags.length+' 项':'');
}
function refreshList() {
  pageNumber=1;
  results(true);
}
function applyFilters(f) {
  ({category,subgroup,band,order}=f);
  const options=root.querySelector('#filter-options');
  const focused=options.contains(document.activeElement)?document.activeElement:null;
  if(options.querySelector('[data-filter="category"].on')?.dataset.value!==f.category){
    options.innerHTML=filtersHTML(f);
  }else{
    for(const b of options.querySelectorAll('[data-filter]')){
      const on=f[b.dataset.filter]===b.dataset.value;
      b.classList.toggle('on',on);
      b.setAttribute('aria-pressed',String(on));
    }
  }
  if(focused)options.querySelector('[data-filter="'+focused.dataset.filter+'"].on')?.focus({preventScroll:true});
  refreshList();
}
function setFilter(f,key,val) {
  if(key==='category')f.subgroup='全部';
  f[key]=val;
}
function openFilters() {
  const sheet=root.querySelector('#sheet'), body=sheet.querySelector('.sheet-body');
  const toggle=root.querySelector('#filter-toggle');
  let draft=currentFilters();
  const draw=()=>{
    body.innerHTML=filtersHTML(draft);
    sheet.querySelector('[data-apply]').textContent='查看 '+matchingItems(query,draft).length+' 件商品';
  };
  const close=()=>{
    if(!sheet.open||sheet.classList.contains('closing'))return;
    sheet.classList.add('closing');
    const exit=animateUI(sheet,[{translate:'0 0'},{translate:'0 100%'}],200);
    const finish=()=>{sheet.close();sheet.classList.remove('closing');toggle.setAttribute('aria-expanded','false');body.replaceChildren()};
    if(exit)exit.finished.then(finish,finish);else finish();
  };
  sheet.oncancel=e=>{e.preventDefault();close()};
  sheet.onclick=e=>{
    e.stopPropagation();
    const b=e.target.closest('button');
    if(b?.dataset.filter){
      setFilter(draft,b.dataset.filter,b.dataset.value);
      draw();
      body.querySelector('[data-filter="'+b.dataset.filter+'"].on')?.focus({preventScroll:true});
    }else if(b?.hasAttribute('data-restart')){draft=defaultFilters();draw();body.scrollTop=0}
    else if(b?.hasAttribute('data-apply')){applyFilters(draft);close()}
    else if(b?.hasAttribute('data-dismiss')||e.target===sheet&&e.clientY<sheet.getBoundingClientRect().top)close();
  };
  draw();
  sheet.showModal();body.scrollTop=0;
  const compact=matchMedia('(max-width:850px)');
  compact.onchange=()=>{if(!compact.matches)close()};
  sheet.onclose=()=>{compact.onchange=null};
  toggle.setAttribute('aria-expanded','true');
  animateUI(sheet,[{translate:'0 100%'},{translate:'0 0'}],320);
}
function animateProducts(list) {
  if(reduceMotion.matches)return;
  const rect=list.getBoundingClientRect();
  let i=0;
  for(const card of list.querySelectorAll('.card')) {
    const box=card.getBoundingClientRect();
    if(box.bottom<=rect.top||box.top>=rect.bottom)continue;
    animateUI(card,[{opacity:.18,translate:'0 10px'},{opacity:1,translate:'0 0'}],215,Math.min(i++,6)*12);
  }
}

// Keep only the previously visible tiles for the brief outgoing fade.
// The new grid and its controls stay interactive throughout.
function fadeVisibleProducts(list) {
  document.querySelector('.outgoing-products')?.remove();
  if(reduceMotion.matches||!list.animate)return;
  const rect=list.getBoundingClientRect();
  const visible=[...list.querySelectorAll('.card')].map(card=>[card,card.getBoundingClientRect()])
    .filter(([,r])=>r.bottom>rect.top&&r.top<rect.bottom);
  if(!visible.length)return;
  const layer=document.createElement('div');
  layer.className='outgoing-products';
  layer.inert=true;
  Object.assign(layer.style,{position:'fixed',overflow:'hidden',pointerEvents:'none',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
  for(const [card,r] of visible){
    Object.assign(card.style,{position:'absolute',left:(r.x-rect.x)+'px',top:(r.y-rect.y)+'px',width:r.width+'px',height:r.height+'px'});
    card.querySelector('[data-save]')?.removeAttribute('data-save');
    layer.append(card);
  }
  document.body.append(layer);
  const cleanup=()=>layer.remove();
  animateUI(layer,[{opacity:.62},{opacity:0}],110).finished.then(cleanup,cleanup);
}
