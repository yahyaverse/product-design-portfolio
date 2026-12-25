// Counts everything visitors have eaten at the end of a recipe. It runs on Cloudflare, not in the browser, so everyone adds to
// the same number. The page that uses it is recipes/eat.js.
//   GET  /cookie   how many so far:  { "eaten": 12 }
//   POST /cookie   one more:         { "eaten": 13 }
// It keeps three numbers and nothing else: not who ate it, and not when.
import { DurableObject } from 'cloudflare:workers';

const foods = ['cookie', 'brownie', 'slice'];
// Only these pages may add to it. The last two are this computer, for trying things out.
const pages = ['https://yahyazephyr.com', 'http://localhost:5173', 'http://127.0.0.1:5173'];

// One Tally for each food. Cloudflare makes sure there is only ever one of each in the world, and it does one thing at a time.
// So when two people finish a cookie in the same moment, both are counted.
export class Tally extends DurableObject {
  read() { return this.ctx.storage.kv.get('eaten') ?? 0; }
  add() {
    const eaten = this.read() + 1;
    this.ctx.storage.kv.put('eaten', eaten);
    return eaten;
  }
}

export default {
  async fetch(request, env) {
    const food = new URL(request.url).pathname.slice(1), page = request.headers.get('Origin');
    const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (pages.includes(page)) headers['Access-Control-Allow-Origin'] = page; // Lets the page read the answer.
    const answer = (status, body) => Response.json(body, { status, headers });

    if (!foods.includes(food)) return answer(404, { error: 'Nothing to eat here.' });
    const tally = env.TALLY.getByName(food);
    if (request.method === 'GET') return answer(200, { eaten: await tally.read() });
    if (request.method !== 'POST') return answer(405, { error: 'Only GET and POST.' });
    if (!pages.includes(page)) return answer(403, { error: 'Only from the recipes.' });
    // Nobody eats more than 20 a minute. This keeps a script from running up the number.
    const { success } = await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'here' });
    if (!success) return answer(429, { error: 'Slow down.' });
    return answer(200, { eaten: await tally.add() });
  },
};
