const dewuShop = {id:'dewu', name:'得物', label:'潮流好物 · 购物优惠券', img:'assets/dewu.jpg', url:'https://www.dewu.com/'};
const dealPlatforms = [...shops, dewuShop];
const guideRecipes = {
  taobao: [
    ['商品优惠券','选好商品|在详情页选定颜色、尺码或容量。','查看优惠|点开价格旁的优惠明细，领取适用于该规格的商品券。','核对到手价|进入结算页，确认选中的优惠和运费。'],
    ['店铺满减券','进入店铺|从商品页进入卖家店铺。','领取店铺券|打开店铺领券区，查看订单门槛和有效期。','选择适用商品|从券的使用入口查看参与活动的商品。','检查抵扣|结算时确认店铺券已计入优惠明细。']
  ],
  jd: [
    ['领券中心','找到领券入口|在京东 App 搜索“领券中心”。','选择品类券|在目标品类下查看满减门槛，再领取。','查看可用商品|从已领优惠券进入可用商品列表，核对型号。'],
    ['商品页领券','选定商品规格|在详情页选择要购买的版本。','展开优惠|查看商品券、店铺券及账号可领的新客权益。','查看订单优惠|在结算页确认本单实际可用的券和运费。']
  ],
  pdd: [
    ['商品专享券','打开商品页|选定要对比的商品和规格。','领取商品券|在优惠说明中领取本商品可用的券。','比较实付|核对件数、净含量以及拼单条件。'],
    ['店铺优惠券','进入店铺|打开卖家主页，找到优惠区。','核对门槛|查看参与满减的商品和最低消费金额。','使用优惠券|在提交订单前确认店铺券抵扣。']
  ],
  meituan: [
    ['外卖红包','选择地址|打开美团外卖，确认收货地址。','查看红包|在外卖频道查看红包入口，领取适用的红包。','查看适用门店|从已领红包点“去使用”，选择可用商家。','核对实付|将打包费和配送费计入总价后再确认。'],
    ['商家代金券','打开门店|进入准备点餐的门店。','查看店内活动|在优惠栏核对代金券的门槛和适用菜品。','核对优惠|在结算页查看本单实际抵扣金额。']
  ],
  dewu: [
    ['买球鞋前查优惠','选好鞋款和尺码|在得物 App 搜索鞋款或货号，选定配色和尺码。','查看可领优惠|如果商品页显示领券入口，点开查看适用范围、使用门槛和有效期。','核对到手价|进入结算页，确认优惠已抵扣，再比较含运费的实付金额。'],
    ['用活动券挑商品','查看活动规则|打开得物 App 内感兴趣的活动，查看是否有可领取的优惠券。','领取适用的券|先看品类、使用期限和最低消费金额，再领取符合购物计划的券。','挑选可用商品|按券面提示找到参加活动的商品，确认款式和规格。','确认抵扣|提交订单前检查优惠明细，确认实际使用的券和抵扣金额。']
  ]
};
const guideColors = {taobao:'#ac482b',jd:'#af3334',pdd:'#ad3f55',meituan:'#80601c',dewu:'#087579'};
const minGuideSteps=3, maxGuideSteps=5;
function seedGuide(shop, recipe, index) {
  return {id:shop.id+'-'+index, title:recipe[0], steps:recipe.slice(1).map(line=>{
    const [title, note]=line.split('|');
    return {title, note};
  })};
}
function guideDatabase() {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('shopping-coupon-guides',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('cards',{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
const guideEscape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Draw original, labelled walkthrough diagrams for steps without an uploaded screenshot.
function drawGuide(canvas,shop,step,index,last) {
  const ctx=canvas.getContext('2d');
  const accent=guideColors[shop.id];
  const rect=(x,y,w,h,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()};
  const label=(str,x,y,size,color,bold=false)=>{
    ctx.font=(bold?'bold ':'')+size+'px "Microsoft YaHei",sans-serif';ctx.fillStyle=color;ctx.fillText(str,x,y,318);
  };
  const lines=(str,x,y,maxWidth,lineHeight,size,color,maxLines)=>{
    ctx.font=size+'px "Microsoft YaHei",sans-serif';ctx.fillStyle=color;
    let line='',row=0;
    for(const char of str){
      if(char==='\n'||ctx.measureText(line+char).width>maxWidth){ctx.fillText(line,x,y+row*lineHeight);row++;line='';if(row>=maxLines)return}
      if(char!=='\n')line+=char;
    }
    ctx.fillText(line,x,y+row*lineHeight);
  };
  ctx.fillStyle='#f4f2eb';ctx.fillRect(0,0,360,720);
  rect(0,0,360,95,0,accent);
  label(shop.name,22,59,27,'white',true);
  label('步骤示意',258,58,17,'#fff');
  label(String(index+1).padStart(2,'0'),24,173,53,accent,true);
  lines(step.title||'步骤名称',26,221,308,38,29,'#153a47',2);
  rect(20,290,320,237,18,'#fff');
  if(index===0){
    rect(45,327,270,44,22,'#e7eef0');label('搜索',65,356,19,'#405f68');
    for(let i=0;i<3;i++){rect(46+i*91,397,68,63,12,i===0?accent:'#dae5e6');rect(49+i*91,473,60,8,4,'#bacacb')}
  }else if(last){
    label('订单明细',46,341,24,'#244552',true);
    for(let i=0;i<3;i++){rect(46,369+i*32,95+i*12,8,4,'#c6d4d4');rect(248,369+i*32,58,8,4,i===1?accent:'#c6d4d4')}
    rect(46,464,261,35,10,accent);label('查看实付',137,489,18,'#fff');
  }else{
    rect(43,348,274,125,14,'#f8ecdb');label('优惠权益',69,395,25,accent,true);
    ctx.strokeStyle=accent;ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(239,363);ctx.lineTo(239,459);ctx.stroke();ctx.setLineDash([]);
    rect(67,420,119,7,3,'#cbb39e');label('券',258,425,29,accent,true);
  }
  lines(step.note,25,581,308,30,20,'#3d5961',4);
}

class CouponGuides extends HTMLElement {
  async connectedCallback(){
    this.shop=dealPlatforms.find(p=>p.id===this.getAttribute('shop'));
    if(!this.shop)return;
    this.urls=[];
    const published=guideSnapshot[this.shop.id];
    this.editor=false;
    this.cards=published?.cards || guideRecipes[this.shop.id].map((r,i)=>seedGuide(this.shop,r,i));
    this.version=published?.version || '';
    this.addEventListener('input',this);
    this.addEventListener('change',this);
    this.addEventListener('click',this);
    this.paint();
    // Pages is read-only. Do not block first paint on cross-origin requests or IndexedDB.
    try{
      const remote=await guideRequest('/api/guides/'+this.shop.id);
      if(!this.isConnected || !remote.cards?.length || remote.version===this.version)return;
      this.cards=remote.cards;
      this.version=remote.version;
      this.paint();
    }catch{/* Keep the published steps if the update service is unreachable. */}
  }
  disconnectedCallback(){this.releaseImages();this.db?.close()}
  releaseImages(){for(const url of this.urls||[])URL.revokeObjectURL(url);this.urls=[]}
  status(message){this.querySelector('[role=status]').textContent=message}
  save(card){
    card.baseVersion=this.version;
    if(!this.db){this.status('浏览器存储不可用，本次修改仅在当前页面显示。');return}
    try{
      const tx=this.db.transaction('cards','readwrite');tx.objectStore('cards').put(card);
      this.status('正在保存…');
      tx.oncomplete=()=>{if(this.isConnected)this.status('草稿已保存到本机，点击“发布到网址”即可分享。')};
      tx.onabort=()=>{if(this.isConnected)this.status('保存失败，请检查浏览器可用空间。')};
    }catch{this.status('保存失败，请检查浏览器存储设置。')}
  }
  stepHtml(step,i,length){
    let shot='<canvas width="360" height="720" role="img" aria-label="步骤示意图"></canvas>';
    if(step.imageKey && /^[a-f0-9]{64}$/.test(step.imageKey)){
      shot='<img decoding="async" loading="lazy" referrerpolicy="no-referrer" data-key="'+step.imageKey+'" src="'+guideImageURL(step.imageKey)+'" alt="'+guideEscape(step.title)+'步骤截图">';
    }
    if(step.image){const url=URL.createObjectURL(step.image);this.urls.push(url);shot='<img src="'+url+'" alt="已上传的步骤截图">'}
    const title=guideEscape(step.title),note=guideEscape(step.note);
    const file=this.editing?`<label class="upload-shot">更换图片<input type="file" accept="image/*" aria-label="更换第 ${i+1} 张图片"></label>`:'';
    const copy=this.editing
      ?`<input class="step-title" aria-label="步骤 ${i+1} 名称" data-field="title" maxlength="55" placeholder="步骤名称" value="${title}"><textarea aria-label="步骤 ${i+1} 说明" data-field="note" maxlength="380" placeholder="输入操作说明">${note}</textarea>${length>minGuideSteps?'<button type="button" class="remove-step" data-action="remove">移除此步</button>':''}`
      :`<h3 class="step-title">${title}</h3><p class="step-note">${note}</p>`;
    return `<li class="guide-step" data-step="${i}">
      <div class="step-head"><span>步骤 ${i+1}</span>${file}</div>
      <button type="button" class="step-frame" data-zoom aria-label="放大第 ${i+1} 步图片">${shot}</button>${copy}
    </li>`;
  }
  cardHtml(card,c) {
    const title=guideEscape(card.title);
    const header=this.editing?`<label>卡片名称<input class="guide-name" data-field="name" maxlength="70" value="${title}" placeholder="输入卡片名称"></label><button data-action="add" ${card.steps.length>=maxGuideSteps?'disabled':''}>＋ 添加步骤（${card.steps.length}/5）</button>`:`<h2>${title}</h2>`;
    return `<section class="guide-card" data-card="${c}">
      <div class="guide-card-head">${header}</div>
      <div class="step-nav" role="group" aria-label="步骤导航">${card.steps.map((step,i)=>`<button type="button" data-jump="${i}" aria-label="转到第 ${i+1} 步 ${guideEscape(step.title)}"><span>${i+1}</span></button>`).join('')}</div>
      <ol class="guide-track" tabindex="0" aria-label="从左向右查看步骤">${card.steps.map((step,i)=>this.stepHtml(step,i,card.steps.length)).join('')}</ol>
      <p class="step-position"></p></section>`;
  }
  paint(){
    const offsets=[...this.querySelectorAll('.guide-track')].map(track=>track.scrollLeft);
    const scrollTop=this.querySelector('.guide-list')?.scrollTop||0;
    this.releaseImages();
    this.style.setProperty('--accent',guideColors[this.shop.id]);
    const tools=this.editor
      ?`<button data-action="mode">${this.editing?'预览教程':'编辑教程'}</button>${this.editing?'<button data-action="new">＋ 添加卡片</button><button data-action="publish">发布到网址</button>':''}`
      :`<a href="https://shopping-guide-96547.nicebutton17.chatgpt.site/signin-with-chatgpt?return_to=${encodeURIComponent('/#deal/'+this.shop.id)}">管理者登录</a>`;
    this.innerHTML=`<div class="guide-tools">${tools}<span role="status"></span></div>
      <div class="guide-list" role="region" aria-label="教程卡片" tabindex="0">${this.cards.map((card,c)=>this.cardHtml(card,c)).join('')}
        <a class="blue" href="${this.shop.url}" target="_blank" rel="noopener">打开${this.shop.name}官网</a>
      </div>`;
    if(this.editor)this.status(this.storageFailed?'浏览器存储不可用。':this.editing?'编辑后点击“发布到网址”即可分享。':'预览模式');
    for(const img of this.querySelectorAll('img[data-key]')){
      const key=img.dataset.key;
      let fallback=guidePhotos.has(key);
      img.onerror=()=>{
        if(fallback){
          fallback=false;
          img.src=guideOrigin+'/api/guide-images/'+key;
          return;
        }
        const frame=img.closest('.step-frame');
        frame.removeAttribute('data-zoom');
        frame.setAttribute('aria-label','重新加载步骤截图');
        frame.textContent='图片加载失败，点击重试';
        frame.onclick=event=>{
          event.stopPropagation();
          frame.onclick=null;
          frame.setAttribute('data-zoom','');
          frame.setAttribute('aria-label','放大步骤截图');
          fallback=guidePhotos.has(key);
          img.src=guideImageURL(key);
          frame.replaceChildren(img);
        };
      };
    }
    this.querySelector('.guide-list').scrollTop=scrollTop;
    this.querySelectorAll('.guide-track').forEach((track,i)=>{
      const steps=[...track.children];
      const dots=[...track.previousElementSibling.children];
      let target=null;
      const mark=index=>{
        dots.forEach((dot,n)=>{
          dot.classList.toggle('done',n<index);
          if(n===index)dot.setAttribute('aria-current','step');
          else dot.removeAttribute('aria-current');
          steps[n].classList.toggle('active-step',n===index);
        });
        track.nextElementSibling.textContent='第 '+(index+1)+' 步 / 共 '+steps.length+' 步';
      };
      const left=step=>step.getBoundingClientRect().left-steps[0].getBoundingClientRect().left;
      const update=()=>{
        if(target!==null)return;
        const max=track.scrollWidth-track.clientWidth;
        const nearest=steps.reduce((a,b)=>Math.abs(left(a)-track.scrollLeft)<=Math.abs(left(b)-track.scrollLeft)?a:b);
        mark(max>2 && track.scrollLeft>=max-2 ? steps.length-1:steps.indexOf(nearest));
      };
      track.scrollLeft=offsets[i]||0;
      update();
      track.addEventListener('scroll',update,{passive:true});
      for(const type of ['wheel','pointerdown','keydown'])track.addEventListener(type,()=>{target=null},{passive:true});
      dots.forEach((dot,n)=>dot.onclick=()=>{
        target=n;
        mark(n);
        track.scrollTo({left:left(steps[n]),behavior:reduceMotion.matches?'instant':'smooth'});
        animateUI(steps[n],[{opacity:.55},{opacity:1}],250);
      });
    });
    for(const canvas of this.querySelectorAll('canvas'))this.draw(canvas);
  }
  draw(canvas){const card=this.cards[canvas.closest('[data-card]').dataset.card];const i=Number(canvas.closest('[data-step]').dataset.step);drawGuide(canvas,this.shop,card.steps[i],i,i===card.steps.length-1)}
  async handleEvent(event){
    const el=event.target, action=el.closest('[data-action]')?.dataset.action;
    if(!this.editor)return;
    if(event.type==='click'&&action==='mode'){
      this.editing=!this.editing;
      this.paint();
      this.querySelector('[data-action=mode]').focus();
      return;
    }
    if(!this.editing)return;
    if(event.type==='click' && action==='publish'){
      if(this.publishing)return;
      this.publishing=true;this.inert=true;this.status('正在发布卡片和截图…');
      try{
        const result=await publishGuideCards(this.shop.id,this.cards,this.version);
        this.version=result.version;this.status('已发布，复制当前网址即可分享。');
      }catch(error){this.status('发布失败：'+error.message)}
      finally{this.publishing=false;this.inert=false}
      return;
    }
    if(event.type==='click' && action==='new'){
      const card=seedGuide(this.shop,['新教程','进入活动|','领取优惠|','确认抵扣|'],crypto.randomUUID());
      this.cards.push(card);this.paint();this.save(card);this.querySelectorAll('.guide-name')[this.cards.length-1].focus();return;
    }
    const section=el.closest('[data-card]');if(!section)return;
    const card=this.cards[section.dataset.card],row=el.closest('[data-step]'),i=Number(row?.dataset.step),step=card.steps[i];
    if(event.type==='input' && el.dataset.field){
      if(el.dataset.field==='name')card.title=el.value;
      else{step[el.dataset.field]=el.value;const canvas=row.querySelector('canvas');if(canvas)this.draw(canvas)}
      this.save(card);
    }
    if(event.type==='change' && el.type==='file' && el.files.length){
      const file=el.files[0];el.value='';
      try{
        const bitmap=await createImageBitmap(file);
        bitmap.close();
        if(!this.isConnected||!card.steps.includes(step))return;
        step.image=file;this.paint();this.save(card);
      }catch{this.status('无法读取这张图片，请选择 PNG、JPEG 或 WebP 截图。')}
    }
    if(event.type==='click' && action==='add' && card.steps.length<maxGuideSteps){
      card.steps.push({title:'',note:''});this.paint();this.save(card);
      this.querySelector('[data-card="'+this.cards.indexOf(card)+'"] .guide-step:last-child .step-title').focus();
    }
    if(event.type==='click' && action==='remove' && card.steps.length>minGuideSteps){card.steps.splice(i,1);this.paint();this.save(card)}
  }
}
customElements.define('coupon-guides',CouponGuides);
