import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePage, seriesKey, collectEpisodes, cleanName } from '../../extension/lib/titles.js';
import { validatePack } from '../../extension/lib/packs/schema.js';
import { verifyPack, sha256Hex } from '../../extension/lib/packs/verify.js';
import { matchHost } from '../../extension/lib/packs/store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoDir = path.resolve(__dirname, '..');

const dizipal = JSON.parse(fs.readFileSync(path.join(repoDir, 'packs', 'dizipal.json'), 'utf8'));
const hdfilm = JSON.parse(fs.readFileSync(path.join(repoDir, 'packs', 'hdfilmcehennemi.json'), 'utf8'));
const tranime = JSON.parse(fs.readFileSync(path.join(repoDir, 'packs', 'tranimeizle.json'), 'utf8'));
const dizilla = JSON.parse(fs.readFileSync(path.join(repoDir, 'packs', 'dizilla.json'), 'utf8'));
const liderfilm = JSON.parse(fs.readFileSync(path.join(repoDir, 'packs', 'liderfilm.json'), 'utf8'));
const dizilab = JSON.parse(fs.readFileSync(path.join(repoDir, 'packs', 'dizilab.json'), 'utf8'));

test('all packs pass schema validation and signature verification', async () => {
  assert.strictEqual(validatePack(dizipal).ok, true);
  assert.strictEqual(validatePack(hdfilm).ok, true);
  assert.deepStrictEqual(validatePack(tranime).errors, []);
  assert.deepStrictEqual(validatePack(dizilla).errors, []);
  assert.deepStrictEqual(validatePack(liderfilm).errors, []);
  assert.deepStrictEqual(validatePack(dizilab).errors, []);

  const repo = JSON.parse(fs.readFileSync(path.join(repoDir, 'repo.json'), 'utf8'));
  const index = JSON.parse(fs.readFileSync(path.join(repoDir, 'index.json'), 'utf8'));
  assert.strictEqual(index.packs.length, 6);

  for (const entry of index.packs) {
    const raw = new Uint8Array(fs.readFileSync(path.join(repoDir, entry.file)));
    const sig = fs.readFileSync(path.join(repoDir, entry.file + '.sig'), 'utf8').trim();
    assert.strictEqual(await sha256Hex(raw), entry.sha256, `sha256 match for ${entry.id}`);
    assert.strictEqual(await verifyPack(raw, sig, repo.publicKey), true, `sig valid for ${entry.id}`);
  }
});

test('dizipal host patterns match numbered domains', () => {
  assert.ok(dizipal.hosts.some(h => matchHost(h, 'dizipal1822.com')));
  assert.ok(dizipal.hosts.some(h => matchHost(h, 'dizipal1823.com')));
  assert.ok(dizipal.hosts.some(h => matchHost(h, 'www.dizipal1822.com')));
});

test('dizipal episode page parsing and slug fallback', () => {
  const r = parsePage({
    url: 'https://dizipal1822.com/dizi/mobland/2-sezon/6-bolum',
    title: 'MobLand 2. Sezon 6. Bölüm İzle | Dizipal',
    ogTitle: 'MobLand 2. Sezon 6. Bölüm İzle | Dizipal',
    h1: '6. Bölüm',
  }, dizipal);
  assert.deepStrictEqual(r, { kind: 'episode', name: 'MobLand', season: 2, episode: 6, year: null });

  const slugFallback = parsePage({
    url: 'https://dizipal1822.com/dizi/the-last-of-us/1-sezon/3-bolum',
    title: '',
  }, dizipal);
  assert.strictEqual(slugFallback.name, 'The Last Of Us');
  assert.strictEqual(slugFallback.season, 1);
  assert.strictEqual(slugFallback.episode, 3);

  assert.strictEqual(
    cleanName('Breaking Bad 1. Sezon 2. Bölüm Türkçe Altyazılı İzle - Dizipal', dizipal),
    'Breaking Bad',
  );
});

