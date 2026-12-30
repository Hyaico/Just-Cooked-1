// The shared recipe pages as HTML: the recipe page (the app's own page on
// notebook paper, with the method after its first step kept for the app), the
// short page a simple recipe gets, and the page for a link that does not work.
// Their look is css/recipe.css and what they do in the browser is js/recipe.js.
//
// Every word that comes from a recipe goes through escapeHtml: anyone with an
// account can write one, so none of it is trusted.
import {
  credit,
  details,
  difficulty,
  ingredientAmount,
  ingredientName,
  isSimple,
  pictureUrl,
  stepTime,
  thingsToGetOut,
  timerMinutes,
  totalMinutes,
  totalTime,
} from './_recipe.js';

const SITE = 'https://www.justcooked.app';

/** A first step longer than this is cut short: a method written as one long step stays for the app too. */
const LONG_STEP = 180;
/** How many of the kept steps are drawn behind the lock. */
const STEPS_BEHIND_LOCK = 3;

/** The soft colours a dish with no photo gets, and always the same ones: the app's five, picked by its name. */
const SOFT_COLOURS = [
  ['#EBCF9C', '#D9A860', '#D8452B', '#5E8A3A'],
  ['#E6C48E', '#C98A3C', '#F7F2E6', '#8A4B22'],
  ['#EFE1AC', '#F3E3A2', '#F7F0D8', '#6E9B4A'],
  ['#F1DDB0', '#F4E7C5', '#F2C94C', '#D8452B'],
  ['#F1DDB0', '#F4E7C5', '#F2C94C', '#7FA650'],
];

