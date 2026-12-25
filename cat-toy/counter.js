// Counts how many people have played with Kengo. Nothing on the page shows it. It runs on Cloudflare, not in the browser, so there is one number for everyone.
// The page asks for one more the first time you pick him up, pet him or take a letter, once in each browser: look for "The count" in cat.js.
//   GET  /played   to read it:  12 people have played with Kengo.
//   POST /played   one more
// It keeps one number and nothing else: not who it was, and not when. The rest of the site never comes through here.
import { DurableObject } from 'cloudflare:workers';

// Cloudflare makes sure there is only one of these in the world, and that it does one thing at a time. So if two people start playing in the same moment, both are counted.
export class Count extends DurableObject {
  read() { return this.ctx.storage.kv.get('played') ?? 0; }
  add() { this.ctx.storage.kv.put('played', this.read() + 1); }
}

export default {
  async fetch(request, env) {
    const { pathname, origin } = new URL(request.url); if (pathname !== '/played') return env.ASSETS.fetch(request);
    const answer = (status, text) => new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } }), count = env.COUNT.getByName('kengo');
    if (request.method === 'GET') { const n = await count.read(); return answer(200, `${n.toLocaleString('en')} ${n === 1 ? 'person has' : 'people have'} played with Kengo.\n`); }
    if (request.method !== 'POST') return answer(405, 'Only GET and POST.\n');
    if (request.headers.get('Origin') !== origin) return answer(403, 'Only from Kengo\'s page.\n');          // other sites can't add to it
    // A family can share one address, but not many of them start playing in the same minute. This keeps a script from running up the number.
    const { success } = await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'here' }); if (!success) return answer(429, 'Slow down.\n');
    await count.add(); return new Response(null, { status: 204 });
  },
};