test('dizipal seriesKey and collectEpisodes', () => {
  const page = 'https://dizipal1822.com/dizi/mobland/2-sezon/6-bolum';
  assert.strictEqual(seriesKey(page, dizipal), 'dizipal1822.com/mobland');
  const eps = collectEpisodes(page, [
    { href: 'https://dizipal1822.com/dizi/mobland/2-sezon/7-bolum', text: '7. Bölüm' },
    { href: 'https://dizipal1822.com/dizi/mobland/1-sezon/1-bolum', text: '1. Bölüm' },
    { href: 'https://dizipal1822.com/dizi/other/2-sezon/1-bolum', text: 'x' },
    { href: 'https://dizipal1822.com/dizi/mobland/2-sezon/7-bolum#c', text: 'dup' },
    { href: 'https://dizipal1822.com/yeni', text: 'Yeni' },
  ], dizipal);
  assert.deepStrictEqual(eps.map(e => `${e.season}x${e.episode}`), ['1x1', '2x7']);
});

// The site moved to hdfilmcehennemi.is (seen on 2026-12-29); .com, .ws and .la redirect to it.
test('hdfilmcehennemi hosts cover the new and the old addresses', () => {
  for (const h of ['www.hdfilmcehennemi.is', 'hdfilmcehennemi.is', 'www.hdfilmcehennemi.nl', 'hdfilmcehennemi.com']) {
    assert.ok(hdfilm.hosts.some(p => matchHost(p, h)), h);
  }
  assert.ok(!hdfilm.hosts.some(p => matchHost(p, 'hdfilmcehennemi.is.evil.example')));
});

test('hdfilmcehennemi movie page parsing', () => {
  assert.ok(hdfilm.hosts.some(h => matchHost(h, 'www.hdfilmcehennemi.nl')));
  assert.ok(hdfilm.hosts.some(h => matchHost(h, 'hdfilmcehennemi.nl')));

  const r = parsePage({
    url: 'https://www.hdfilmcehennemi.nl/clean-hands-2026/',
    title: 'Clean Hands izle | Hdfilmcehennemi | Film izle | HD Film izle',
  }, hdfilm);
  assert.deepStrictEqual(r, { kind: 'movie', name: 'Clean Hands', season: null, episode: null, year: 2026 });
});

// Addresses and titles of the new site, from search results on 2026-12-29.
test('hdfilmcehennemi episode pages of the new address', () => {
  const at = p => `https://www.hdfilmcehennemi.is/dizi/${p}/`;
  const r = parsePage({ url: at('see-izle-60/sezon-2/bolum-4-hd1'), title: 'See 2. Sezon 4. Bölüm izle' }, hdfilm);
  assert.deepStrictEqual(r, { kind: 'episode', name: 'See', season: 2, episode: 4, year: null });
  const eps = collectEpisodes(at('see-izle-60'), [
    { href: at('see-izle-60/sezon-2/bolum-4-hd1'), text: '4. Bölüm' },
    { href: at('see-izle-60/sezon-1/bolum-8-hd1'), text: '8. Bölüm' },
    { href: at('wednesday-43/sezon-1/bolum-5'), text: 'other series' },
  ], hdfilm);
  assert.deepStrictEqual(eps.map(e => `${e.season}x${e.episode}`), ['1x8', '2x4']);
});

// ---------- tranimeizle ----------
// Series page: /anime/<slug>[-<s>-sezon]-izle[-<n>]. Episode page: /<slug>[-<s>-sezon]-<e>-bolum-izle[-<n>].
// The first season carries no season in the address. Titles seen on 2026-10-30:
// "Ranma 2024 İzle - Anime izle" (series), "Ranma 2024 1. Bölüm İzle - Anime izle" (episode).

test('tranimeizle hosts', () => {
  for (const h of ['www.tranimeizle.live', 'tranimeizle.live', 'www.tranimeizle.io', 'tranimeizle.net']) {
    assert.ok(tranime.hosts.some(p => matchHost(p, h)), h);
  }
  assert.ok(!tranime.hosts.some(p => matchHost(p, 'tranimeizle.live.evil.example')));
});

