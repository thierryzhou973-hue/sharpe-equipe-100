# Index — sharpe-equipe-100

Généré par `scripts/build_index.py`. Source : dépôt + `sharpe-equipe-100.zip` (417 entrées).

## 1. Stratégie (code exécutable, racine)

17 modules ES (`node tests/smoke.test.mjs`) :

| Fichier | Lignes | Octets |
|---|---:|---:|
| `anchor.js` | 108 | 3589 |
| `challenger-state.js` | 225 | 7798 |
| `challenger.js` | 191 | 7407 |
| `drift-phases.js` | 179 | 9129 |
| `drift.js` | 223 | 7728 |
| `execution.js` | 128 | 4541 |
| `index.js` | 271 | 10002 |
| `joint-book.js` | 139 | 7298 |
| `optimizer.js` | 153 | 5408 |
| `pair.js` | 87 | 4517 |
| `posterior.js` | 300 | 11233 |
| `prng.js` | 26 | 891 |
| `reversal.js` | 28 | 1248 |
| `risk.js` | 165 | 5451 |
| `trend-level.js` | 80 | 4289 |
| `universe.js` | 11 | 900 |
| `volatility.js` | 213 | 9943 |

Variantes dans le zip : `repo-sharpe/strategy/index.js.baseline`, `index.js.patched` (vol-targeting 1,5 %/h, lookback 48 h, scaler borné 0,3–1,0).

Docs de changements :

- `docs/`
- `docs/changes/`
- `docs/changes/joint-exact-l1qp-and-beta-stress.md`
- `docs/changes/momentum-blend.md`
- `docs/changes/momentum-share.md`
- `docs/changes/trend-level.md`

## 2. Propositions (sharpe-100)

