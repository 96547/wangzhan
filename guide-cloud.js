// Public, anonymous access only. Editing remains on the original site.
async function guideRequest(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const response = await fetch('https://shopping-guide-96547.nicebutton17.chatgpt.site' + path, {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal
    });
    if (!response.ok) throw new Error('无法读取优惠指南');
    const { cards, version } = await response.json();
    return { editor: false, cards, version };
  } finally { clearTimeout(timer); }
}