test('tranimeizle episode page: season 1 without a season in the address', () => {
  const r = parsePage({
    url: 'https://www.tranimeizle.live/ranma-2024-1-bolum-izle',
    title: 'Ranma 2024 1. Bölüm İzle - Anime izle',
    ogTitle: 'Ranma 2024 1. Bölüm İzle',
    h1: 'Ranma 2024 1. Bölüm İzle',
  }, tranime);
  assert.deepStrictEqual(r, { kind: 'episode', name: 'Ranma 2024', season: 1, episode: 1, year: null });

  const s2 = parsePage({
    url: 'https://www.tranimeizle.live/ranma-2024-2-sezon-5-bolum-izle-1',
    title: 'Ranma 2024 2. Sezon 5. Bölüm İzle - Anime izle',
    ogTitle: 'Ranma 2024 2. Sezon 5. Bölüm İzle',
  }, tranime);
  assert.deepStrictEqual(s2, { kind: 'episode', name: 'Ranma 2024', season: 2, episode: 5, year: null });

  const noTitle = parsePage({ url: 'https://www.tranimeizle.live/kami-no-tou-tower-of-god-2-sezon-13-bolum-izle', title: '' }, tranime);
  assert.deepStrictEqual(noTitle, { kind: 'episode', name: 'Kami No Tou Tower Of God', season: 2, episode: 13, year: null });
});

test('tranimeizle series page is not an episode and keeps the series name', () => {
  const r = parsePage({
    url: 'https://www.tranimeizle.live/anime/Ranma-2024-izle-1',
    title: 'Ranma 2024 İzle - Anime izle',
    ogTitle: 'Ranma 2024 izle',
    h1: 'Ranma 2024 İzle',
  }, tranime);
  assert.strictEqual(r.kind, 'movie');
  assert.strictEqual(r.name, 'Ranma 2024');
  assert.strictEqual(r.episode, null);
});

test('tranimeizle: series page and its episodes share one key; a bot-trap link is not an episode', () => {
  const page = 'https://www.tranimeizle.live/anime/Ranma-2024-izle-1';
  const key = seriesKey(page, tranime);
  assert.strictEqual(key, 'tranimeizle.live/ranma-2024');
  assert.strictEqual(seriesKey('https://www.tranimeizle.live/ranma-2024-12-bolum-izle', tranime), key);
  assert.strictEqual(seriesKey('https://www.tranimeizle.live/anime/Ranma-2024-2-sezon-izle-1', tranime), key);
  assert.strictEqual(seriesKey('https://www.tranimeizle.live/ranma-2024-2-sezon-3-bolum-izle', tranime), key);
  // Another series whose slug is a prefix of this one is another series.
  assert.notStrictEqual(seriesKey('https://www.tranimeizle.live/anime/ranma-izle', tranime), key);
  assert.notStrictEqual(seriesKey('https://www.tranimeizle.live/ranma-3-bolum-izle', tranime), key);

  const eps = collectEpisodes(page, [
    { href: 'https://www.tranimeizle.live/ranma-2024-1-bolum-izle', text: 'Ranma 2024 1. Bölüm İzle 06 Eki 2024' },
    { href: 'https://www.tranimeizle.live/ranma-2024-12-bolum-izle', text: 'Ranma 2024 12. Bölüm İzle Final 21 Ara 2024' },
    { href: 'https://www.tranimeizle.live/ranma-2024-2-sezon-1-bolum-izle', text: '1. Bölüm' },
    { href: 'https://www.tranimeizle.live/ranma-3-bolum-izle', text: 'other series' },
    // The page carries a hidden link to a made-up episode address (a bot trap); it is not this series.
    { href: 'https://www.tranimeizle.live/icerik-denetim-q4x9-1-bolum-izle', text: '.' },
    { href: 'https://www.tranimeizle.live/anime/Ranma-2024-2-sezon-izle-1', text: '2. Sezon' },
  ], tranime);
  assert.deepStrictEqual(eps.map(e => `${e.season}x${e.episode}`), ['1x1', '1x12', '2x1']);
});

