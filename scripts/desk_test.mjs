// Test du desk local — 256 marchés synthétiques, candidat vs head, test apparié (Ledoit-Wolf), classe de gain, points.
//
// Ce que c'est. Le desk make.fun (campagne makedotfun/sharpe-climb) génère 256 chemins de 168 h de chauffe +
// 504 h scorées à partir d'un générateur PRIVÉ (prior caché, clé secrète) et juge avec tools/engine.mjs : Δ̂ = Ŝ_cand
// − Ŝ_head, SE par grappes de chemins, marge c = max(0,10 ; 5 % de Ŝ_head), accept si t = (Δ̂ − c)/SE ≥ 4,25
// (ou 6,5 si |Ŝ_head| > 25), coûts doublés, planchers d'exposition, piège de peek à 0,15. Classe = poids du gain
// rétréci Δ_s = Δ̂·τ²/(τ²+SE²), τ = 0,25 : w1 < 0,25 ≤ w2 < 0,5 ≤ w3 < 1 ≤ w5 < 2 ≤ w8 ; points = 1, 2, 3, 5, 8.
//
// Ce que ce script fait à la place. Le générateur de la maison n'est pas public : les 256 marchés sont ici un
// 32 échantillons publics x 8 ROTATIONS (décalages de 24 h, couture recollée au close précédent) = 256 chemins de
// 168 h de chauffe + 336 h scorées (86 016 heures scorées ; le desk en a 129 024). C'est une approximation du desk,
// pas le desk : le vrai générateur, son prior et sa clé ne sont pas publics.
// Le moteur (desk/engine.mjs) et le head (desk/head, makedotfun/sharpe-climb commit 314aa82) sont copiés tels quels.
//
//   node scripts/desk_test.mjs --candidate variants/index.patched.js [--candidate ...] [--k 256] [--seed 20261224]
//                              [--data desk/samples] [--head desk/head] [--json out.json] [--quiet]

import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { booksOf, collectDecisions, judgePaths, marketOfSample } from '../desk/engine.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WARMUP = 168;
const SCORED = 336; // heures scorées d'un échantillon public (le desk en a 504)
const BLOCK = 24;
const CRITICAL = 4.25; // la valeur du desk (DESIGN.md « The paired test »)
const POINTS = { w1: 1, w2: 2, w3: 3, w5: 5, w8: 8 };
const PEEK_LIMIT = 0.15;

function parseArgs(argv) {
  const out = {
    candidate: [],
    k: 256,
    seed: 20261224,
    data: join(REPO, 'desk', 'samples'),
    head: join(REPO, 'desk', 'head'),
    json: null,
    cache: join(REPO, 'desk', 'cache'),
    quiet: false,
    public: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--quiet') {
      out.quiet = true;
      continue;
    }
    if (a === '--public') {
      out.public = true;
      continue;
    }
    const v = argv[++i];
    if (v === undefined) throw new Error(`option ${a} sans valeur`);
    if (a === '--candidate') out.candidate.push(resolve(v));
    else if (a === '--k') out.k = Number(v);
    else if (a === '--seed') out.seed = Number(v);
    else if (a === '--data') out.data = resolve(v);
    else if (a === '--head') out.head = resolve(v);
    else if (a === '--json') out.json = resolve(v);
    else if (a === '--cache') out.cache = resolve(v);
    else throw new Error(`option inconnue : ${a}`);
  }
  if (out.candidate.length === 0) throw new Error('--candidate <fichier index.js ou dossier> requis');
  if (!Number.isInteger(out.k) || out.k < 2 || out.k > 1024) throw new Error('--k doit être un entier dans [2, 1024]');
  return out;
}

/** Générateur pseudo-aléatoire déterministe (mulberry32) : le test se rejoue à l'identique. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loadSamples(dir) {
  const names = readdirSync(dir).filter((n) => /^sample-.*\.json$/.test(n)).sort();
  if (names.length === 0) throw new Error(`aucun sample-*.json dans ${dir}`);
  return names.map((n) => JSON.parse(readFileSync(join(dir, n), 'utf8')));
}

/** Décalages de 24 h qui gardent la couture hors des heures scorées (ou au bord) : 0 puis 336..480. */
const OFFSETS = [0, 336, 360, 384, 408, 432, 456, 480];

/**
 * Un chemin synthétique : l'échantillon `sample` lu en anneau à partir de l'heure `off` (multiple de 24 h), sur
 * 168 h de chauffe + 336 h scorées. Prix recollés à la couture (facteur = close précédent / open de l'heure suivante) ;
 * profondeurs et heures « filled » conservées. off = 0 rend l'échantillon tel quel.
 */
