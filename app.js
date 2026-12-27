// Mix categories on the first page while keeping each subgroup in catalog order.
function interleave(lists) {
  const merged = [];
  const length = Math.max(...lists.map(list => list.length));
  for (let i=0; i<length; i++) {
    for (const list of lists) if (i < list.length) merged.push(list[i]);
  }
  return merged;
}
const catalogSections = new Map();
for (const product of products) {
  if (!catalogSections.has(product.category)) catalogSections.set(product.category, new Map());
  const section = catalogSections.get(product.category);
  if (!section.has(product.subgroup)) section.set(product.subgroup, []);
  section.get(product.subgroup).push(product);
}
const browseOrder = interleave([...catalogSections.values()].map(section => {
  // Surface everyday subgroups alongside familiar products on the first page.
  const groups = [...section.values()];
  const everyday = groups.filter(group => group.every(p => p.source));
  const other = groups.filter(group => !everyday.includes(group));
  const linked = interleave([...everyday, ...other].map(group => group.filter(p => p.source)));
  return interleave([interleave(other.map(group => group.filter(p => !p.source))), linked]);
}));
const root=document.querySelector('#app');
const shapes={cart:'<path d="M2 3h3l3 12h11l3-9H6M9 19h.01M18 19h.01"/><circle cx="9" cy="19" r="1"/><circle cx="18" cy="19" r="1"/>',bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',ticket:'<path d="M3 6h18v4a2 2 0 000 4v4H3v-4a2 2 0 000-4zM15 7v2m0 3v1m0 3v1"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>'};
const icon=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">'+shapes[k]+'</svg>';
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
const appIcon=p=>'<img class="appicon" src="'+p.img+'" alt="">';
const money=n=>'¥'+Number(n).toFixed(2).replace(/\.00$/,'');
let saved=[];try{saved=JSON.parse(localStorage.getItem('shopping-favorites')||'[]');if(!Array.isArray(saved))saved=[]}catch{}
let query='',category='全部',band='全部',order='默认';
let subgroup='全部', pageNumber=1;
const perPage=24;
let quotes={};
try { quotes=JSON.parse(localStorage.getItem('shopping-prices')||'{}')||{} } catch {}
// Keep the stored price order stable, independent of the coupon directory.
const comparisonShops = ['taobao','jd','pdd','dewu'].map(id => dealPlatforms.find(shop => shop.id === id));
function hasQuotes(p) {
  const values = quotes[p.id];
  return Array.isArray(values) && (values.length === 3 || values.length === comparisonShops.length)
    && values.every(n => Number.isFinite(n) && n >= 0);
}
const prices=p=>hasQuotes(p)?quotes[p.id]:p.prices;
const min=p=>Math.min(...prices(p));
function quoteForm(p) {
  const recorded = hasQuotes(p) ? prices(p) : [];
  const fields = comparisonShops.map((shop,i) => `<label>${shop.name}（元）
    <input name="p${i}" type="number" inputmode="decimal" min="0" max="99999999" step="0.01"
      ${shop.id==='dewu'?'placeholder="选填"':'required'} value="${recorded[i] ?? ''}"></label>`).join('');
  return `<details class="quoteform"><summary>记录我的实际到手价</summary>
    <p class="note">请填写同一规格含运费、扣除优惠后的金额。得物价格可留空，未记录的平台不参与排序。</p>
    <form data-product="${p.id}">${fields}<button class="blue">保存并比价</button></form>
    ${hasQuotes(p)?'<button class="chip" data-clear="'+p.id+'">恢复示例报价</button>':''}
  </details>`;
}
root.addEventListener('submit',e=>{
  const f=e.target;
  if (f.id==='trial'||f.id==='units'){
    e.preventDefault();
    if(f.id==='trial')tryDiscount(f);else updateUnitTool(f);
    return;
  }
  if (f.id === 'pager') {
    e.preventDefault();
    const input = f.elements.page;
    const value = input.value.trim().normalize('NFKC');
    const target = Number(value);
    const limit = Number(f.dataset.pages);
    if (!/^[0-9]+$/.test(value) || target < 1 || target > limit) {
      input.setCustomValidity('请输入 1 到 ' + limit + ' 之间的整数页码');
      input.reportValidity();
      input.select();
      return;
    }
    goToPage(target);
    return;
  }
  if (f.id === 'home-search') {
    e.preventDefault();
    query = f.elements.keyword.value.trim();
    rememberSearch(query);
    category = subgroup = band = '全部';
    order = '默认';
    pageNumber = 1;
    location.hash = 'compare';
    return;
  }
  if(!f.dataset.product)return;e.preventDefault();
  const values = comparisonShops.map((_,i) => f.elements['p'+i].valueAsNumber);
  if (Number.isNaN(values.at(-1))) values.pop();
  savePrices(f.dataset.product,values);
});
const saveBtn=p=>'<button data-save="'+p.id+'" aria-pressed="'+saved.includes(p.id)+'" aria-label="'+(saved.includes(p.id)?'取消收藏':'收藏')+p.name+'" class="save '+(saved.includes(p.id)?'on':'')+'">'+icon('bookmark')+'</button>';
function usesReferencePhoto(p) {
  if (p.source) return false;
  return referencePhotos.has(p.id) || householdOfficeReferenceIds.has(p.id) || p.category === '厨房烹饪' || p.category === '宠物用品' || (p.category === '运动户外' && p.subgroup !== '球拍');
}
function productPicture(p) {
  if (p.img) {
    const alt = p.category === '图书阅读' ? '《'+p.name+'》封面' : p.name + (p.category === '食品饮品' ? '包装图' : '');
    const image = '<img loading="lazy" src="'+p.img+'" alt="'+alt+'">';
    if (usesReferencePhoto(p)) return '<div class="group-picture">'+image+'<small>同类实物参考</small></div>';
    return image;
  }
  const art = groupPhotos[p.subgroup];
  return '<div class="group-picture">'+(art ? '<img loading="lazy" src="'+art+'" alt="">' : '<span aria-hidden="true">'+p.symbol+'</span>')+'<small>'+p.subgroup+' · 品类示意</small></div>';
}
function cardPrice(p) {
  const offers = prices(p).map((value, i) => ({cents: Math.round(value * 100), shop: comparisonShops[i].name}));
  offers.sort((a, b) => a.cents - b.cents);
  const lowest = offers.filter(offer => offer.cents === offers[0].cents);
  const gap = lowest.length > 1 ? lowest.length + ' 家并列最低价'
    : '比次低价低 ' + money((offers[1].cents - offers[0].cents) / 100);
  return `<div class="card-price"><small>${hasQuotes(p) ? '我的记录 · 最低价' : '示例最低价'}</small>
    <div class="offer-line"><b class="price">${money(offers[0].cents / 100)}</b><span>${lowest.map(o=>o.shop).join('、')}</span></div>
    <small class="price-gap">${gap}</small><small class="card-cta">查看四个平台报价 →</small></div>`;
}
function cards(items) {
  if (!items.length) return '<div class="panel empty">这里暂时没有商品。<a class="link" href="#compare">浏览商品清单</a></div>';
  return items.map(p => `<article class="card"><a href="#product/${p.id}"><div class="pic" data-category="${p.category}">${productPicture(p)}</div><div class="cardbody"><small class="muted">${p.category} / ${p.subgroup}</small><h3>${p.name}</h3><small class="muted">${p.spec}</small>${cardPrice(p)}</div></a>${saveBtn(p)}</article>`).join('');
}
function platforms(){return '<div class="platforms">'+dealPlatforms.map(p=>'<a class="platform" href="#deal/'+p.id+'">'+appIcon(p)+'<div><strong>'+p.name+'</strong><span class="coupon-types">'+p.label.split(' · ').map(type=>'<small>'+type+'</small>').join('')+'</span></div><i aria-hidden="true">›</i></a>').join('')+'</div>'}
const head=(title,url,label)=>'<div class="sectionhead"><h2>'+title+'</h2>'+(url?'<a href="#'+url+'">'+label+'</a>':'')+'</div>';
const sub=(title,desc)=>'<div class="subhead"><h1>'+title+'</h1><p>'+desc+'</p></div>';
const cartLanes = [
  {side: 'left', loads: [
    ['produce', '水果和蔬菜'], ['tech', '手机、相机和电脑'], ['fashion', '衣物和鞋子']
  ]},
  {side: 'right', loads: [
    ['jd-taobao', '京东和淘宝'], ['alibaba-pdd', '阿里巴巴和拼多多'], ['meituan-shangou', '美团和淘宝闪购']
  ]}
];

// Reattach the same images on each visit so only the animation restarts.
const cartElements = cartLanes.map(({side, loads}) => {
  const lane = document.createElement('div');
  lane.className = 'cart-lane lane-' + side;
  loads.forEach(([asset, cargo], index) => {
    const image = new Image(512, 512);
    image.className = 'rolling-cart';
    image.alt = '装有' + cargo + '的购物车';
    image.fetchPriority = index === 0 ? 'high' : 'auto';
    image.onload = () => image.classList.add('ready');
    image.addEventListener('error', () => {
      image.src = 'assets/carts/' + asset + '.png';
    }, {once: true});
    image.src = 'assets/carts/' + asset + '.v1.webp';
    lane.append(image);
  });
  return lane;
});
function home() {
  return `
    <section class="hero" aria-labelledby="home-title">
      <div class="hero-copy">
        <h1 id="home-title">性价比购物管家</h1>
        <p><span>同款商品跨平台比价，</span><span>购物外卖优惠一处找齐。</span></p>
        <form id="home-search" role="search">
          ${icon('search')}<input name="keyword" maxlength="90" aria-label="搜索比价商品" type="search" placeholder="搜索商品、品牌或型号"><button>搜索</button>
        </form>
      </div>
      <div class="cart-scene"></div>
      <div class="actions">
        <a class="btn primary" href="#compare">${icon('cart')}商品比价</a>
        <a class="btn" href="#deals">${icon('ticket')}优惠中心</a>
      </div>
    </section>`;
}
function filterRow(name,key,values,current){return '<div class="filters" role="group" aria-label="'+name+'"><strong>'+name+'</strong>'+values.map(v=>'<button class="chip '+(v===current?'on':'')+'" aria-pressed="'+(v===current)+'" data-filter="'+key+'" data-value="'+v+'">'+v+'</button>').join('')+'</div>'}
// Match common shopping terms and the regional wording used on packaging.
const equivalents = [
  ['泡面', '方便面', '速食面', '杯面', '碗面'],
  ['洗衣液', '洗衣精'], ['洗手液', '洗手乳'], ['洗洁精', '洗碗精'],
  ['卫生纸', '厕纸', '卷纸', '卷筒纸'], ['抽纸', '抽取式纸巾', '盒装纸巾'],
  ['洗面奶', '洁面乳'], ['湿巾', '湿纸巾'], ['饭盒', '便当盒'],
  ['充电宝', '移动电源', '行动电源'], ['充电头', '充电器'],
  ['保温杯', '保温瓶'], ['雨伞', '折叠伞', '自动伞', '长柄伞'],
  ['电锅', '电饭锅', '电饭煲'], ['电热水壶', '烧水壶', '快煮壶'], ['毛绒玩具', '毛绒玩偶', '布偶']
];
const searchIndex = new Map();
function searchText(p) {
  if (!searchIndex.has(p.id)) {
    const text = [p.name, p.spec, p.category, p.subgroup].join(' ').toLowerCase();
    const aliases = equivalents.filter(words => words.some(word => text.includes(word)));
    if (/\b(apple|iphone|ipad|macbook|airpods)\b/.test(text)) aliases.push(['苹果']);
    searchIndex.set(p.id, [text, ...aliases.flat()].join(' '));
  }
  return searchIndex.get(p.id);
}
function goToPage(target) {
  pageNumber = target;
  results(true);
  const list = document.querySelector('.catalog-results');
  list.scrollTop = 0;
  list.focus({preventScroll:true});
}
function results(changed=false) {
  const items = matchingItems(query,currentFilters());
  const list = root.querySelector('.catalog-results');
  if(changed){
    fadeVisibleProducts(list);
    list.scrollTop=0;
  }
  updateTags();
  if (order !== '默认') items.sort((a,b) => (min(a)-min(b)) * (order === '价格升序' ? 1 : -1));
  const pages = Math.max(1,Math.ceil(items.length/perPage));
  pageNumber = Math.min(pageNumber,pages);
  const offset = (pageNumber-1)*perPage;
  document.querySelector('.result-head [data-reset]').hidden = !(query.trim() || category !== '全部' || subgroup !== '全部' || band !== '全部' || order !== '默认');
  document.querySelector('#matches').textContent = '找到 '+items.length+' 件商品';
  document.querySelector('#items').innerHTML = items.length ? cards(items.slice(offset,offset+perPage)) : '<div class="panel empty">没有匹配的商品。<button data-reset class="chip">重置搜索和筛选</button></div>';
  if(changed){
    animateProducts(list);
    enterView(list.querySelector('#matches'));
  }
  const pager = document.querySelector('#pager');
  pager.dataset.pages = pages;
  pager.innerHTML = pages > 1 ? `
    <button type="button" data-page="-1" ${pageNumber===1?'disabled':''}>上一页</button>
    <div class="page-jump">
      <input name="page" type="text" inputmode="numeric" enterkeyhint="go" autocomplete="off" aria-label="跳转页码" aria-describedby="page-status">
      <button type="submit">跳转</button>
    </div>
    <button type="button" data-page="1" ${pageNumber===pages?'disabled':''}>下一页</button>
    <span id="page-status" role="status">第 ${pageNumber} / ${pages} 页</span>` : '';
  if (pages > 1) pager.elements.page.oninput = e => e.target.setCustomValidity('');
}
function sourceLink(p) {
  if (!p.source) return '';
  return '<a class="catalog-source" href="' + p.source + '" target="_blank" rel="noopener">商品资料与图片来源 · PChome 24h 购物</a>';
}
function photoNote(p) {
  return p.source?sourceLink(p):photographedIds.has(p.id)?'<small class="model-photo-note">'+(p.category==='个护洗护'?'商品包装参考图，容量和件数以所选规格为准':p.category==='食品饮品'?'包装参考图，购买时请核对口味、净含量和件数':p.category==='图书阅读'?'封面供版本识别，购书时请核对出版社与版次':usesReferencePhoto(p)?'同类实物参考，尺寸、材质与套装以所选规格为准':p.subgroup==='桌游'?'游戏包装参考图，语言版本以所选商品为准':'型号参考图，配色与配件以所选规格为准')+'</small>':'';
}
function favoriteLabel(active) {
  return (active ? '已收藏' : '收藏商品') + icon('bookmark');
}
function deals(platform) {
  if (!platform) return '<section class="coupon-directory">'+sub('平台优惠中心','选择平台，查看领券步骤和使用方式。')+platforms()+'</section>';
  return '<a href="#deals" class="crumb">‹ 全部平台</a><div class="platform panel guide-intro">'+appIcon(platform)+
    '<div><h1>'+platform.name+'优惠指南</h1></div></div>'+
    '<coupon-guides shop="'+platform.id+'"></coupon-guides>';
}
function render(){let [page,id]=(location.hash.slice(1)||'home').split('/');
  if(page==='deal' && id==='shangou'){
    id='dewu';
    history.replaceState(history.state,'','#deal/dewu');
  }
  let p=products.find(x=>x.id===id),s=dealPlatforms.find(x=>x.id===id);document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+({product:'compare',deal:'deals'}[page]||page)));document.querySelector('#count').textContent=saved.length;