// Dizilla (dizilla.la), seen on 2026-11-17. Next.js site; pages change with pushState.
// Episode: /mobland-2-sezon-9-bolum, some with a suffix: /breaking-bad-1-sezon-1-bolum-c02.
// Season page: /mobland-1-sezon (all episodes of the season). Series page: /dizi/mobland, or
// /dizi/from-c03 with a "-cNN" suffix. Titles:
// "MobLand 2.Sezon 9.Bölüm Türkçe Dublaj izle, Altyazılı izle - Dizilla" (episode),
// "MobLand 1. Sezon İzle - Dizilla" (season), "MobLand izle | Türkçe Dublaj & Altyazılı izle" (series).

test('dizilla hosts', () => {
  for (const h of ['dizilla.la', 'www.dizilla.la', 'dizilla.club', 'dizilla40.com', 'dizilla.com']) {
    assert.ok(dizilla.hosts.some(p => matchHost(p, h)), h);
  }
  assert.ok(!dizilla.hosts.some(p => matchHost(p, 'dizilla.la.evil.example')));
});

test('dizilla episode page parsing', () => {
  const r = parsePage({
    url: 'https://dizilla.la/mobland-2-sezon-9-bolum',
    title: 'MobLand 2.Sezon 9.Bölüm Türkçe Dublaj izle, Altyazılı izle - Dizilla',
    ogTitle: 'MobLand 2.Sezon 9.Bölüm Türkçe Dublaj izle, Altyazılı izle - Dizilla',
    h1: 'MobLand 2. Sezon 9. Bölüm',
  }, dizilla);
  assert.deepStrictEqual(r, { kind: 'episode', name: 'MobLand', season: 2, episode: 9, year: null });

  const suffix = parsePage({ url: 'https://dizilla.la/breaking-bad-1-sezon-12-bolum-c02', title: '' }, dizilla);
  assert.deepStrictEqual(suffix, { kind: 'episode', name: 'Breaking Bad', season: 1, episode: 12, year: null });

  const numbers = parsePage({ url: 'https://dizilla.la/9-1-1-9-sezon-1-bolum', title: '' }, dizilla);
  assert.deepStrictEqual(numbers, { kind: 'episode', name: '9 1 1', season: 9, episode: 1, year: null });
});

test('dizilla series and season pages are not episodes and keep the series name', () => {
  const series = parsePage({
    url: 'https://dizilla.la/dizi/mobland',
    title: 'MobLand izle | Türkçe Dublaj & Altyazılı izle',
    ogTitle: 'MobLand izle | Türkçe Dublaj & Altyazılı izle',
    h1: 'MobLand',
  }, dizilla);
  assert.strictEqual(series.kind, 'movie');
  assert.strictEqual(series.name, 'MobLand');

  const season = parsePage({ url: 'https://dizilla.la/mobland-1-sezon', title: 'MobLand 1. Sezon İzle - Dizilla' }, dizilla);
  assert.strictEqual(season.kind, 'movie');
  assert.strictEqual(season.name, 'MobLand');
});

test('dizilla: series, season and episode pages share one key', () => {
  const key = seriesKey('https://dizilla.la/dizi/mobland', dizilla);
  assert.strictEqual(key, 'dizilla.la/mobland');
  assert.strictEqual(seriesKey('https://dizilla.la/mobland-1-sezon', dizilla), key);
  assert.strictEqual(seriesKey('https://dizilla.la/mobland-2-sezon-9-bolum', dizilla), key);
  // A "-cNN" suffix on the series page and on the episodes is not part of the name.
  assert.strictEqual(seriesKey('https://dizilla.la/dizi/from-c03', dizilla), 'dizilla.la/from');
  assert.strictEqual(seriesKey('https://dizilla.la/from-1-sezon-1-bolum-c10', dizilla), 'dizilla.la/from');
  assert.strictEqual(seriesKey('https://dizilla.la/breaking-bad-1-sezon-c01', dizilla), 'dizilla.la/breaking-bad');
  // Numbers at the end of a name stay: "9-1-1" is not "9-1".
  assert.strictEqual(seriesKey('https://dizilla.la/dizi/9-1-1', dizilla), 'dizilla.la/9-1-1');
  assert.strictEqual(seriesKey('https://dizilla.la/9-1-1-9-sezon-1-bolum', dizilla), 'dizilla.la/9-1-1');
  assert.notStrictEqual(seriesKey('https://dizilla.la/9-1-1-lone-star-1-sezon-1-bolum', dizilla), 'dizilla.la/9-1-1');
});

