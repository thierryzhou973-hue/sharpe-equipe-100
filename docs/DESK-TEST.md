# Test du desk — 256 marchés synthétiques, candidat vs head, test apparié

Source des règles : dépôt public `makedotfun/sharpe-climb` (commit `aafda5b`, stratégie `314aa82`), `DESIGN.md`
et le bundle make.fun du round `desk-sharpe-climb-20261217` (règles, `harnessKind: desk/v1`).

## Le barème réel (lu dans le bundle make.fun, pas supposé)

- 256 chemins de 168 h de chauffe + 504 h scorées, générés par le **générateur privé** de la maison (prior caché, clé
  secrète). Non public, non reproductible localement.
- Test apparié de Ledoit–Wolf, grappes = chemins. Δ̂ = Ŝ_cand − Ŝ_head (annualisés, √8760).
  Marge c = max(0,10 ; 5 % × Ŝ_head) → **0,335 quand Ŝ_head ≈ 6,70**.
  Accepté si t = (Δ̂ − c)/SE ≥ **4,25** (6,5 si |Ŝ_head| > 25), Δ̂ > 0 à coûts doublés, gross moyen ≥ 0,5 et
  investi ≥ 50 % des heures, piège de peek (corrélation d avec le mouvement de l'heure) ≤ 0,15.
- **Points** = poids de la classe du gain rétréci Δ_s = Δ̂·τ²/(τ²+SE²), τ = 0,25 :
  w1 < 0,25 ≤ w2 < 0,5 ≤ w3 < 1 ≤ w5 < 2 ≤ w8 ; poids **1, 2, 3, 5, 8**. Un changement crédité = une soumission.
  Un score total de 10,5 pts demande donc **au moins deux changements crédités** (ex. w8+w3 = 11, w5+w3+w3 = 11),
  un seul changement plafonne à 8.

## Notre approximation (ce que fait `scripts/desk_test.mjs`)

Le générateur de la maison n'est pas public. Le script construit **256 chemins = 32 échantillons publics × 8 rotations**
(décalages de 24 h : 0, 336, 360, …, 480 ; couture recollée au close précédent ; profondeurs et heures `filled`
conservées), soit **168 h de chauffe + 336 h scorées** (86 016 heures scorées contre 129 024 au desk).
Le juge est le moteur officiel copié tel quel (`desk/engine.mjs`), seuil critique 4,25.

Limite mesurée : sur ces 256 chemins, même le **head** a un gross moyen de 0,483 (< 0,5) et un Sharpe de 5,50, alors
que sur les 32 échantillons publics il fait 0,547 et 6,70. Notre jeu est donc décalé par rapport au desk (où le head
passe les planchers) : les chiffres ci-dessous sont une comparaison appariée indicative, pas un verdict du desk.

## Résultats mesurés

### 32 échantillons publics, backtester officiel (`tools/backtest.mjs`)

| | Sharpe | gross | turnover | coût/chemin |
|---|---|---|---|---|
| head | 6,700 | 0,547 | 0,0030 | 0,0064 |
| `variants/index.patched.js` (vol-target 1,5 %/h) | 6,597 | 0,544 | 0,0031 | 0,0068 |

Δ̂ = −0,103 ; SE 0,052 ; marge 0,335 ; t = −8,50 → **refusé** (sous la barre).

### 256 marchés synthétiques (rotations), `scripts/desk_test.mjs`

| | Sharpe | gross | turnover |
|---|---|---|---|
| head | 5,496 | 0,483 | 0,00276 |
| `variants/index.patched.js` | 5,408 | 0,480 | 0,00291 |

Δ̂ = −0,088 ; SE 0,0176 ; marge 0,275 ; ρ 0,999 ; **t = −20,65** (critique 4,25, 255 df) ; Δ̂ à 2× coûts = −0,173 ;
planchers : gross 0,480 < 0,5 **échoué** ; peek 0,001 ; Δ_s = −0,087 ; classe aucune → **REFUSED, 0 point**.

### Balayage de 26 variantes d'un seul paramètre (32 chemins, head en cache)

Bornes : OUTER_HEAD_W, RAW_HEAD_W, ANCHOR_W, AVERSION, REFERENCE, BAND, HEAD_ANCHOR, GROSS_BONUS, GAMMA,
EVERY, HOLD, CHAL_GAMMA, ANC_LAMBDA. Meilleur Δ̂ : **+0,090** (AVERSION 46) ; pire −0,171 ; aucun au-dessus de +0,10,
tous très loin de la barre (Δ ≥ marge + 4,25·SE ≈ +0,35). 0 point.

## Reproduire

```bash
node scripts/desk_test.mjs --k 256 --candidate variants/index.patched.js --json out.json
node scripts/desk_test.mjs --k 32  --candidate /chemin/vers/variante/index.js   # ou dossier strategy complet
```

Provenance : `desk/engine.mjs`, `desk/head/`, `desk/samples/` copiés de `makedotfun/sharpe-climb` (MIT, make.fun).

### Balayage complet sur les 32 échantillons publics (`--public`, head 6,700 / gross 0,547)

55 variantes (26 réglages unitaires, 10 fenêtres momentum, 10 combinaisons, `base`), SE 0,02–0,05.
Top mesuré : OUTER_HEAD_W 0,5 +0,080 ; REFERENCE 65 +0,067 ; BAND 1,8 +0,065 ; OUTER_HEAD_W 0,7 +0,062 ;
NO_DRIFT 0,1 +0,050 ; LASTING 0,6 +0,046 ; RAW_HEAD_W 0,35 +0,045 ; PRIM_MOM 0,12 +0,042 ; SP_TILT 8 +0,039 ;
ANCHOR_W 0,45 +0,032 ; HEAD_ANCHOR 0,3 +0,039. Pires : ANCHOR_W 0,0 −0,175 ; ANCHOR_W 0,1 −0,131 ; EVERY_24 −0,114 ;
GROSS_BONUS x2 −0,069 ; EVERY_6 −0,070. `EXEC_GAMMA_22/31` = 0,000/SE 0,000 (constante non utilisée dans execution.js).

Combinaisons (les gains s'additionnent sur public) : combo_all10 (OUTER_HEAD_W 0,5 + REFERENCE 65 + BAND 1,8 +
NO_DRIFT 0,1 + LASTING 0,6 + ANCHOR_MOM 0,1 + SP_TILT 8 + SP_HL 240 + ANCHOR_W 0,45 + RAW_HEAD_W 0,35)
**+0,165 (SE 0,053, 3,1σ)** ; combo_all8 +0,139 ; combo_top5 +0,114 ; combo_band_ref +0,095.

**Vérification sur les 256 rotations** (`desk/results-256-combo-all10.json`) : combo_all10 → head 5,50 vs
cand 5,44 → **Δ̂ −0,058, SE 0,028, t −11,94**, Δ̂(2× coûts) −0,059, gross 0,514, peek −0,000, Δ_s −0,057 →
**REFUSED, 0 point**. Le gain public était du bruit d'échantillon : la barre réelle (Δ ≥ marge + 4,25·SE ≈ 0,42)
n'a été approchée par aucune des ~85 variantes testées.

Conclusion : le head `314aa82` est un optimum local très serré ; aucun changement testé ne franchit la barre.
Le round `desk-sharpe-climb-20261224` (deadline 2026-12-31 12:00 UTC, head inchangé) reste ouvert.

### NovaDrift Fusion — étape A (double fenêtre drift + amortissement adaptatif)

Implémentation dans `variants/novadrift/` (copie du head ; seul `drift.js` change) :
- second accumulateur de drift à demi-vie 264 h (`DRIFT_DECAY_L`, `driftNumL/denL`) mis à jour avec les mêmes poids robustes que le court (144 h) ;
- `st.spDev` = EMA de (spread − emaSp)² ; `stab = 1/(1 + spDev/1e-4)` ;
- poids long adaptatif `wLong = 0,5 + 0,4·(stab − 0,5)` (0,3–0,7) : μ = (1−wLong)·μS + wLong·μL ;
- amortissement `nu` modulé par la stabilité : `× (0,6 + 0,8·stab)`.

Mesures : public 32 → Δ̂ **+0,055** (SE 0,023), gross 0,545, floors OK. 256 rotations
(`desk/results-256-novadrift.json`) → Δ̂ **+0,016** (SE 0,012), t −22,3, gross 0,480 → **REFUSED (floors), 0 pt**.
Balayage des 5 réglages internes de NovaDrift (13 variantes, public) : meilleur `nd_amp_0.8`
(wLong = 0,5 + 0,8·(stab−0,5)) **+0,069** (SE 0,032) ; sur 256 rotations
(`desk/results-256-novadrift-amp08.json`) → Δ̂ **+0,024** (SE 0,013), t −19,4, gross 0,481 → REFUSED, 0 pt.
Balayage drift avant écriture (20 réglages : demi-vies 96–432, BETA_MIX, ROBUST_NU, SP_HL/SP_TILT drift, NU/S0,
CONF_MAX, DEPTH_BETA) : max **+0,061** (NU_COEF 0,02).

Bilan : **~100 variantes testées, 0 point**. Aucune n'a approché la barre (Δ̂ ≥ marge + 4,25·SE ≈ 0,42 public,
0,33 rotations). Les gains observés sur public sont du bruit (ils divisent par ~3 sur les rotations).

