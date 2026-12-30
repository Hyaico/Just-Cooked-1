// How a shared recipe is read: its time, its amounts, who it is by and what is
// on the short page. These follow the app's own rules, so the page and the app
// say the same thing about a dish. Nothing here makes HTML: _pages.js does.

/** The words recipes use for "nothing to say here", in the app's languages. */
const NOTHING = new Set([
  'none', 'n/a', 'not applicable', '-', '–', '—',
  'keine', 'ninguna', 'ninguno', 'sin preparar', 'sin preparación', 'aucune', 'nessuna',
  'nenhuma', 'なし', '없음', '无',
]);

/** What every kitchen has, said once as coming from the cupboard. */
const STAPLE =
  /^(sea |table |flaky )?salt$|black pepper|^pepper$|ground pepper|salt and pepper|\boil\b|^water$/;

/** The words an English title leaves small. */
const SMALL_WORDS = new Set([
  'a', 'an', 'the', 'and', 'but', 'or', 'nor', 'for', 'on', 'at', 'to', 'by', 'of', 'in',
  'with', 'as', 'is', 'per',
]);

/** The longest word that fits when three things share a row on the short page. */
const LONGEST_IN_THREE = 9;

const DIFFICULTY_WORDS = { 'very easy': 1, easy: 2, medium: 3, hard: 4, 'very hard': 5 };

/** The units a time is written in, and how many minutes one of each is. */
const TIME_UNITS = [
  [/(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)\b/gi, 60],
  [/(\d+(?:\.\d+)?)\s*(?:m|mins?|minutes?)\b/gi, 1],
  [/(\d+(?:\.\d+)?)\s*(?:s|secs?|seconds?)\b/gi, 1 / 60],
];

const text = (value) => String(value ?? '').trim();

/** Text as written, or nothing when it only says "none". */
const said = (value) => (NOTHING.has(text(value).toLowerCase()) ? '' : text(value));

const capitalizeFirst = (words) => words.charAt(0).toUpperCase() + words.slice(1);

/** A recipe is simple when it is marked so: a few things and a few short steps. It gets the short page. */
export const isSimple = (recipe) => recipe.simple === true;

/** The picture's address, or null for anything that is not a plain https address. */
export function pictureUrl(address) {
  try {
    const url = new URL(address);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/** How long it takes, as the recipe says it ("30 min"). */
export function totalTime(recipe) {
  if (recipe.totalTime) return text(recipe.totalTime);
  const minutes = Number(recipe.totalTimeMinutes);
  if (!(minutes > 0)) return text(recipe.preparationTime);
  const hours = Math.floor(minutes / 60);
  return [hours && `${hours} hr`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ');
}

/** How long it takes in whole minutes; null when the recipe does not say. */
export function totalMinutes(recipe) {
  const minutes = Number(recipe.totalTimeMinutes);
  return minutes > 0 ? Math.round(minutes) : timerMinutes(totalTime(recipe));
}

/** How hard it is, out of five; null when the recipe does not say. */
export function difficulty(recipe) {
  const level = text(recipe.difficultyLevel).toLowerCase();
  return /^[1-5]$/.test(level) ? Number(level) : (DIFFICULTY_WORDS[level] ?? null);
}

/**
 * A time in whole minutes: "1 hr 15 min" is 75, "5-7 minutes" its longer end,
 * a number with no unit is minutes. Null when it holds no number ("until golden").
 */
export function timerMinutes(timer) {
  const written = text(timer);
  const longest = (pattern) =>
    Math.max(0, ...[...written.matchAll(pattern)].map((match) => Number(match[1])));
  const inUnits = TIME_UNITS.reduce((sum, [unit, minutes]) => sum + longest(unit) * minutes, 0);
  const minutes = inUnits || longest(/(\d+(?:\.\d+)?)/g);
  return minutes > 0 ? Math.max(1, Math.round(minutes)) : null;
}

/** A step's time as its row shows it: "15 min", or the recipe's own words ("until golden"). */
export function stepTime(step) {
  const minutes = timerMinutes(step.timer);
  return minutes ? `${minutes} min` : said(step.timer);
}

/** Whether an ingredient is named in English: one in another language carries its English name beside its own. */
function isEnglish({ name, name_en }) {
  const english = text(name_en).toLowerCase();
  return !english || english === text(name).toLowerCase();
}

/** An ingredient's name with its capitals: every word in English, only the first letter in any other language. */
export function ingredientName(ingredient) {
  const name = text(ingredient.name);
  if (!isEnglish(ingredient)) return capitalizeFirst(name);
  return name
    .toLowerCase()
    .split(/\s+/)
    .map((word, index) => (index > 0 && SMALL_WORDS.has(word) ? word : capitalizeFirst(word)))
    .join(' ');
}

/** An ingredient's amount and what to do to it first: "1 medium, chopped". */
export function ingredientAmount({ quantity, unit, preparation }) {
  const measure = [quantity, unit].map(said).filter(Boolean).join(' ');
  return [measure, said(preparation)].filter(Boolean).join(', ');
}

/** Who the recipe is by, and who shared it when that is someone else. */
export function credit(recipe, username) {
  const sharer = username && username !== 'unknown' ? `@${username}` : '';
  if (recipe.authorType === 'me') return { by: sharer || text(recipe.author), sharedBy: '' };
  const writer = recipe.authorType === 'custom' ? text(recipe.author) : '';
  return { by: writer || 'Just Cooked', sharedBy: sharer };
}

/** The facts on the details card, each with words to show. A shared recipe never carries a diet or an allergy. */
export function details(recipe) {
  const kit = Array.isArray(recipe.requiredEquipment) ? recipe.requiredEquipment : [];
  const words = (value) => capitalizeFirst(said(value).replace(/_/g, ' '));
  return [
    { label: 'Cuisine', value: words(recipe.cuisineType) },
    { label: 'Equipment', value: kit.map(words).filter(Boolean).join(', ') },
  ].filter((fact) => fact.value);
}

/** What to get out for the short page, how many share a row, and the cupboard's staples in one line. */
export function thingsToGetOut(recipe) {
  const ingredients = recipe.ingredients ?? [];
  const isStaple = ({ name, name_en }) =>
    [name, name_en].some((word) => STAPLE.test(text(word).toLowerCase()));
  const things = ingredients
    .filter((ingredient) => !isStaple(ingredient))
    .map((ingredient) => ({
      name: ingredientName(ingredient),
      amount: ingredientAmount(ingredient),
    }));
  const longWord = things.some(({ name, amount }) =>
    `${name} ${amount}`.split(/[\s-]+/).some((word) => word.length > LONGEST_IN_THREE)
  );
  // English writes them small in a sentence; another language keeps its own capitals ("Salz").
  const staples = ingredients
    .filter(isStaple)
    .map((ingredient) =>
      isEnglish(ingredient) ? text(ingredient.name).toLowerCase() : text(ingredient.name)
    );
  return { things, perRow: longWord ? 2 : 3, cupboard: capitalizeFirst(asList(staples)) };
}

/** Names as they are said: "oil, salt and pepper". */
const asList = (names) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