test('dizilla collectEpisodes on an episode page keeps only this series', () => {
  const page = 'https://dizilla.la/mobland-2-sezon-9-bolum';
  const eps = collectEpisodes(page, [
    { href: 'https://dizilla.la/mobland-2-sezon-1-bolum', text: 'S2 B1' },
    { href: 'https://dizilla.la/mobland-2-sezon-9-bolum', text: 'S2 B9' },
    { href: 'https://dizilla.la/mobland-2-sezon-8-bolum', text: 'S2 B8' },
    { href: 'https://dizilla.la/mobland-1-sezon', text: '1. Sezon' },
    { href: 'https://dizilla.la/dizi/mobland', text: 'Dizi sayfası' },
    { href: 'https://dizilla.la/fbi-9-sezon-7-bolum', text: 'other series' },
    { href: 'https://dizilla.la/tum-bolumler', text: 'Tüm bölümler' },
  ], dizilla);
  assert.deepStrictEqual(eps.map(e => `${e.season}x${e.episode}`), ['2x1', '2x8', '2x9']);

  const season = collectEpisodes('https://dizilla.la/breaking-bad-1-sezon-c01', [
    { href: 'https://dizilla.la/breaking-bad-1-sezon-1-bolum-c02', text: '1' },
    { href: 'https://dizilla.la/breaking-bad-1-sezon-2-bolum-c02', text: '2' },
  ], dizilla);
  assert.deepStrictEqual(season.map(e => `${e.season}x${e.episode}`), ['1x1', '1x2']);
});

// LiderFilm (liderfilmizle.nl), seen on 2026-11-17. Server-rendered pages.
// The site moved to liderfilmizle.vip (seen on 2026-12-07); the pages did not change.
// Episode: /dizi/nip-tuck/sezon-1/bolum-1. Series page: /dizi/nip-tuck. Film: /tron-ares.
// Titles: "Nip/Tuck 1. Sezon 1. Bölüm İzle | LİDERFİLM" (episode),
// "Nip/Tuck İzle – Tüm Sezon ve Bölümler | LİDERFİLM" (series), "TRON: Ares İzle (2025) | LİDERFİLM" (film).

test('liderfilm hosts', () => {
  for (const h of ['liderfilmizle.vip', 'www.liderfilmizle.vip', 'liderfilmizle.nl', 'www.liderfilmizle.nl', 'liderfilmizle.com']) {
    assert.ok(liderfilm.hosts.some(p => matchHost(p, h)), h);
  }
  assert.ok(!liderfilm.hosts.some(p => matchHost(p, 'liderfilmizle.nl.evil.example')));
  assert.ok(!liderfilm.hosts.some(p => matchHost(p, 'liderfilmizle.vip.evil.example')));
});

test('liderfilm episode page parsing', () => {
  const r = parsePage({
    url: 'https://liderfilmizle.nl/dizi/nip-tuck/sezon-1/bolum-1',
    title: 'Nip/Tuck 1. Sezon 1. Bölüm İzle | LİDERFİLM',
    ogTitle: 'Nip/Tuck 1. Sezon 1. Bölüm İzle | LİDERFİLM',
    h1: 'Nip/Tuck 1. Sezon 1. Bölüm',
  }, liderfilm);
  assert.deepStrictEqual(r, { kind: 'episode', name: 'Nip/Tuck', season: 1, episode: 1, year: null });

  const noTitle = parsePage({ url: 'https://liderfilmizle.nl/dizi/nip-tuck/sezon-6/bolum-19', title: '' }, liderfilm);
  assert.deepStrictEqual(noTitle, { kind: 'episode', name: 'Nip Tuck', season: 6, episode: 19, year: null });

  const vip = parsePage({
    url: 'https://liderfilmizle.vip/dizi/nip-tuck/sezon-5/bolum-1',
    title: 'Nip/Tuck 5. Sezon 1. Bölüm İzle | LİDERFİLM',
    ogTitle: 'Nip/Tuck 5. Sezon 1. Bölüm İzle | LİDERFİLM',
    h1: 'Nip/Tuck 5. Sezon 1. Bölüm',
  }, liderfilm);
  assert.deepStrictEqual(vip, { kind: 'episode', name: 'Nip/Tuck', season: 5, episode: 1, year: null });
  assert.strictEqual(seriesKey('https://liderfilmizle.vip/dizi/nip-tuck/sezon-5/bolum-1', liderfilm), 'liderfilmizle.vip/nip-tuck');
});

