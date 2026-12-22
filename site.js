if (window.AppleButtons) {
  window.AppleButtons.grow = 6;
  window.AppleButtons.lean = 4;
}

for (const frame of document.querySelectorAll('#home .artwork, #about .portrait-frame')) {
  for (const event of ['contextmenu', 'dragstart', 'copy']) {
    frame.addEventListener(event, e => e.preventDefault());
  }
}

const emailButton = document.querySelector('.copy-email');
const copyStatus = document.querySelector('.copy-status');
let copyTimer;
emailButton?.addEventListener('click', async () => {
  clearTimeout(copyTimer);
  const email = emailButton.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
    copyStatus.textContent = 'Скопировано в буфер обмена';
    copyTimer = setTimeout(() => { copyStatus.textContent = ''; }, 2500);
  } catch {
    copyStatus.textContent = email;
  }
});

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
  document.querySelector('.floating').classList.toggle('visible', scrollY > 265);
  const index = scrollY + innerHeight >= document.documentElement.scrollHeight - 2 ? sections.length - 1 : sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .35);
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
  document.querySelector('.floating').classList.toggle('visible', scrollY > 265);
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
  document.querySelectorAll('.project,.collage img,.copy,.contacts h2,.contact-list').forEach(item => reveal.observe(item));
}

const viewer = document.querySelector('.lightbox');
const caseView = document.querySelector('.case-view');
const articles = [...caseView.querySelectorAll('[data-case]')];
const mainTitle = document.title;
const owner = document.body.dataset.owner;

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
for (const link of document.querySelectorAll('a.project, .next-work')) {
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

caseView.addEventListener('keydown', event => {
  if (viewer.open || event.altKey || event.ctrlKey || event.metaKey || articles.length < 2) return;
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  const delta = event.key === 'ArrowRight' ? 1 : -1;
  const i = articles.findIndex(item => !item.hidden);
  history.replaceState(history.state, '', '#' + articles[(i + delta + articles.length) % articles.length].dataset.case);
  showCase();
});
