if (window.AppleButtons) {
  window.AppleButtons.grow = 6;
  window.AppleButtons.lean = 4;
}

const tabs = [...document.querySelectorAll('.tabs > a')];
const sections = tabs.map(tab => document.querySelector(tab.hash));
let destination = null;
let scrollTimer;

function highlight(index) {
  if (tabs[index].hasAttribute('aria-current')) return;
  for (const tab of tabs) tab.removeAttribute('aria-current');
  tabs[index].setAttribute('aria-current', 'location');
}

function trackSection() {
  const index = sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .35);
  highlight(Math.max(0, index));
}

function finishScroll() {
  destination = null;
  clearTimeout(scrollTimer);
  trackSection();
}

// Keep the lens on the selected tab while crossing an intermediate section.
for (const link of document.querySelectorAll('a[href^="#"]')) {
  const index = tabs.findIndex(tab => tab.hash === link.hash);
  if (index < 0) continue;
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    destination = index;
    highlight(index);
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(finishScroll, 1600);
  });
}
window.addEventListener('scroll', () => {
  if (destination === null) trackSection();
  else {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(finishScroll, 160);
  }
}, { passive: true });
window.addEventListener('resize', trackSection);
window.addEventListener('pageshow', trackSection);

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('enter');
      reveal.unobserve(entry.target);
    }
  }, { threshold: .08 });
  document.querySelectorAll('.project,.portrait,.copy').forEach(item => reveal.observe(item));
}

const stage = document.querySelector('.stage');
if (stage.querySelectorAll('.ticket').length > 1) {
  const links = [...stage.querySelectorAll('.ticket')];
  const art = document.querySelector('#art');
  const current = document.querySelector('#current');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const steps = stage.querySelectorAll('.step');
  let selected = 0;
  let touchStart;
  let request = 0;
  stage.style.setProperty('--count', links.length);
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
  }
  steps[0].addEventListener('click', () => change(-1));
  steps[1].addEventListener('click', () => change(1));
  document.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open]') || stage.getBoundingClientRect().bottom < innerHeight / 2) return;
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

const viewer = document.querySelector('.lightbox');
const caseView = document.querySelector('.case-view');
const articles = [...caseView.querySelectorAll('[data-case]')];
const mainTitle = document.title;
const owner = document.querySelector('.foot a').textContent;

function showCase() {
  const active = articles.find(item => item.dataset.case === location.hash.slice(1));
  if (!active) {
    if (viewer.open) viewer.close();
    if (caseView.open) caseView.close();
    document.title = mainTitle;
    return;
  }
  for (const item of articles) item.hidden = item !== active;
  const heading = active.querySelector('h2');
  document.title = heading.textContent + ' | ' + owner;
  caseView.setAttribute('aria-labelledby', heading.id);
  if (!caseView.open) caseView.showModal();
  caseView.scrollTop = 0;
  caseView.querySelector('.close').focus({ preventScroll: true });
}

// One history entry for the entire project viewer, even after cycling projects.
for (const link of document.querySelectorAll('.ticket, .project, .next-work')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (caseView.open) history.replaceState(history.state, '', link.hash);
    else history.pushState({ fromPortfolio: true }, '', link.hash);
    showCase();
  });
}
caseView.addEventListener('close', () => {
  if (!articles.some(item => item.dataset.case === location.hash.slice(1))) return;
  if (history.state?.fromPortfolio) history.back();
  else {
    history.replaceState(null, '', '#projects');
    document.title = mainTitle;
    document.querySelector('#projects').scrollIntoView({ behavior: 'instant' });
  }
});
window.addEventListener('hashchange', showCase);
showCase();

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
