const sound = document.querySelector('.sound');
const glass = window.LiquidGlass;
if (window.AppleButtons) {
  window.AppleButtons.grow = 6;
  window.AppleButtons.lean = 4;
}

if (glass) {
  sound.hidden = false;
  function setSound(enabled) {
    glass.config.sound = enabled ? .5 : 0;
    sound.setAttribute('aria-pressed', String(enabled));
    sound.querySelector('.sound-label').textContent = enabled ? 'Звук вкл.' : 'Звук выкл.';
  }
  try { setSound(sessionStorage.getItem('sound') === 'on'); } catch { setSound(false); }
  sound.addEventListener('click', () => {
    const on = !glass.config.sound;
    setSound(on);
    if (on) glass.play('drop');
    try { sessionStorage.setItem('sound', on ? 'on' : 'off'); } catch {}
  });
}

const stage = document.querySelector('.stage');
if (stage) {
  const links = [...stage.querySelectorAll('.ticket')];
  const art = document.querySelector('#art');
  const current = document.querySelector('#current');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const steps = stage.querySelectorAll('.step');
  let selected = 0;
  let touchStart;
  let request = 0;
  stage.querySelector('.switcher').hidden = false;

  async function change(direction) {
    const id = ++request;
    selected = (selected + direction + links.length) % links.length;
    const link = links[selected];
    const image = new Image();
    image.src = link.dataset.image;
    try { await image.decode(); } catch { if (!image.naturalWidth) return; }
    if (id !== request) return;
    if (motion.matches) {
      const previous = art.cloneNode();
      previous.removeAttribute('id');
      previous.alt = '';
      previous.style.animation = 'none';
      art.after(previous);
      const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 540, fill: 'forwards' });
      fade.onfinish = () => previous.remove();
      art.animate([{ transform: 'scale(1.055)' }, { transform: 'scale(1)' }], { duration: 970, easing: 'ease-out' });
    }
    art.src = image.src;
    art.alt = link.dataset.alt;
    for (const item of links) item.hidden = item !== link;
    current.textContent = String(selected + 1).padStart(2, '0');
    stage.style.setProperty('--offset', selected * 100 + '%');
    if (glass?.config.sound) glass.play('drop');
  }
  steps[0].addEventListener('click', () => change(-1));
  steps[1].addEventListener('click', () => change(1));
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('nav')) return;
    if (event.key === 'ArrowLeft') change(-1);
    if (event.key === 'ArrowRight') change(1);
  });
  stage.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1 && !event.target.closest('button,a') ? event.touches[0] : null;
  }, { passive: true });
  stage.addEventListener('touchend', event => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) change(dx < 0 ? 1 : -1);
    touchStart = null;
  });
}

const viewer = document.querySelector('dialog');
if (viewer?.showModal) {
  const picture = viewer.querySelector('img');
  for (const link of document.querySelectorAll('.zoom')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      picture.src = link.href;
      picture.alt = link.querySelector('img').alt;
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target === picture) viewer.close();
  });
}