### Piste structurelle : réversion après saut / choc de profondeur (résultat négatif, 32 échantillons)

Étude d'événements (32 échantillons, rendement futur démoyené) :
- saut HAUT > 3σ en 1 h → −0,30 % à 6 h (t −2,31), −0,55 % à 24 h (t −2,51, n 259), −0,48 % à 48 h (t −1,63) ;
- saut BAS < −3σ → +0,10 % à 6 h (t 0,79), −0,17 % à 24 h (t −0,76) : rien ;
- choc de profondeur (|z| > 3 sur log profondeur) → aucun signal (|t| < 0,6, n 21-22).
Backtest du sleeve réversion post-saut haussier (poids −1 pendant 12/24/48 h, coûts 5 bps/turnover) :
Sharpe moyen **négatif** dans tous les réglages (thr 2,5 : −0,69/−1,09/−1,25 ; thr 3,0 : −0,07/−0,77/−0,96 ;
thr 3,5 : −0,56/−0,93/−1,82). Le signal brut ne paie pas ses coûts → non intégrable.

**Bilan final : ~100 variantes + 2 pistes structurelles (NovaDrift, réversion après saut) → 0 point.**

### Fenêtre 504 h, wind-down et coûts (session du 2026-12-25)

Le harnais local ne score que 336 h (`--public` ou rotations) : dans `joint-book.js`,
`left = min(1, max(0.1, (WINDOW - elapsed) / WIND_DOWN))` avec `elapsed ≤ 335` reste à 1, donc le wind-down
(`WIND_DOWN = 100`, actif à partir de `elapsed = 404`) ne se déclenche **jamais** localement.

