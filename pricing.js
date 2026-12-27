function readQuantity(p) {
  if(!['食品饮品','居家日用','个护洗护','宠物用品'].includes(p.category))return null;
  if(['餐盘','收纳','床品','猫玩具','宠物日用'].includes(p.subgroup))return null;
  if(p.subgroup==='家用耗材'&&!/洗洁精/.test(p.name+p.spec))return null;
  const text=(p.name+' '+p.spec).normalize('NFKC').toLowerCase()
    .replace(/(\d)\.\s+(?=\d)/g,'$1.').replace(/(\d),(?=\d{3}\b)/g,'$1');
  const matches=[...text.matchAll(/(\d+(?:\.\d+)?)\s*(公斤|千克|kg|毫升|ml|克|g|升|l|抽|张|片|节)(?![a-wyz])/g)];
  if(matches.length!==1||/\d,\d|\d\s*-\s*\d/.test(text)||/[+~赠送]|适用体重|承重|整套|任选|组合装/.test(text))return null;
  const [match]=matches;
  const size=match[2];
  if(['张','片','节'].includes(size)&&p.subgroup!=='纸巾湿巾')return null;
  let rest=text.slice(match.index+match[0].length).trim();
  let count=1;
  // Read each explicit multiplier, e.g. 120抽 × 3包 × 8串.
  for(let i=0;i<3;i++){
    const part=rest.match(/^[×*x]\s*(\d+)(?![\d.])\s*(?:入组|入|组|条|袋|瓶|箱|罐|包|盒|片|卷|串|枚|支|件|个|泡)?/);
    if(!part)break;
    rest=rest.slice(part[0].length).trim();
    count*=Number(part[1]);
  }
  const other=text.slice(0,match.index)+' '+rest;
  if(/(\d\s*[x×*]|[x×*]\s*\d|\d+\s*(入|组|条|袋|瓶|箱|罐|包|盒|片|卷|串|枚|支|件|个)|\d\s*[-/]\s*$)/.test(other))return null;
  const factor=['公斤','千克','kg','升','l'].includes(size)?1000:1;
  const qty=Number(match[1])*factor*count;
  const unit=/升|l/.test(size)?'ml':/g|克|公斤/.test(size)?'g':size;
  return qty>0&&Number.isFinite(qty)?{qty:Math.round(qty*1000)/1000,unit}:null;
}
function unitLabel(cents,q) {
  if(!q||!Number.isFinite(cents))return '';
  const base=q.unit==='件'?1:100;
  const amount=cents*base/(q.qty*100);
  return (amount>0&&amount<.01?'不足 ¥0.01':'¥'+amount.toFixed(2))+' / '+base+' '+q.unit;
}
function unitTool(p,minimum) {
  const q=readQuantity(p);
  const options=['g','ml','抽','张','片','节','件'].map(u=>`<option ${q?.unit===u?'selected':''}>${u}</option>`).join('');
  return `<details class="unit-tool">
    <summary>换算单位价格</summary>
    <p class="note">按整套商品的总量和总价换算。1 kg = 1000 g，1 L = 1000 ml。组合装请先核对件数。</p>
    <form id="units">
      <label>总价（元）<input name="cost" type="number" min="0" step="0.01" inputmode="decimal" value="${minimum/100}"></label>
      <label>总量<input name="qty" type="number" min="0" step="any" inputmode="decimal" placeholder="如 500" value="${q?.qty??''}"></label>
      <label>单位<select name="unit">${options}</select></label>
    </form>
    <output for="units">${q?unitLabel(minimum,q):'输入总量即可换算'}</output>
  </details>`;
}
function updateUnitTool(form) {
  const {cost,qty,unit}=form.elements;
  const valid=cost.valueAsNumber>=0 && qty.valueAsNumber>0 && cost.validity.valid;
  form.nextElementSibling.textContent=valid?unitLabel(Math.round(cost.valueAsNumber*100),{qty:qty.valueAsNumber,unit:unit.value}):'请填写有效总价和大于 0 的总量';
}
function rankOffers(p,trial) {
  const amounts=prices(p);
  return comparisonShops.map((shop,i)=>{
    const base=amounts[i]==null?null:Math.round(amounts[i]*100);
    const discount=trial?.id===shop.id?trial.cents:0;
    return {shop,base,discount,cents:base==null?null:base-discount};
  }).sort((a,b)=>(a.cents??Infinity)-(b.cents??Infinity));
}
function offerList(p,offers,trial) {
  const keyword=encodeURIComponent(p.source?p.name:p.name+' '+p.spec);
  const cents=offers[0].cents;
  const winners=offers.filter(o=>o.cents===cents);
  const tied=winners.length>1;
  const q=readQuantity(p);
  const rows=offers.map(({shop,cents:value,discount})=>{
    const win=value===cents;
    const url=shop.search?shop.search+keyword:shop.url;
    const delta=win?(tied?'并列最低':'最低价'):value==null?'':'贵 '+money((value-cents)/100);
    return `<div class="row${win?' best':''}" data-shop="${shop.id}">
      ${appIcon(shop)}<strong>${shop.name}${discount?'<small>试减 '+money(discount/100)+'</small>':''}</strong>
      ${value==null?'<span class="muted">未记录</span>':`<span class="difference">${delta}</span><b class="price">${money(value/100)}</b>`}
      <a href="${url}" target="_blank" rel="noopener" aria-label="前往${shop.name}">去平台</a>
    </div>`;
  }).join('');
  return `<div class="price-heading"><h2>平台比价</h2><span>${trial?'优惠试算 · ':''}${hasQuotes(p)?'我的记录':'示例报价'}</span></div>
    <div class="lowest" role="status" aria-atomic="true">
      <div><span>${tied?'并列最低价':offers[0].shop.name+'最低'}</span>
        <b>${money(cents/100)}</b>${q?`<small>${unitLabel(cents,q)} · 总量 ${q.qty} ${q.unit}</small>`:''}</div>
      <div>${tied?`<b>${winners.length} 家同价</b>`:`比次低价省<b>${money((offers[1].cents-cents)/100)}</b>`}</div>
    </div><div class="ranking">${rows}</div>`;
}
function trialForm(p) {
  const options=comparisonShops.map((s,i)=>prices(p)[i]==null?'':`<option value="${s.id}" ${s.id==='dewu'?'selected':''}>${s.name}</option>`).join('');
  return `<form id="trial">
    <label>在<select name="shop" aria-label="试算平台">${options}</select></label>
    <label>减<input name="discount" aria-label="优惠金额" type="number" step="0.01" min="0.01" inputmode="decimal" required value="${Math.min(2,min(p))}">元</label>
    <button>试算优惠</button>
    <small>仅模拟优惠，不会修改记录或领取优惠券。</small>
  </form>`;
}
function detail(p) {
  const active=saved.includes(p.id), offers=rankOffers(p);
  return `<a class="crumb" href="#compare">‹ 返回比价清单</a>
    <div class="detail" data-id="${p.id}">
      <section class="panel product-info">
        <button class="productimg" data-zoom aria-label="放大商品图片">${productPicture(p)}<span class="magnifier">${icon('search')}</span></button>
        <div class="item-copy">
          <small class="muted">${p.category} / ${p.subgroup}</small>
          <div class="product-title"><h1>${p.name}</h1>
            <button class="product-save" data-save="${p.id}" aria-pressed="${active}">${favoriteLabel(active)}</button>
          </div>
          <p class="product-spec">${p.spec}</p>
        </div>
        ${photoNote(p)}
        ${trialForm(p)}
      </section>
      <section class="panel price-panel">
        <div id="offers">${offerList(p,offers)}</div>
        ${quoteForm(p)}
        ${unitTool(p,offers[0].cents)}
      </section>
    </div>`;
}
function showPrices(p,trial) {
  const panel=root.querySelector('#offers');
  const positions=new Map([...panel.querySelectorAll('[data-shop]')].map(row=>[row.dataset.shop,row.getBoundingClientRect().top-panel.getBoundingClientRect().top]));
  const offers=rankOffers(p,trial);
  panel.innerHTML=offerList(p,offers,trial);
  const form=root.querySelector('#trial');
  form.classList.toggle('applied',!!trial);
  form.querySelector('button').textContent=trial?'撤销试算':'试算优惠';
  form.elements.shop.disabled=form.elements.discount.disabled=!!trial;
  form.querySelector('small').textContent=trial?'试算结果仅在当前页面有效，不计入实际到手价。':'仅模拟优惠，不会修改记录或领取优惠券。';
  const units=root.querySelector('#units');
  units.elements.cost.value=offers[0].cents/100;
  updateUnitTool(units);
  const rows=panel.querySelectorAll('[data-shop]');
  let biggest=0,front;
  for(const row of rows) {
    const distance=positions.get(row.dataset.shop)-(row.getBoundingClientRect().top-panel.getBoundingClientRect().top);
    if(Math.abs(distance)>biggest){biggest=Math.abs(distance);front=row}
    if(distance)animateUI(row,[{transform:`translateY(${distance}px)`},{transform:'translateY(0)'}],400);
  }
  if(front)front.style.zIndex=2;
  animateUI(rows[0],[{backgroundColor:'#b9edf5'},{backgroundColor:'#fff'}],610);
  enterView(panel.querySelector('.lowest'));
}
function tryDiscount(f) {
  const p=products.find(p=>p.id===f.closest('.detail').dataset.id);
  if(f.classList.contains('applied'))return showPrices(p);
  const id=f.elements.shop.value,input=f.elements.discount;
  const cents=Math.round(input.valueAsNumber*100);
  const offer=rankOffers(p).find(o=>o.shop.id===id);
  if(cents>offer.base){
    input.setCustomValidity('优惠金额不能超过该平台报价 '+money(offer.base/100));
    input.reportValidity();
    return;
  }
  showPrices(p,{id,cents});
}
function savePrices(id,values) {
  if(values)quotes[id]=values;else delete quotes[id];
  try {localStorage.setItem('shopping-prices',JSON.stringify(quotes))}catch{}
  const p=products.find(item=>item.id===id);
  root.querySelector('.quoteform').outerHTML=quoteForm(p);
  root.querySelector('#trial').outerHTML=trialForm(p);
  showPrices(p);
  const panel=root.querySelector('.price-panel');
  if(panel.getBoundingClientRect().top<0)panel.scrollIntoView({block:'start',behavior:reduceMotion.matches?'instant':'smooth'});
}
