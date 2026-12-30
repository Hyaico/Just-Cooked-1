// The page behind https://www.justcooked.app/recipe/<id>, the link the app
// shares (vercel.json sends that address here). It reads the recipe from the
// database, counts the visit and sends the page. How a recipe is read is in
// _recipe.js and the HTML in _pages.js; Vercel makes no address of its own for
// a file that starts with an underscore.
import crypto from 'node:crypto';
import { messagePage, recipePage } from './_pages.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://sglxaaehziokuimtnnqw.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const APP_STORE = 'https://apps.apple.com/app/just-cooked/id6754169071';
const PLAY_STORE = 'https://play.google.com/store/apps/details?id=com.justcooked.app';
/** The site's own page with both stores and a code to scan. */
const DOWNLOAD_PAGE = 'https://www.justcooked.app/download';

/** Bots, crawlers and the previews chats make of a link: none of them is a visit. */
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|twitterbot|whatsapp|slack|telegram|discord|linkedinbot|applebot|googlebot|bingbot|yandex|curl|wget|python|java|go-http|okhttp|axios|node-fetch|preview|prerender|headless|phantom|puppeteer|lighthouse/i;

export default async function handler(req, res) {
  const { shareId } = req.query;
  const send = (status, page) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(status).send(page);
  };
  const notFound = () =>
    send(404, messagePage('Recipe not found', 'This link may have expired or been removed.'));
  const failed = () =>
    send(500, messagePage('Could not load the recipe', 'Please try the link again in a moment.'));

  if (!shareId || typeof shareId !== 'string') return notFound();
  if (!SERVICE_KEY) return failed();

  try {
    const answer = await callDatabase('get_shared_recipe', { p_share_id: shareId });
    const share = answer.ok ? await answer.json() : null;
    if (!share) return notFound();

    const userAgent = req.headers['user-agent'] || '';
    countVisit(shareId, userAgent, req.headers['x-forwarded-for']);

    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    res.setHeader('Vary', 'User-Agent'); // the button leads to the visitor's own store
    return send(
      200,
      recipePage({
        recipe: share.recipe_data || {},
        username: share.owner_username,
        picture: share.thumbnail_url,
        pageUrl: `https://www.justcooked.app/recipe/${encodeURIComponent(shareId)}`,
        appUrl: `justcookedapp://recipe/${encodeURIComponent(shareId)}`,
        storeUrl: storeFor(userAgent),
      })
    );
  } catch (error) {
    console.error('[recipe page]', error);
    return failed();
  }
}

/** Calls one of the database's own functions. */
const callDatabase = (name, values) =>
  fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
    },
    body: JSON.stringify(values),
  });

/** Counts a person once per recipe, by a code made from their address and browser. The page never waits for it. */
function countVisit(shareId, userAgent, forwardedFor = '') {
  if (!userAgent || BOT.test(userAgent)) return;
  const address = forwardedFor.split(',')[0].trim() || 'unknown';
  const visitor = crypto
    .createHash('sha256')
    .update(`${address}:${userAgent.slice(0, 120)}`)
    .digest('hex')
    .slice(0, 24);
  callDatabase('track_share_view', {
    p_share_id: shareId,
    p_viewer_id: `web_${visitor}`,
    p_viewer_type: 'web_anon',
  }).catch(() => {}); // a missed count is not worth a broken page
}

/** The store for this visitor's phone, or the site's page with both. */
function storeFor(userAgent) {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return APP_STORE;
  if (/Android/i.test(userAgent)) return PLAY_STORE;
  return DOWNLOAD_PAGE;
}