function rotatedPath(sample, off, startMs, label) {
  const H = sample.warmup + sample.window;
  const out = {
    schema: sample.schema,
    prior: sample.prior,
    label,
    start: new Date(startMs).toISOString(),
    warmup: sample.warmup,
    window: sample.window,
    symbols: sample.symbols,
    pools: {},
    bars: {},
  };
  for (const [name, p] of Object.entries(sample.pools)) out.pools[name] = { o: [], c: [] };
  for (const s of sample.symbols) out.bars[s.symbol] = { o: [], h: [], l: [], c: [], filled: [] };
  const seam = off === 0 ? H : H - off; // index où la lecture reboucle sur l'heure 0 de l'échantillon
  for (let r = 0; r < H; r++) {
    const k = (off + r) % H;
    for (const name of Object.keys(out.pools)) {
      out.pools[name].o.push(sample.pools[name].o[k]);
      out.pools[name].c.push(sample.pools[name].c[k]);
    }
  }
  for (const s of sample.symbols) {
    const sym = s.symbol;
    const col = sample.bars[sym];
    const dst = out.bars[sym];
    const filledSet = new Set(col.filled || []);
    let f = 1;
    for (let r = 0; r < H; r++) {
      const k = (off + r) % H;
      if (r === seam && seam < H) f = dst.c[dst.c.length - 1] / col.o[k]; // recollé au close précédent
      if (filledSet.has(k)) {
        // heure reportée : répète le close précédent (dans le chemin, ou celui de l'échantillon si c'est l'heure 0)
        const p = dst.c.length > 0 ? dst.c[dst.c.length - 1] : Math.max(1, Math.round(col.c[k - 1] * f));
        dst.o.push(p);
        dst.h.push(p);
        dst.l.push(p);
        dst.c.push(p);
        if (dst.c.length - 1 >= 1) dst.filled.push(dst.c.length - 1); // l'index 0 ne peut pas être listé « filled »
        continue;
      }
      const o = Math.max(1, Math.round(col.o[k] * f));
      const c = Math.max(1, Math.round(col.c[k] * f));
      const h = Math.max(Math.round(col.h[k] * f), o, c);
      const l = Math.min(Math.round(col.l[k] * f), o, c);
      dst.o.push(o);
      dst.h.push(h);
      dst.l.push(l);
      dst.c.push(c);
    }
  }
  return out;
}

async function createStrategyOf(dir) {
  const mod = await import(pathToFileURL(join(dir, 'index.js')).href);
  if (typeof mod.createStrategy !== 'function') throw new Error(`${dir}/index.js n'exporte pas createStrategy()`);
  return mod.createStrategy;
}

