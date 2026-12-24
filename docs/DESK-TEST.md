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
