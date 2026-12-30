// What the shared recipe page does in the browser: opens the recipe in the app,
// or the store when the app is not there, shares the link, and takes away a
// picture that will not load so the soft colours behind it show. The page is
// made by api/recipe/_pages.js; nothing on it is stored.

/** How long the app has to open before the visitor is taken to the store. */
const APP_OPENS_WITHIN_MS = 1600;
const COPIED_FOR_MS = 1600;

const openInApp = document.querySelector('[data-open-app]');
const getApp = document.querySelector('[data-get-app]');
const share = document.querySelector('[data-share]');
const copied = document.querySelector('[data-copied]');
const picture = document.querySelector('[data-picture]');

openInApp?.addEventListener('click', (event) => {
  event.preventDefault();
  const toStore = setTimeout(() => { location.href = getApp.href; }, APP_OPENS_WITHIN_MS);
  // The app opening takes the page out of view, and then there is no need for the store.
  const appOpened = () => clearTimeout(toStore);
  addEventListener('blur', appOpened, { once: true });
  addEventListener('pagehide', appOpened, { once: true });
  document.addEventListener('visibilitychange', () => document.hidden && appOpened(), { once: true });
  location.href = openInApp.href;
});

share?.addEventListener('click', async () => {
  const url = document.querySelector('link[rel="canonical"]').href;
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    copied.textContent = 'Link copied';
    setTimeout(() => { copied.textContent = ''; }, COPIED_FOR_MS);
  } catch {
    // They closed the share sheet, or the browser would not copy: nothing to do.
  }
});

const removePicture = () => picture.remove();
if (picture?.complete && picture.naturalWidth === 0) removePicture();
picture?.addEventListener('error', removePicture);
