// Read the same-origin release immediately, then check for newer public content.
const guideOrigin='https://shopping-guide-96547.nicebutton17.chatgpt.site';
const guideSnapshot=window.publishedGuides || {};
const guidePhotos=new Map();
for(const {cards} of Object.values(guideSnapshot)){
  for(const card of cards)for(const {imageKey,extension} of card.steps){
    if(imageKey)guidePhotos.set(imageKey,'assets/guides/'+imageKey+'.'+extension);
  }
}

function guideImageURL(key){
  return guidePhotos.get(key) || guideOrigin+'/api/guide-images/'+key;
}

async function guideRequest(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(guideOrigin + path, {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal
    });
    if (!response.ok) throw new Error('无法读取优惠指南');
    const { cards, version } = await response.json();
    return { editor: false, cards, version };
  } finally { clearTimeout(timer); }
}
