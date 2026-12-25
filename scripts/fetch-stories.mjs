import { readFile, writeFile, mkdir } from 'node:fs/promises';

const FEEDS = [
  { name: 'Good News Network', url: 'https://www.goodnewsnetwork.org/feed/' },
  { name: 'Positive News', url: 'https://www.positive.news/feed/' },
  { name: 'Reasons to be Cheerful', url: 'https://reasonstobecheerful.world/feed/' }
];
const MAX_AGE_DAYS = 45;
const MAX_ITEMS = 24;
const BLOCK = /\b(war|killed|kills|dead|death|murder|attack|shooting|terror|crash|disaster|trump|biden|election|virus|cancer|suicide|abuse)\b/i;

const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
  .replace(/&#8217;/g, "'").replace(/&#8216;/g, "'")
  .replace(/&#8220;|&#8221;/g, '"').replace(/&#8211;|&#8212;/g, '-').replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const tag = (block, name) => {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? decode(m[1]) : '';
};

function clean(text) {
  return text.replace(/The post .*? appeared first on .*$/i, '').replace(/\s*\[?(…|\.\.\.)\]?\s*$/, '').trim();
}

async function readFeed(feed) {
  const res = await fetch(feed.url, { headers: { 'user-agent': 'sunline-bot/1.0' }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${feed.name}: HTTP ${res.status}`);
  const xml = await res.text();
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  return items.map((it) => {
    const link = tag(it, 'link');
    const date = new Date(tag(it, 'pubDate'));
    return {
      title: tag(it, 'title'),
      url: link,
      source: feed.name,
      summary: clean(tag(it, 'description')).slice(0, 280),
      date: isNaN(date) ? null : date.toISOString()
    };
  }).filter((s) => s.title && s.url && s.date);
}

const results = await Promise.allSettled(FEEDS.map(readFeed));
results.forEach((r, i) => { if (r.status === 'rejected') console.warn('Feed failed:', FEEDS[i].name, r.reason?.message); });

const cutoff = Date.now() - MAX_AGE_DAYS * 864e5;
const seen = new Set();
const stories = results
  .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  .filter((s) => new Date(s.date).getTime() >= cutoff)
  .filter((s) => !BLOCK.test(`${s.title} ${s.summary}`))
  .filter((s) => (seen.has(s.url) ? false : seen.add(s.url)))
  .sort((a, b) => new Date(b.date) - new Date(a.date))
  .slice(0, MAX_ITEMS)
  .map((s, i) => ({ id: `s${i + 1}`, ...s }));

if (stories.length === 0) {
  console.warn('No stories fetched; keeping previous data/stories.json');
  process.exit(0);
}

await mkdir('data', { recursive: true });
await writeFile('data/stories.json', JSON.stringify({ updated: new Date().toISOString(), stories }, null, 2) + '\n');
console.log(`Wrote ${stories.length} stories`);