test('liderfilm series and film pages are not episodes', () => {
  const series = parsePage({
    url: 'https://liderfilmizle.nl/dizi/nip-tuck',
    title: 'Nip/Tuck İzle – Tüm Sezon ve Bölümler | LİDERFİLM',
    ogTitle: 'Nip/Tuck İzle – Tüm Sezon ve Bölümler | LİDERFİLM',
    h1: 'Nip/Tuck',
  }, liderfilm);
  assert.strictEqual(series.kind, 'movie');
  assert.strictEqual(series.name, 'Nip/Tuck');

  const film = parsePage({
    url: 'https://liderfilmizle.nl/tron-ares',
    title: 'TRON: Ares İzle (2025) | LİDERFİLM',
    ogTitle: 'TRON: Ares İzle (2025) | LİDERFİLM',
    h1: 'TRON: Ares',
  }, liderfilm);
  assert.deepStrictEqual(film, { kind: 'movie', name: 'TRON: Ares', season: null, episode: null, year: 2025 });
});

test('liderfilm: series and episode pages share one key; collectEpisodes keeps only this series', () => {
  const page = 'https://liderfilmizle.nl/dizi/nip-tuck/sezon-1/bolum-1';
  const key = seriesKey(page, liderfilm);
  assert.strictEqual(key, 'liderfilmizle.nl/nip-tuck');
  assert.strictEqual(seriesKey('https://liderfilmizle.nl/dizi/nip-tuck', liderfilm), key);
  assert.notStrictEqual(seriesKey('https://liderfilmizle.nl/dizi/nip-tuck-2/sezon-1/bolum-1', liderfilm), key);

  const eps = collectEpisodes(page, [
    { href: 'https://liderfilmizle.nl/dizi/nip-tuck/sezon-1/bolum-1', text: '1. Bölüm' },
    { href: 'https://liderfilmizle.nl/dizi/nip-tuck/sezon-1/bolum-13', text: '13. Bölüm' },
    { href: 'https://liderfilmizle.nl/dizi/nip-tuck/sezon-2/bolum-1', text: '2. Sezon' },
    { href: 'https://liderfilmizle.nl/dizi/nip-tuck', text: 'Dizi' },
    { href: 'https://liderfilmizle.nl/dizi/dexter/sezon-1/bolum-2', text: 'other series' },
    { href: 'https://liderfilmizle.nl/tron-ares', text: 'film' },
    { href: 'https://liderfilmizle.nl/yil/2003', text: '2003' },
  ], liderfilm);
  assert.deepStrictEqual(eps.map(e => `${e.season}x${e.episode}`), ['1x1', '1x13', '2x1']);
});

// Dizilab (dizilab.cc), seen on 2026-12-29. Server-rendered WordPress pages. Many addresses end
// with a code ("-hah-317"); the letters of it change from time to time and the site redirects.
const DL = 'https://dizilab.cc';

test('dizilab hosts', () => {
  for (const h of ['dizilab.cc', 'www.dizilab.cc']) assert.ok(dizilab.hosts.some(p => matchHost(p, h)), h);
  for (const h of ['dizilab.cc.evil.example', 'notdizilab.cc']) assert.ok(!dizilab.hosts.some(p => matchHost(p, h)), h);
});

