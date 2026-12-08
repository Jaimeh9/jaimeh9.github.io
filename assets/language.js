const languageLink = document.querySelector('.language');
const languagePage = languageLink.getAttribute('href');

function keepSection() {
  languageLink.setAttribute('href', languagePage + window.location.hash);
}

keepSection();
window.addEventListener('hashchange', keepSection);

const links = [...document.querySelectorAll('.site-nav a')];
const sections = links.map(link => document.querySelector(link.hash));
const header = document.querySelector('.site-header');

let current = -1;

function highlightSection() {
  const marker = header.getBoundingClientRect().bottom + 32;
  let active = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= marker) active = index;
  });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) {
    const target = links.findIndex(link => link.hash === window.location.hash);
    active = target >= 0 && sections[target].getBoundingClientRect().top >= marker - 34
      ? target : sections.length - 1;
  }
  if (active === current) return;
  current = active;
  links.forEach((link, index) => {
    if (index === active) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

highlightSection();
window.addEventListener('hashchange', highlightSection);
window.addEventListener('scroll', highlightSection, { passive: true });
window.addEventListener('resize', highlightSection);
