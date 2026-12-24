// Smoke test : importe la stratégie complète et la fait tourner sur 300 heures d'un flux OHLC synthétique.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStrategy } from '../index.js';
import { SYMBOLS } from '../universe.js';

function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

test('la stratégie complète importe et produit des poids valides', () => {
  const rnd = lcg(42);
  const prices = SYMBOLS.map((_, i) => 1 + i * 0.5);
  const drift0 = SYMBOLS.map((_, i) => (i % 2 === 0 ? 0.0012 : -0.0012));
  const strat = createStrategy();
  const HOUR = 3600000;
  let t0 = Date.UTC(2026, 0, 1);
  let nonEmpty = 0;
  for (let h = 0; h < 1200; h++) {
    const bars = {};
    SYMBOLS.forEach((sym, i) => {
      prices[i] *= Math.exp(drift0[i] + (rnd() - 0.5) * 0.02);
      const c = prices[i];
      bars[sym] = { o: c * 0.999, h: c * 1.002, l: c * 0.998, c, c_depth: [1e8, 5e7, 2e7], o_depth: [1e8, 5e7, 2e7], filled: false };
    });
    const book = strat.onBar({ t: t0 + h * HOUR, bars });
    assert.equal(typeof book, 'object');
    let gross = 0;
    for (const [k, w] of Object.entries(book)) {
      assert.ok(SYMBOLS.includes(k), `symbole inconnu: ${k}`);
      assert.ok(Number.isFinite(w), `poids non fini: ${k}=${w}`);
      gross += Math.abs(w);
    }
    assert.ok(gross <= 1.000001, `gross ${gross} > 1`);
    if (Object.keys(book).length > 0) nonEmpty++;
  }
  assert.ok(nonEmpty > 0, 'aucun poids produit sur 1200 heures');
});