/** Dossier de stratégie temporaire : le head, avec index.js remplacé par le variant (ou le dossier donné). */
function materialise(candidate, headDir, tmpRoot, i) {
  if (existsSync(join(candidate, 'index.js'))) return candidate; // déjà un dossier de stratégie
  const dir = join(tmpRoot, `cand-${i}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const n of readdirSync(headDir)) if (n.endsWith('.js') && n !== 'index.js') copyFileSync(join(headDir, n), join(dir, n));
  copyFileSync(candidate, join(dir, 'index.js'));
  return dir;
}

function grade(j) {
  if (j.failed === 'floors') return { verdict: 'REFUSED', reason: 'floors (exposition sous les planchers)', points: 0 };
  if (j.failed === 'test') return { verdict: 'REFUSED', reason: 'below the bar (t < critique)', points: 0 };
  if (j.failed === 'costs') return { verdict: 'REFUSED', reason: 'costs (Δ̂ ≤ 0 à coûts doublés)', points: 0 };
  if (j.peek.ic_hour !== null && j.peek.ic_hour > PEEK_LIMIT) return { verdict: 'HELD', reason: 'tripwire peek > 0,15', points: 0 };
  return { verdict: 'CREDITED', reason: null, points: POINTS[j.class] };
}

const f = (x, d = 3) => (x === null || x === undefined ? 'none' : Number.isFinite(x) ? x.toFixed(d) : String(x));

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const samples = loadSamples(opts.data);
  const rand = rng(opts.seed);
  const startMs = Date.UTC(2031, 0, 6, 0, 0, 0);
  // Tous les (échantillon, rotation) : 32 x 8 = 256 chemins ; l'ordre est mélangé avec la graine.
  const deck = [];
  samples.forEach((sample, si) => OFFSETS.forEach((off) => deck.push({ sample, off, si })));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const markets = [];
  if (opts.public) {
    // les 32 échantillons publics tels quels (168 h de chauffe + 336 h scorées), sans rotation
    for (let p = 0; p < Math.min(opts.k, samples.length); p++) markets.push(marketOfSample(samples[p]));
  } else {
    for (let p = 0; p < Math.min(opts.k, deck.length); p++) {
      const { sample, off, si } = deck[p];
      markets.push(marketOfSample(rotatedPath(sample, off, startMs, `rotate-sample-${si}-off-${off}`)));
    }
  }
  const dataHash = createHash('sha256').update(readFileSync(join(opts.data, readdirSync(opts.data).filter((n) => /^sample-.*\.json$/.test(n)).sort()[0]))).digest('hex').slice(0, 12);
  mkdirSync(opts.cache, { recursive: true });
  const mode = opts.public ? `public${opts.k}-${dataHash}` : `rotate${opts.k}-${opts.seed}-${dataHash}`;
  const cacheFile = join(opts.cache, `head-books-${mode}.json`);
  let headBooks;
  const t0 = Date.now();
  if (existsSync(cacheFile)) {
    headBooks = JSON.parse(readFileSync(cacheFile, 'utf8'));
    if (!opts.quiet) process.stdout.write(`head: books en cache (${cacheFile})\n`);
  } else {
    const headStrat = await createStrategyOf(opts.head);
    headBooks = markets.map((m) => booksOf(m, collectDecisions(headStrat, m)));
    writeFileSync(cacheFile, JSON.stringify(headBooks));
    if (!opts.quiet) process.stdout.write(`head: ${markets.length} chemins x ${markets[0].warmup}+${markets[0].window} h en ${((Date.now() - t0) / 1000).toFixed(1)} s (mis en cache)\n`);
  }
  const tmpRoot = join(opts.cache, 'tmp');
  const results = [];
  for (let i = 0; i < opts.candidate.length; i++) {
    const c = opts.candidate[i];
    const dir = materialise(c, opts.head, tmpRoot, i);
    const t1 = Date.now();
    const candStrat = await createStrategyOf(dir);
    const candBooks = markets.map((m) => booksOf(m, collectDecisions(candStrat, m)));
    const seconds = (Date.now() - t1) / 1000;
    const j = judgePaths(markets, headBooks, candBooks, { critical: CRITICAL });
    const g = grade(j);
    const res = {
      candidate: c,
      paths: markets.length,
      scored_hours: markets.length * markets[0].window,
      seconds,
      arms: {
        candidate: j.arms.candidate,
        head: j.arms.head,
        candidate_stress: { sharpe: j.arms.candidate_stress?.sharpe ?? null },
        head_stress: { sharpe: j.arms.head_stress?.sharpe ?? null },
      },
      floors: j.floors,
      test: j.test,
      costs: { delta_stress: j.costs.delta_stress, turnover_ratio: j.costs.turnover_ratio, retest: j.costs.retest, pass: j.costs.pass },
      peek: j.peek,
      shrunk: j.shrunk,
      class: j.class,
      failed: j.failed,
      verdict: g.verdict,
      reason: g.reason,
      points: g.points,
    };
    results.push(res);
    if (!opts.quiet) {
      const t = j.test;
      process.stdout.write(
        `\n=== ${c}\n` +
          `candidat  Sharpe ${f(j.arms.candidate.sharpe, 2)}  head Sharpe ${f(j.arms.head.sharpe, 2)}  ρ ${f(t.rho, 4)}\n` +
          `Δ̂ ${f(t.delta)}  SE ${f(t.se)}  marge ${f(t.margin)}  t ${f(t.t, 2)} (critique ${f(t.critical, 2)}, ${t.df} df)  → ${t.accept ? 'au-dessus' : 'sous'} la barre\n` +
          `coûts x2 : Δ̂ ${f(j.costs.delta_stress)} (turnover ${f(j.costs.turnover_ratio, 2)}x)  ${j.costs.pass ? 'passe' : 'échoue'}\n` +
          `planchers : gross ${f(j.floors.mean_gross, 3)} (≥ 0,5)  investi ${f(j.arms.candidate.invested_share * 100, 1)} %  → ${j.floors.pass ? 'ok' : 'ECHEC'}\n` +
          `peek ic_hour ${f(j.peek.ic_hour, 3)} (seuil 0,15)  gain rétréci Δ_s ${f(j.shrunk)}  classe ${j.class ?? 'aucune'}  → ${g.verdict}${g.reason ? ` (${g.reason})` : ''}  points ${g.points}\n` +
          `durée candidat ${seconds.toFixed(1)} s (${markets.length} chemins)\n`
      );
    }
  }
  const total = results.reduce((s, r) => s + r.points, 0);
  if (!opts.quiet) process.stdout.write(`\nTOTAL points des ${results.length} candidat(s) : ${total}\n`);
  if (opts.json) writeFileSync(opts.json, JSON.stringify({ k: markets.length, seed: opts.seed, paths: '32 public samples x rotations (24h offsets), 168 warmup + 336 scored', critical: CRITICAL, results, total_points: total }, null, 1));
}

main().catch((e) => {
  process.stderr.write(`desk_test: ${e?.stack || e}\n`);
  process.exit(1);
});