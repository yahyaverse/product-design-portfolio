// What everyone who plays shares: the leaderboard, how many people have played, and feedback. It runs on Cloudflare, not in the browser.
//   GET  /api/board      the five longest streaks
//   POST /api/player     { id, name, best }   saves yours, and answers with the board and your place on it
//   POST /api/feedback   { words, name }
//   GET  /played         12 people have played.
// It keeps a made-up id, the name people type, their best streak and when they first played. No addresses, no emails.
// Feedback can't be read from the web, only by whoever owns the Cloudflare account: README.md says how.

const NAME = 14, WORDS = 1000, TOP = 5;
const QUICKEST = 1200; // nobody scores more often than this, in milliseconds. It keeps made-up streaks off the board.

const answer = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
// One line, without invisible characters, and not too long.
const tidy = (text, most) => [...String(text ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\s]+/gu, ' ').trim()].slice(0, most).join('').trim();
const tidyWords = (text) => [...String(text ?? '').replace(/[^\P{C}\n]/gu, '').trim()].slice(0, WORDS).join('');

const board = (db, id = '') => db.prepare('SELECT name, best, id = ?1 AS you FROM players WHERE name IS NOT NULL AND best > 0 ORDER BY best DESC, at LIMIT ?2').bind(id, TOP);
const lines = (found) => found.results.map(({ name, best, you }) => ({ name, best, you: !!you }));

async function savePlayer(db, { id, name, best }) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return answer(400, { error: 'No id.' });
  const now = Date.now(); name = tidy(name, NAME) || null; best = Math.floor(Number(best)) || 0;
  await db.batch([
    db.prepare('INSERT INTO players (id, name, since, at) VALUES (?1, ?2, ?3, ?3) ON CONFLICT (id) DO UPDATE SET name = excluded.name').bind(id, name, now),
    db.prepare('UPDATE players SET best = ?2, at = ?3 WHERE id = ?1 AND best < ?2 AND ?2 <= (?3 - since) / ?4 + 2').bind(id, best, now, QUICKEST),
  ]);
  const [found, mine] = await db.batch([
    board(db, id),
    db.prepare('SELECT m.best, (SELECT count(*) FROM players p WHERE p.name IS NOT NULL AND (p.best > m.best OR (p.best = m.best AND p.at < m.at))) + 1 AS place FROM players m WHERE m.id = ?1').bind(id),
  ]);
  const me = mine.results[0];
  return answer(200, { top: lines(found), best: me.best, place: name && me.best ? me.place : null });
}

export default {
  async fetch(request, env) {
    const { pathname, origin } = new URL(request.url), db = env.DB, reads = request.method === 'GET' || request.method === 'HEAD';
    if (pathname === '/played' && reads) {
      const n = await db.prepare('SELECT count(*) AS n FROM players').first('n');
      return new Response(`${n.toLocaleString('en')} ${n === 1 ? 'person has' : 'people have'} played.\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
    }
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (pathname === '/api/board' && reads) return answer(200, { top: lines(await board(db).all()) });
    if (pathname !== '/api/player' && pathname !== '/api/feedback') return answer(404, { error: 'Nothing here.' });
    if (request.method !== 'POST') return answer(405, { error: 'Only POST.' });
    if (request.headers.get('Origin') !== origin) return answer(403, { error: 'Only from the game.' }); // other sites can't add to it
    const talk = pathname === '/api/feedback', { success } = await (talk ? env.TALK : env.LIMIT).limit({ key: request.headers.get('CF-Connecting-IP') ?? 'here' });
    if (!success) return answer(429, { error: 'Slow down.' });
    if (Number(request.headers.get('Content-Length')) > 8000) return answer(413, { error: 'Too long.' });
    let said; try { said = await request.json(); } catch { /* it wasn't JSON */ }
    if (!said || typeof said !== 'object') return answer(400, { error: 'Only JSON.' });
    if (!talk) return savePlayer(db, said);
    const words = tidyWords(said.words); if (!words) return answer(400, { error: 'It is empty.' });
    await db.prepare('INSERT INTO feedback (words, name, at) VALUES (?1, ?2, ?3)').bind(words, tidy(said.name, NAME) || null, Date.now()).run();
    return answer(200, { ok: true });
  },
};