| # | Statut | Octets | Titre |
|---:|---|---:|---|
| S1 | ok | 2172 | Amélioration proposée — Trend gate 30 jours |
| S2 | vide | 0 | — |
| S3 | ok | 2562 | **Amélioration proposée : « vola-scaling de l'exposition » (vol-targeted gross cap)** |
| S4 | ok | 4347 | Amélioration proposée : **Stop-loss par symbole basé sur la vol réalisée + kill-switch sleeve** |
| S5 | vide | 0 | — |
| S6 | vide | 0 | — |
| S7 | ok | 3536 | Voici une amélioration ciblée pour **Levier #7** (slippage reduction), mesurable et peu invasive. |
| S8 | ok | 5695 | Levier #8 — sleeve « pair trading » : z-score de spread relatif, blendé à faible poids dans le book momentum |
| S9 | vide | 0 | — |
| S10 | ok | 2878 | Amélioration proposée : Filtre RSI sur les entrées momentum |
| S11 | ok | 3303 | Amélioration proposée : filtre de régime MACD sur le momentum 168h |
| S12 | ok | 2265 | L'analyse de ton code montre une stratégie sophistiquée basée sur l'optimisation quadratique (QP) et le moment |
| S13 | ok | 3960 | Amélioration proposée : **Kelly borné avec vol ex-ante par symbole (vol-targeting)** |
| S14 | ok | 3461 | Amélioration proposée : vol-targeting par actif sur le sleeve momentum |
| S15 | ok | 4709 | Voici une amélioration simple, mesurable et défensive, alignée sur le levier #15 (contrôle du drawdown) : **aj |
| S16 | vide | 0 | — |
| S17 | ok | 4062 | Levier #17 : filtre de corrélation — **collapse de diversification (breadth)** |
| S18 | ok | 4882 | Voici mon analyse — je réponds en français, de façon concise et actionnable. |
| S19 | ok | 3865 | Voici une proposition **unique**, ciblée « time of day » (#19), simple à coder et mesurable. |
| S20 | vide | 0 | — |
| S21 | ok | 4423 | Une amélioration simple et mesurable : bande morte / hystérésis sur la tête |
| S22 | ok | 4823 | Voici une analyse orientée compétition (Sharpe sur 8 symboles Solana, hourly), avec **une seule amélioration s |
| S23 | ok | 5343 | Levier #23 — Position sizing : ajouter un **overlay de ciblage de volatilité** sur le `headVec` final |
| S24 | ok | 4187 | Amélioration : stop-loss par symbole basé sur le drawdown local (ATR-normalisé) |
| S25 | vide | 0 | — |
| S26 | ok | 3914 | Amélioration proposée : **fee-aware trade gating (hysteresis par symbole)** |
| S27 | ok | 4658 | Levier #27 — Slippage reduction |
| S28 | vide | 0 | — |
| S29 | ok | 4635 | Voici mon analyse, puis l'amélioration proposée. |
| S30 | ok | 4559 | Cette stratégie est déjà dense (QP L1, ancrage, dérive, stress cov). Le RSI brut serait noyé. L'amélioration l |
| S31 | vide | 0 | — |
| S32 | ok | 622 | Levier #32 — Bollinger damping sur le momentum |
| S33 | ok | 4646 | Amélioration proposée : Volatility-Targeted Kelly Scaling (avec drawdown brake) |
| S34 | ok | 2765 | Amélioration proposée : *risk parity* sur le sleeve momentum |
| S35 | vide | 0 | — |
| S36 | vide | 0 | — |
| S37 | ok | 4506 | Je vais d'abord clarifier le contexte (le code est un backtest/concours simulé, pas du trading réel), puis pro |
| S38 | vide | 0 | — |
| S39 | vide | 0 | — |
| S40 | vide | 0 | — |
| S41 | ok | 2478 | Pour un levier de **#41**, le risque majeur n'est plus l'optimisation des poids relatifs (que votre QP gère dé |
| S42 | ok | 4664 | Amélioration proposée : **Filtre de régime de volatilité sur le sleeve mean-reversion (drift)** |
| S43 | ok | 4693 | Levier #43 — Position sizing : **vol-targeting sur la sleeve combinée** |
| S44 | manquant | — | — |
| S45 | vide | 0 | — |
| S46 | vide | 0 | — |
| S47 | vide | 0 | — |
| S48 | vide | 0 | — |
| S49 | ok | 3464 | Amélioration : Filtre de Régime de Volatilité sur le Momentum |
| S50 | ok | 725 | Amélioration : filtre de confirmation RSI(14) sur le momentum |
| S51 | ok | 6712 | Let me look at this code and the request. The user wants a single, short, measurable improvement to a Solana h |
| S52 | vide | 0 | — |
| S53 | ok | 3366 | Amélioration proposée : **Kelly fractionnel adaptatif basé sur la vol réalisée** |
| S54 | ok | 3962 | Amélioration proposée : **Volatility-Scaled Momentum (vol targeting par symbole)** |
| S55 | vide | 0 | — |
| S56 | vide | 0 | — |
| S57 | ok | 4015 | Amélioration : Filtre de corrélation dynamique (Levier #57) |
| S58 | ok | 3904 | Cette stratégie comporte déjà un `estimateCost` (fee + slippage + impact via `c_depth`), mais le filtre de liq |
| S59 | vide | 0 | — |
| S60 | ok | 5016 | Amélioration proposée : **volatility targeting sur le levier** (le #60 du nom le suggère… mais le code ne le f |
| S61 | manquant | — | — |
| S62 | ok | 426 | Levier #62 — Tilt mean‑reversion cross‑sectionnel court terme |
| S63 | ok | 4003 | Voici une proposition ciblée sur le **position sizing** (levier #63), mesurable et testable sur ton harnais ac |
| S64 | ok | 4606 | Problème identifié dans la stratégie actuelle |
| S65 | vide | 0 | — |
| S66 | ok | 2536 | Pour un levier **#66**, le risque majeur n'est plus la direction du trade, mais le **"churning"** (sur-trading |
| S67 | ok | 4012 | Amélioration : Filter de rééquilibrage adaptatif (vol-gated deadband) |
| S68 | vide | 0 | — |
| S69 | ok | 4894 | Amélioration proposée : **Filtre de momentum par régime de volatilité (vol-scaling)** |
| S70 | vide | 0 | — |
| S71 | ok | 3900 | Amélioration #71 : Signal MACD Histogramme Cross-Sectionnel |
| S72 | vide | 0 | — |
| S73 | vide | 0 | — |
| S74 | ok | 2820 | Amélioration : Vol-Scaling Dynamique par Actif (Risk Parity Intra-Sleeve) |
| S75 | manquant | — | — |
| S76 | vide | 0 | — |
| S77 | ok | 4412 | Amélioration : Correlation-Hysteresis Position Damping |
| S78 | ok | 1806 | Amélioration : filtre de liquidité sur le book momentum |
| S79 | ok | 3193 | Amélioration simple et mesurable : **filtre horaire par regime UTC (time-of-day gating)** |
| S80 | ok | 4567 | Je vais analyser le code et proposer une amélioration ciblée sur le levier #80 (volatility targeting), qui est |
| S81 | vide | 0 | — |
| S82 | ok | 5030 | Amélioration proposée : mean reversion à demi-vie conditionnée par la volatilité (et non un `MOM_DAMP` fixe) |
| S83 | ok | 4667 | Amélioration proposée : **ciblage de volatilité par symbole (inverse-vol) appliqué au signal momentum, avec ca |
| S84 | vide | 0 | — |
| S85 | ok | 1139 | Levier #85 — Take-profit avec scale-out partiel |
| S86 | ok | 2156 | Amélioration proposée : bande morte (no-trade band) proportionnelle au coût par symbole |
| S87 | ok | 2775 | Amélioration : Décalage Temporel d'Exécution (Execution Smoothing) |
| S88 | ok | 4610 | Amélioration proposée : filtre de corrélation croisée pour désactiver le momentum sur les paires en dérive |
| S89 | manquant | — | — |
| S90 | ok | 2957 | Amélioration proposée : Filtre de régime RSI (évitement du mean-reversion en tendance forte) |
| S91 | vide | 0 | — |
| S92 | vide | 0 | — |
| S93 | ok | 3079 | Amélioration : Plancher de Volatilité Adaptatif (Vol Floor) |
| S94 | manquant | — | — |
| S95 | ok | 1338 | Amélioration : throttle de drawdown sur le vecteur de tête |
| S96 | vide | 0 | — |
| S97 | ok | 3888 | Amélioration #97 : filtre de corrélation intra-panier |
| S98 | ok | 4863 | Voici une proposition ciblée, répondant à la contrainte **levier #98 : liquidity filter**. |
| S99 | ok | 3895 | Voici une amélioration ciblée et testable sur le levier #99 (time of day), puis le code, puis le risque. |
| S100 | ok | 4267 | 1️⃣  Proposition d’amélioration « vol‑target » |

Bilan : **62 non vides**, 33 vides, 5 manquants (sur 100).

## 3. Discussions (sharpe-discussion100)

| Tour | Fichiers | Vides | Manquants |
|---|---:|---:|---|
| T1 | 97/100 | 35 | 3 |
| T2 | 99/100 | 40 | 1 |
| T3 | 97/100 | 38 | 3 |

Incohérences « Membre #X » déclaré ≠ nom de fichier : **2** fichier(s).

## 4. Transcript et fichiers racine

- `transcript.md` : 300 tours, 121 vides, 100 membres distincts.
- `propositions-100.md` : version consolidée (230 Ko) des propositions.
- `discussion-100.md` : version consolidée (431 Ko) de la discussion.
- `sharpe-equipe-100.zip` : 417 entrées (dont 146 fichiers vides) — archive d'origine non modifiée.

## 5. Modifications apportées

- 8 modules manquants recopiés du zip vers la racine (`challenger-state.js`, `drift.js`, `drift-phases.js`, `pair.js`, `prng.js`, `reversal.js`, `trend-level.js`, `universe.js`) → `index.js` importe enfin la stratégie complète.
- `package.json` (type module) + `tests/smoke.test.mjs` : la stratégie tourne sur 1 200 h de flux synthétique, 1 033 heures avec poids, gross max 0,999998.
- `index.md` (ce fichier) généré par `scripts/build_index.py`.
