// This JavaScript runs on your computer, not in a visitor's browser.
// It reads the public contribution calendar on a GitHub profile and saves the daily numbers
// for the homepage chart. It needs no password, because it only sees what any visitor sees.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ACCOUNT = 'yahyaverse';
const savedNumbers = fileURLToPath(new URL('../activity/contributions.js', import.meta.url));

async function readCalendar() {
  const response = await fetch(`https://github.com/users/${ACCOUNT}/contributions`, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const html = await response.text();

  // Each day is a table cell with a date, and a separate label like "14 contributions on December 22nd."
  const counts = new Map([...html.matchAll(/for="(contribution-day-[\d\w-]+)"[^>]*>\s*(No|[\d,]+) contribution/g)]
    .map(([, id, count]) => [id, count === 'No' ? 0 : Number(count.replaceAll(',', ''))]));
  const days = [...html.matchAll(/data-date="([\d-]+)" id="(contribution-day-[\d\w-]+)"/g)]
    .map(([, date, id]) => ({ date, count: counts.get(id) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // If GitHub changes its page, stop here instead of saving a broken chart.
  const inOrder = days.every((day, i) => i === 0 || Date.parse(day.date) - Date.parse(days[i - 1].date) === 86_400_000);
  const complete = days.length > 300 && days.every((day) => Number.isInteger(day.count));
  if (!inOrder || !complete || new Date(days[0].date).getUTCDay() !== 0) throw new Error("GitHub's calendar page has changed");
  return { start: days[0].date, counts: days.map((day) => day.count) };
}

export async function saveActivity(file = savedNumbers) {
  const { start, counts } = await readCalendar();
  const weeks = [];
  for (let i = 0; i < counts.length; i += 7) weeks.push(`    ${counts.slice(i, i + 7).join(', ')},`);
  await writeFile(file, `// Contributions a day, one week per line, starting on a Sunday.
// Made by scripts/activity.mjs. Don't edit by hand: run "npm run activity" instead.
window.GITHUB_ACTIVITY = {
  start: '${start}',
  counts: [
${weeks.join('\n')}
  ],
};
`);
  return counts.reduce((sum, count) => sum + count, 0);
}

// Runs only for "npm run activity", not when the build script borrows saveActivity.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`Saved ${await saveActivity()} contributions from the past year.`);
}