**Outil** : `scripts/make_long_samples.py <src> <dst> [self|next]` construit 32 chemins de 672 h
(168 chauffe + 504 scorées, schéma `sharpe-climb/sample/v1`), utilisables tels quels avec
`node scripts/desk_test.mjs --candidate <dir> --public --data <dst> --cache <tmp>`.

| jeu 672 h | construction | head Sharpe | gross | investi |
|---|---|---|---|---|
| `self` | chaque échantillon prolongé par ses propres heures 168..335 (continu) | **9,30** | 0,598 | 99,6 % |
| `next` | prolongé par les heures 168..335 de l'échantillon (i+1) % 32 | **4,45** | 0,589 | 99,6 % |

En mode `next`, les 168 h ajoutées donnent un Sharpe de **≈ 0,45** (moyenne 0,10 bp/h) alors que les mêmes heures en
auto-collé donnent 8–20 : l'état du head (drift, anchor, QP, chall) adhère au marché et met plus de 168 h à se
réadapter à un autre échantillon. Un collage entre échantillons ne juge donc pas une stratégie ; le mode `self` est
l'approximation retenue (répétition de données, à lire comme un proxy de la fenêtre 504 h, pas comme le desk).

**Wind-down sur `self`** (32 chemins, marge c = 0,465) :

