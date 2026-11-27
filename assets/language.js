const languageLink = document.querySelector('.language');
const languagePage = languageLink.getAttribute('href');

function keepSection() {
  languageLink.setAttribute('href', languagePage + window.location.hash);
}

keepSection();
window.addEventListener('hashchange', keepSection);
