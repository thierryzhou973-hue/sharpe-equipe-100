[![make.fun](https://make.fun/badge/desk-sharpe-climb-20261224.svg)](https://make.fun/bounty/desk-sharpe-climb-20261224) [![rank](https://make.fun/badge/desk-sharpe-climb-20261224/thierryzhou973-hue/sharpe-equipe-100/rank.svg)](https://make.fun/bounty/desk-sharpe-climb-20261224/leaderboard) [![reward](https://make.fun/badge/desk-sharpe-climb-20261224/thierryzhou973-hue/sharpe-equipe-100/reward.svg)](https://make.fun/bounty/desk-sharpe-climb-20261224)

# sharpe-equipe-100

Archive complète d'une « équipe de 100 membres » autour du **concours Sharpe make.fun** (250 $, deadline 31 déc. 2026) : 100 propositions d'amélioration, 3 tours de discussion, un transcript, et la **stratégie complète** exécutable (ES modules).

## Contenu

| Fichier / dossier | Rôle |
|---|---|
| `index.js` + 16 modules | **Stratégie complète** exécutable (`createStrategy().onBar(hour)`), 17 modules ES |
| `package.json`, `tests/smoke.test.mjs` | Test de fumée : la stratégie tourne sur 1 200 h de flux synthétique (gross ≤ 1, 1 033 h avec poids) |
| `index.md` | Catalogue généré : 100 propositions, couverture des discussions, modules, modifications |
| `propositions-100.md` | Version consolidée des 100 propositions (230 Ko) |
| `discussion-100.md` | Version consolidée de la discussion (431 Ko) |
| `transcript.md` | Transcript brut : 300 tours, 100 membres (121 tours vides) |
| `sharpe-equipe-100.zip` | Archive d'origine (417 entrées, dont 146 fichiers vides) |
| `scripts/build_index.py` | Régénère `index.md` (stdlib uniquement) |
| `docs/changes/` | 4 docs de changements de la stratégie (extraits du zip) |
| `variants/` | `index.baseline.js` et `index.patched.js` (vol-targeting) extraits du zip |

## État de complétude (mesuré)

- **Propositions `sharpe-100`** : 62 non vides, 33 vides, **5 manquantes** (S44, S61, S75, S89, S94).
- **Discussions `T1/T2/T3`** : 97/99/97 fichiers sur 100, dont 35/40/38 vides ; 2 fichiers déclarent un n° de membre différent de leur nom.
- **Transcript** : 300 tours, 121 vides, 100 membres distincts.
- **Zip** : 417 entrées, 146 fichiers vides — non modifié.

## Démarrage

```bash
npm test                      # smoke test de la stratégie complète
python3 scripts/build_index.py  # régénère index.md
```

## Stratégie

`index.js` expose `createStrategy()` qui renvoie `{ onBar(hour) }`. Chaque barre horaire contient pour les 8 symboles (`CBBTC, FARTCOIN, JITOSOL, POPCAT, RAY, SOL, WETH, WIF`) : `o, h, l, c, c_depth, o_depth, filled`.

Principaux modules : `drift.js` (drift résiduel causal, covariance, stress), `anchor.js` (ancre quotidienne), `challenger.js` / `challenger-state.js` (sleeve challenger QP L1 exact), `optimizer.js` (`solveL1QP`), `risk.js` (covariances stress), `execution.js` (coûts/impact), `joint-book.js` + `trend-level.js` + `posterior.js` (livre joint, niveau de tendance, estimateur), `pair.js`, `reversal.js`, `volatility.js`, `prng.js`, `universe.js`.

Variante dans le zip : `repo-sharpe/strategy/index.js.patched` (vol-targeting 1,5 %/h, lookback 48 h, scaler borné 0,3–1,0).

## Modifications de ce commit

1. **Stratégie réparée** : 8 modules manquants recopiés du zip vers la racine (`challenger-state.js`, `drift.js`, `drift-phases.js`, `pair.js`, `prng.js`, `reversal.js`, `trend-level.js`, `universe.js`) — `index.js` importait des fichiers absents.
2. **Exécutable et testé** : `package.json` + `tests/smoke.test.mjs` (Node 22, `node tests/smoke.test.mjs`).
3. **Index** : `index.md` + `scripts/build_index.py`.
4. **README** : ce fichier.

## Test du desk (256 marchés synthétiques)

Voir `docs/DESK-TEST.md`. Harnais : `node scripts/desk_test.mjs --k 256 --candidate variants/index.patched.js`.
Mesuré : variante vol-targeting refusée (Δ̂ −0,088, SE 0,018, t −20,65 ; gross 0,480 < plancher 0,5) → 0 point ;
26 variantes d'un paramètre, meilleur Δ̂ +0,090 → 0 point. Barème réel : points = 1/2/3/5/8 par changement crédité
(classe du gain rétréci), 8 max par changement → 10,5 pts = au moins deux changements crédités.