| variante | Δ̂ | SE | verdict |
|---|---|---|---|
| retiré (`left = 1`) | +0,016 | 0,020 | refusé (t −22,5) |
| `WIND_DOWN = 252` | +0,034 | 0,042 | refusé (t −10,2) |
| `WIND_DOWN = 504` | +0,008 | 0,104 | refusé (t −4,4) |
| `WIND_DOWN = 50` | +0,012 | 0,016 | refusé (t −27,6) |

Le wind-down est un levier quasi nul (|Δ̂| ≤ 0,04) : ce n'est pas la piste à creuser.

**Coûts** (32 échantillons publics, 16 128 h scorées, head) : mouvement brut 1,075 bp/h, coût 0,156 bp/h
(14,5 %), net 0,919 bp/h. Le turnover est concentré sur deux heures : `j % 24 = 0` (3,11 % du book, 1,58 bp de coût)
et `j % 24 = 12` (2,00 %, 1,04 bp) ; les 22 autres heures ≈ 0. Chaque bp/h de moyenne vaut ≈ +5 de Sharpe annualisé.

| variante (public) | Δ̂ | note |
|---|---|---|
| `EVERY = 24` | −0,114 | |
| `EVERY = 6` | −0,070 | |
| décision décalée (`(hourOfDay + 6) % 12`) | −0,147 | |
| `HOLD = 100` | −0,010 | turnover 1,24× |
| `HOLD = 45` | +0,017 | gross 0,474 → plancher échoué |
| `BAND_BASE = 0,035` | −0,016 | |
| `BAND_BASE = 0,016` | −0,028 | |

Réduire la fréquence ou élargir la bande ne rend pas le coût : toutes ≤ 0 (ou plancher échoué).

**Ce qui est déjà acquis par le head (rien à y gagner)** :
- exposition : β du book sur le marché 0,009, R² 0,1 %, Σw moyen 0,008 (|β| ≤ 0,04 par heure de jour) → déjà neutre ;
- volatilité : Sharpe par décile de vol réalisée passée (24 h) = 4,5 / 7,6 / 8,9 / 5,8 / 5,5 / 6,5 / 2,6 / 12,0 / 6,8 / 7,0
  et gross 0,71 → 0,46 : le book est déjà contra-cyclique, cohérent avec le refus du vol-targeting ;
- heure de la journée : aucune heure significative (|t| ≤ 3,4 sur 24 tests ; max h2 +3,19 bp t 3,38, h8 +3,02 t 2,86).

**IC transversal multi-horizons** (32 échantillons, Spearman par heure, t sur 32 chemins) : le momentum est fort à
72–168 h — `ret168` : 0,039 (6 h) / 0,082 (24 h) / 0,150 (72 h) / 0,212 (168 h) ; `ret336` : 0,052 / 0,107 / 0,188 ;
`ret72` : 0,023 / 0,057 / 0,103 / 0,180. Le reste est faible : `hl24` ≤ 0,028, `co` ≤ 0,022, `gap` ≤ 0,006,
`dlogdep24` ≤ 0,035, `spread` −0,014 à −0,089 (et `ret336` à 168 h non calculable, fenêtre tronquée).
Variantes « part momentum » (public) : `ANCHOR_MOM 0,35` +0,001 ; `PRIM_MOM 0,15` **+0,078** (turnover 1,00×,
planchers ok) ; `MOM_DAMP 0,75` −0,002 ; `MOM_DAMP 0,30` +0,012 ; combo `ANCHOR_MOM 0,35 + PRIM_MOM 0,15` +0,021.
Toutes très loin de la barre (Δ ≥ 0,42 public).

**Bilan 2026-12-25 : 21 runs de variantes cette session (5 wind-down sur `next`, 4 sur `self`, 7 coût/fréquence,
5 momentum) → 0 point. Total ≈ 120 variantes mesurées, 0 crédit.**