test('dizilab episode page parsing', () => {
  const page = (path, title) => parsePage({ url: DL + path, title: `${title} izle - Dizilab`, ogTitle: `${title} izle - Dizilab`, h1: `${title} izle` }, dizilab);
  assert.deepStrictEqual(page('/emily-in-paris-1-sezon-1-bolum/', 'Emily in Paris 1. Sezon 1. Bölüm'), { kind: 'episode', name: 'Emily in Paris', season: 1, episode: 1, year: null });
  assert.deepStrictEqual(page('/dexter-resurrection-2-sezon-10-bolum-ptt-86372/', 'Dexter: Resurrection 2. Sezon 10. Bölüm'), { kind: 'episode', name: 'Dexter: Resurrection', season: 2, episode: 10, year: null });
  assert.deepStrictEqual(page('/24-7-sezon-8-bolum-full1/', '24 7. Sezon 8. Bölüm'), { kind: 'episode', name: '24', season: 7, episode: 8, year: null });
  const noTitle = parsePage({ url: `${DL}/daha-17-1-sezon-31-bolum-z1p-86740/`, title: '' }, dizilab);
  assert.deepStrictEqual([noTitle.name, noTitle.season, noTitle.episode], ['Daha 17', 1, 31]);
  const noSeason = parsePage({ url: `${DL}/esref-ruya-12-bolum-abc-12345/`, title: '' }, dizilab);
  assert.deepStrictEqual([noSeason.name, noSeason.season, noSeason.episode], ['Esref Ruya', 1, 12]);
});

test('dizilab series pages are not episodes', () => {
  const t = 'Dexter: Resurrection izle – Türkçe Dublaj & Altyazılı';
  const r = parsePage({ url: `${DL}/dizi/dexter-resurrection-hah-317/`, title: t, ogTitle: t, h1: 'Dexter: Resurrection izle' }, dizilab);
  assert.strictEqual(r.kind, 'movie');
  assert.strictEqual(r.name, 'Dexter: Resurrection');
});

test('dizilab: series and episode pages share one key, whatever the code at the end is', () => {
  const key = p => seriesKey(DL + p, dizilab);
  for (const p of ['/dizi/dexter-resurrection-hah-317/', '/dexter-resurrection-1-sezon-1-bolum-zwq-9422/', '/dexter-resurrection-2-sezon-10-bolum-c35-86372/', '/dexter-resurrection-2-sezon-10-bolum-ptt-86372/']) {
    assert.strictEqual(key(p), 'dizilab.cc/dexter-resurrection', p);
  }
  assert.strictEqual(key('/dizi/emily-in-paris/'), key('/emily-in-paris-6-sezon-10-bolum/'));
  assert.strictEqual(key('/the-100-1-sezon-1-bolum-sb9-9942/'), 'dizilab.cc/the-100');
  assert.strictEqual(key('/24-7-sezon-8-bolum-full1/'), 'dizilab.cc/24');
  assert.notStrictEqual(key('/dizi/ncis-origins/'), key('/ncis-new-york-1-sezon-5-bolum/'));
});

test('dizilab: collectEpisodes keeps only this series, in order', () => {
  const links = ['/dexter-resurrection-1-sezon-10-bolum-rwt-9431/', '/dexter-resurrection-1-sezon-2-bolum-kgj-9423/', '/dexter-resurrection-2-sezon-1-bolum-abc-86000/',
    '/dexter-1-sezon-1-bolum/', '/emily-in-paris-1-sezon-1-bolum/', '/dizi/dexter-resurrection-hah-317/', '/tur/dram/', '/yil/2025/'].map(p => ({ href: DL + p, text: '' }));
  for (const page of ['/dizi/dexter-resurrection-hah-317/', '/dexter-resurrection-1-sezon-1-bolum-zwq-9422/']) {
    assert.deepStrictEqual(collectEpisodes(DL + page, links, dizilab).map(e => `${e.season}x${e.episode}`), ['1x2', '1x10', '2x1'], page);
  }
});
