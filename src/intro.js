const SEEN_KEY = 'patitas-intro-seen';
let artPromise;
let played = false;
try { played = sessionStorage.getItem(SEEN_KEY) === 'true'; } catch { /* A welcome also works without storage. */ }
const timers = new WeakMap();

async function enhanceArt(hero) {
  const image = hero.querySelector('img.hero-art');
  if (!image) return;
  try {
    // This is the app's own static illustration, shared by every render.
    artPromise ||= fetch('/hero-pets.svg').then(response => {
      if (!response.ok) throw new Error('Illustration unavailable');
      return response.text();
    }).catch(error => { artPromise = undefined; throw error; });
    const source = await artPromise;
    if (!image.isConnected) return;
    const illustration = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    if (illustration.nodeName !== 'svg') return;
    illustration.classList.add('hero-art');
    illustration.setAttribute('role', 'img');
    illustration.setAttribute('aria-label', image.alt);
    illustration.setAttribute('focusable', 'false');
    image.replaceWith(document.importNode(illustration, true));
  } catch { /* Keep the original image visible if enhancement fails. */ }
}

function animateWelcome(hero) {
  clearTimeout(timers.get(hero));
  hero.classList.remove('is-introducing');
  // Cancel before replaying; repeated taps never queue another intro.
  hero.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
  void hero.offsetWidth;
  hero.classList.add('is-introducing');
  timers.set(hero, setTimeout(() => hero.classList.remove('is-introducing'), 1700));
}

export async function playIntroOnce(root) {
  const hero = root.querySelector('.hero-card');
  if (!hero) return;
  await enhanceArt(hero);
  if (!hero.isConnected || played) return;
  played = true;
  try { sessionStorage.setItem(SEEN_KEY, 'true'); } catch { /* In-memory state is enough for this visit. */ }
  animateWelcome(hero);
}

export async function replayIntro(root) {
  const hero = root.querySelector('.hero-card');
  if (!hero) return;
  await enhanceArt(hero);
  if (hero.isConnected) animateWelcome(hero);
}