const icon = (size, shapes) =>
  `<svg viewBox="0 0 512 512" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;

const CLOCK = '<path d="M256 64C150 64 64 150 64 256s86 192 192 192 192-86 192-192S362 64 256 64z"/><path d="M256 128v144h96"/>';
const DIAL = '<path fill="currentColor" stroke="none" d="M326.1 231.9l-47.5 75.5a31 31 0 01-7 7 30.11 30.11 0 01-35-49l75.5-47.5a10.23 10.23 0 0111.7 0 10.06 10.06 0 012.3 14z"/><path d="M256 64C132.3 64 32 164.2 32 287.9a223.18 223.18 0 0056.3 148.5c1.1 1.2 2.1 2.4 3.2 3.5a25.19 25.19 0 0037.1-.1 173.13 173.13 0 01254.8 0 25.19 25.19 0 0037.1.1l3.2-3.5A223.18 223.18 0 00480 287.9C480 164.2 379.7 64 256 64zM256 128v32M416 288h-32M128 288H96M165.49 197.49l-22.63-22.63M346.51 197.49l22.63-22.63"/>';
const SHARE = '<path d="M336 192h40a40 40 0 0140 40v192a40 40 0 01-40 40H136a40 40 0 01-40-40V232a40 40 0 0140-40h40M336 128l-80-80-80 80M256 321V48"/>';
const LOCK = '<path d="M336 208v-95a80 80 0 00-160 0v95"/><rect x="96" y="208" width="320" height="272" rx="48"/>';
const ARROW = '<path stroke-width="48" d="M268 112l144 144-144 144M392 256H100"/>';

const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (sign) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[sign]
  );

const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

// ─── The pages ───────────────────────────────────────────────────────────────

/**
 * The page of a shared recipe.
 * @param share.recipe The recipe as it was shared.
 * @param share.username Who shared it.
 * @param share.picture Its picture's address, when it has one.
 * @param share.pageUrl This page's own address.
 * @param share.appUrl The address that opens it in the app.
 * @param share.storeUrl Where this visitor gets the app.
 */
export function recipePage(share) {
  const { recipe } = share;
  const simple = isSimple(recipe);
  const name = recipe.name || 'Recipe';
  return htmlDocument({
    look: simple ? 'simple' : 'full',
    themeColour: simple ? '#2F1759' : '#FCF8F0',
    title: `${name} · Just Cooked`,
    head: linkPreview({ ...share, name, picture: pictureUrl(share.picture) }),
    body: `
    <header class="top">
      ${brand()}
      <a class="chip" href="${escapeHtml(share.appUrl)}" data-open-app>Open in app</a>
      <button class="round" type="button" aria-label="Share this recipe" data-share>${icon(18, SHARE)}</button>
      <span class="copied" role="status" data-copied></span>
    </header>
    <main class="spread">
      ${simple ? simpleRecipe({ ...share, name }) : fullRecipe({ ...share, name })}
    </main>
    ${footer()}`,
  });
}

/** The page for a link that cannot be shown, saying why. */
export function messagePage(title, line) {
  return htmlDocument({
    look: 'full',
    themeColour: '#FCF8F0',
    title: `${title} · Just Cooked`,
    head: '<meta name="robots" content="noindex" />',
    body: `
    <header class="top">${brand()}</header>
    <main class="message card">
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(line)}</p>
      <a class="fire" href="${SITE}">Visit Just Cooked</a>
    </main>`,
  });
}

// ─── The recipe page ─────────────────────────────────────────────────────────

/** The app's recipe page: the picture under its title card, then white cards on notebook paper. */
function fullRecipe({ recipe, username, picture, storeUrl, name }) {
  const [ground, ...lights] = softColours(name);
  const colours = lights.map((light, index) => `--light-${index + 1}:${light}`).join(';');
  const photo = pictureUrl(picture);
  return `
      <div class="lead">
        <div class="picture" style="--ground:${ground};${colours}">
          ${photo ? `<img src="${escapeHtml(photo)}" alt="" fetchpriority="high" data-picture />` : ''}
        </div>
        <section class="card title">
          <h1>${escapeHtml(name)}</h1>
          ${byline(recipe, username)}
          ${facts(recipe)}
        </section>
        ${recipe.description ? `
        <section class="card">
          <h2 class="label">Description</h2>
          <p class="description">${escapeHtml(recipe.description)}</p>
        </section>` : ''}
        ${detailsCard(recipe)}
        ${getTheApp(storeUrl)}
      </div>
      <div class="rest">
        ${ingredientsCard(recipe.ingredients ?? [])}
        ${methodCard(recipe)}
      </div>`;
}

function facts(recipe) {
  const time = totalTime(recipe);
  const level = difficulty(recipe);
  const shown = [
    time && `<li>${icon(15, CLOCK)}<span class="spoken">Takes </span>${escapeHtml(time)}</li>`,
    level && `<li>${icon(15, DIAL)}<span class="spoken">Difficulty </span>${level}/5</li>`,
    recipe.servings && `<li class="serves">Serves <b>${escapeHtml(recipe.servings)}</b></li>`,
  ].filter(Boolean);
  return shown.length > 0 ? `<ul class="facts">${shown.join('')}</ul>` : '';
}

function detailsCard(recipe) {
  const shown = details(recipe);
  if (shown.length === 0) return '';
  return `
        <section class="card">
          <h2 class="label">Details</h2>
          <dl class="details">
            ${shown.map(({ label, value }) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}
          </dl>
        </section>`;
}

/** The ingredients, each with a box to tick while cooking. Ticks are never kept. */
function ingredientsCard(ingredients) {
  if (ingredients.length === 0) return '';
  const row = (ingredient) => {
    const amount = ingredientAmount(ingredient);
    return `
            <li><label>
              <input type="checkbox" />
              <span><b>${escapeHtml(ingredientName(ingredient))}</b>${amount ? ` · ${escapeHtml(amount)}` : ''}</span>
            </label></li>`;
  };
  return `
        <section class="card">
          <div class="heading"><h2>Ingredients</h2><p>${count(ingredients.length, 'item', 'items')}</p></div>
          <ul class="ingredients">${ingredients.map(row).join('')}
          </ul>
        </section>`;
}

/** The method: its first step to read, and the rest behind the lock, for the app. */
function methodCard(recipe) {
  const steps = recipe.instructions ?? [];
  if (steps.length === 0) return '';
  const row = (step, index, cut = false) => {
    const time = stepTime(step);
    return `
            <li${cut ? ' class="cut"' : ''}>
              <span class="number">${index + 1}</span>
              <p>${escapeHtml(step.description)}</p>
              ${time ? `<span class="time">${escapeHtml(time)}</span>` : ''}
            </li>`;
  };
  const kept = steps.slice(1);
  const cut = String(steps[0].description ?? '').length > LONG_STEP;
  const time = totalTime(recipe);
  return `
        <section class="card">
          <div class="heading"><h2>Method</h2><p>${[count(steps.length, 'step', 'steps'), escapeHtml(time)].filter(Boolean).join(' · ')}</p></div>
          <ol class="steps">${row(steps[0], 0, cut)}
          </ol>
          ${kept.length > 0 || cut ? `
          <div class="kept">
            ${kept.length > 0 ? `<ol class="steps" aria-hidden="true">${kept.slice(0, STEPS_BEHIND_LOCK).map((step, index) => row(step, index + 1)).join('')}
            </ol>` : ''}
            <div class="lock">
              <span class="lock-tile">${icon(20, LOCK)}</span>
              <h3>Cook the full recipe in Just&nbsp;Cooked</h3>
              <p>${keptWords(kept.length)}</p>
            </div>
          </div>` : ''}
        </section>`;
}

/** What the lock keeps, said plainly. */
const keptWords = (steps) => {
  if (steps === 0) return 'The rest of this step is in the app.';
  return steps === 1 ? 'The last step is in the app.' : `The other ${steps} steps are in the app.`;
};

// ─── The short page ──────────────────────────────────────────────────────────

/** A simple recipe on one card: what to get out, then every step in large type. Nothing is kept back. */
function simpleRecipe({ recipe, username, storeUrl, name }) {
  const minutes = totalMinutes(recipe);
  const { things, perRow, cupboard } = thingsToGetOut(recipe);
  const steps = recipe.instructions ?? [];
  const thing = ({ name: food, amount }) => `
              <li><b>${escapeHtml(food)}</b>${amount ? `<span>${escapeHtml(amount)}</span>` : ''}</li>`;
  const step = ({ description, timer }, index) => {
    const wait = timerMinutes(timer);
    return `
              <li>
                <span class="number">${index + 1}</span>
                <div>
                  <p>${escapeHtml(description)}</p>
                  ${wait ? `<p class="wait">${icon(13, CLOCK)}About ${count(wait, 'minute', 'minutes')}</p>` : ''}
                </div>
              </li>`;
  };
  return `
      <article class="card short">
        <div class="head">
          <div>
            <h1>${escapeHtml(name)}</h1>
            ${byline(recipe, username)}
          </div>
          ${minutes ? `<p class="about">About ${minutes} min</p>` : ''}
        </div>
        ${things.length > 0 ? `
        <section>
          <h2>Get out</h2>
          <ul class="things" style="--per-row:${perRow}">${things.map(thing).join('')}
          </ul>
          ${cupboard ? `<p class="cupboard">${escapeHtml(cupboard)} from the cupboard.</p>` : ''}
        </section>` : ''}
        ${steps.length > 0 ? `
        <section>
          <h2>Then</h2>
          <ol class="steps">${steps.map(step).join('')}
          </ol>
        </section>` : ''}
      </article>
      ${getTheApp(storeUrl)}`;
}

// ─── What the pages share ────────────────────────────────────────────────────

/** Which soft colours a dish gets: the same ones every time for the same name, as in the app. */
function softColours(name) {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum = (sum * 31 + name.charCodeAt(i)) % 9973;
  return SOFT_COLOURS[sum % SOFT_COLOURS.length];
}

function byline(recipe, username) {
  const { by, sharedBy } = credit(recipe, username);
  return [
    by && `<p class="by">By ${escapeHtml(by)}</p>`,
    sharedBy && `<p class="shared-by">Shared by ${escapeHtml(sharedBy)}</p>`,
  ]
    .filter(Boolean)
    .join('');
}

const brand = () =>
  `<a class="brand" href="${SITE}"><img src="/assets/JustCookIcon.svg" alt="Just Cooked" width="927" height="135" /></a>`;

/** The one orange button: at the foot of a phone's screen, and beside the recipe on a wide one. */
const getTheApp = (storeUrl) => `
        <div class="get"><a class="fire" href="${escapeHtml(storeUrl)}" data-get-app>Get Just Cooked${icon(18, ARROW)}</a></div>`;

/** What a chat shows when the link is pasted, and Safari's own bar for opening the app. */
function linkPreview({ recipe, name, picture, pageUrl, appUrl }) {
  const title = escapeHtml(name);
  const line = escapeHtml(recipe.description || 'A recipe shared on Just Cooked.');
  const address = escapeHtml(pageUrl);
  return `<meta name="description" content="${line}" />
  <link rel="canonical" href="${address}" />
  <meta name="apple-itunes-app" content="app-id=6754169071, app-argument=${escapeHtml(appUrl)}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Just Cooked" />
  <meta property="og:url" content="${address}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${line}" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${line}" />
  <meta name="twitter:card" content="${picture ? 'summary_large_image' : 'summary'}" />
  ${picture ? `<meta property="og:image" content="${escapeHtml(picture)}" />
  <meta name="twitter:image" content="${escapeHtml(picture)}" />` : ''}`;
}

const footer = () => `<footer class="foot">
      <p class="foot-tag">For when food feels hard. <em>Just Cooked.</em></p>
      <p>Made with <a href="${SITE}">Just Cooked</a>.</p>
      <div class="stores">
        <a class="store store--apple" href="https://apps.apple.com/us/app/just-cooked-smart-recipes/id6754169071" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg><span><small>Download on the</small><strong>App Store</strong></span></a>
        <a class="store" href="https://play.google.com/store/apps/details?id=com.justcooked.app" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z"/></svg><span><small>Get it on</small><strong>Google Play</strong></span></a>
      </div>
      <nav class="foot-links" aria-label="Just Cooked"><a href="${SITE}/">Home</a><a href="${SITE}/faq">FAQ</a><a href="${SITE}/support">Support</a><a href="${SITE}/terms">Terms</a><a href="${SITE}/privacy">Privacy</a></nav>
      <p class="legal">&copy; 2026 Hyaico Ltd. Just Cooked&trade; is a trademark of Hyaico Ltd.</p>
    </footer>`;

function htmlDocument({ look, themeColour, title, head, body }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="color-scheme" content="light" />
  <title>${escapeHtml(title)}</title>
  <meta name="theme-color" content="${themeColour}" />
  <link rel="icon" href="/assets/Icon.svg" type="image/svg+xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,500..800;1,14..32,500&display=swap" />
  <link rel="stylesheet" href="/css/recipe.css" />
  <script type="module" src="/js/recipe.js"></script>
  ${head}
</head>
<body class="${look}">
  <div class="ground" aria-hidden="true"></div>
  <div class="page">${body}
  </div>
</body>
</html>`;
}
