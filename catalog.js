const shops=[
{id:'taobao',name:'淘宝',img:'assets/taobao.jpg',label:'店铺券 · 商品券',url:'https://www.taobao.com/',search:'https://s.taobao.com/search?q=',tips:[['商品优惠券','选好颜色和规格后，点开价格旁的优惠说明。如果有可领的券，先领取，再到购物车核对该规格的券后价。'],['店铺满减券','打开卖家的店铺首页，查看是否展示领券区。记下使用门槛，再核对购物车中哪些商品参与满减。']]},
{id:'jd',name:'京东',img:'assets/jd.jpg',label:'品类券 · 领券中心',url:'https://www.jd.com/',search:'https://search.jd.com/Search?keyword=',tips:[['领券中心','在京东 App 首页找「领券」，按品类挑选。打开券的适用商品列表，再搜索你准备购买的型号。'],['品类新客券','查看商品详情页的可领优惠。若显示品类新客券，先领券，再确认所选商品、有效期和结算金额。']]},
{id:'pdd',name:'拼多多',img:'assets/pdd.jpg',label:'商品券 · 店铺优惠',url:'https://www.pinduoduo.com/',search:'https://mobile.yangkeduo.com/search_result.html?search_key=',tips:[['商品专享券','在商品页选中目标规格，查看价格旁是否显示可领券。比较时同时核对件数、净含量和是否需要拼单。'],['店铺优惠券','从商品详情进入店铺，查看是否提供店铺券。领取前先看适用范围，将满足门槛后的总价除以件数再比价。']]},
{id:'meituan',name:'美团外卖',img:'assets/meituan.jpg',label:'外卖红包 · 商家券',url:'https://waimai.meituan.com/',tips:[['外卖红包','在美团外卖频道查看红包入口，领取后在提交订单页点开红包列表，核对配送地址、可用时段与起用金额。'],['商家代金券','进入准备点餐的门店，查看店内满减券或指定商品券。选好餐品后，把餐盒费、配送费一起计入实付金额。']]}];
const products=[
{id:'headphones',name:'Apple AirPods Max',spec:'银色 · 头戴式耳机',category:'数码电子',img:'assets/headphones.webp',prices:[3399,3499,3299,3349]},
{id:'coffee',name:'雀巢速溶咖啡',spec:'CLÁSICO 深烘 · 200 g 单罐',category:'食品饮品',img:'assets/coffee.webp',prices:[39.9,42.9,37.8,41.5]},
{id:'plate',name:'宜家 OFTAST 奥夫塔餐盘',spec:'白色 · 25 cm · 1 只',category:'居家日用',img:'assets/plate.jpg',prices:[12.9,14.9,11.8,13.5]},
{id:'sneakers',name:'Air Jordan 1',spec:'红白黑 · 42 码 · 1 双',category:'服饰鞋包',img:'assets/sneakers.webp',prices:[829,899,799,789]}];