let content=page==='compare'?compare():page==='product'&&p?detail(p):page==='deals'||page==='deal'&&s?deals(page==='deal'?s:null):page==='saved'?sub('我的收藏','保存在当前浏览器中的比价商品。')+'<div class="grid">'+cards(products.filter(p=>saved.includes(p.id)))+'</div>':null;
  root.onpointerdown=null;
  root.innerHTML = content === null ? home() : '<div class="wrap">' + content + '</div>';
  document.querySelector('.saved').classList.toggle('current',page==='saved');
  if(content===null){
    mountHero(root.querySelector('.hero'));
    bindSearch(root.querySelector('#home-search input'),true);
  }
  if(page==='compare'){
    const input=root.querySelector('#search');
    input.value=query;
    bindSearch(input);
    root.querySelector('#filter-toggle').onclick=openFilters;
    results();
  }
  enterView(root.firstElementChild);
}
root.addEventListener('input',e=>{
  if(e.target.form?.id==='units')updateUnitTool(e.target.form);
  if(e.target.form?.id==='trial')e.target.form.elements.discount.setCustomValidity('');
});
root.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b){
    if(e.target.closest('#items .card a'))rememberSearch(query);
    return;
  }
  if(b.dataset.page)goToPage(pageNumber+Number(b.dataset.page));
  else if(b.dataset.clear)savePrices(b.dataset.clear);
  else if(b.hasAttribute('data-reset')){
    query='';
    root.querySelector('#search').value='';
    applyFilters(defaultFilters());
  }else if(b.dataset.filter){
    const f=currentFilters();
    setFilter(f,b.dataset.filter,b.dataset.value);
    applyFilters(f);
  }else if(b.dataset.save)toggleFavorite(b.dataset.save);
  else if(b.hasAttribute('data-zoom'))openPhoto(b.querySelector('img,canvas'));
});
window.addEventListener('pageshow', event => {
  if (event.persisted && root.querySelector('.cart-scene')) render();
});
let previousListTop = 0;
window.addEventListener('hashchange', event => {
  document.querySelectorAll('dialog[open]').forEach(el=>el.close());
  const from = new URL(event.oldURL).hash;
  const to = location.hash;
  if (from === '#compare' && to.startsWith('#product/')) {
    previousListTop = root.querySelector('.catalog-results')?.scrollTop || 0;
  } else if (!from.startsWith('#product/')) {
    previousListTop = 0;
  }
  render();
  if (to === '#compare' && from.startsWith('#product/')) {
    root.querySelector('.catalog-results').scrollTop = previousListTop;
  }
  window.scrollTo(0, 0);
});
render();
