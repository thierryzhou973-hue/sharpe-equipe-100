# Prompt de reprise — agent suivant (dépôt sharpe-equipe-100)

Tu reprends un travail entamé sur le dépôt `thierryzhou973-hue/sharpe-equipe-100`
(branche `main`, HEAD `efe8351` au moment d'écrire ce prompt). Réponds **en français**.
Annonce l'action avant de l'exécuter, n'affirme que ce qui est mesuré, et marque « non vérifié » sinon.

## Objectif

La stratégie du dépôt (celle de « l'équipe 100 ») doit passer le **test du desk make.fun**
(`makedotfun/sharpe-climb`) : 256 marchés synthétiques, candidat contre le head actuel
(`aafda5b`, stratégie `314aa82`, nos 17 fichiers racine `desk/head/*.js` identiques),
test apparié Ledoit–Wolf, grappes = chemins.

L'utilisateur exige un **score total ≥ 10,5 points**. Ce n'est pas atteint : le score mesuré
est **0 point** (toutes les variantes testées ont été REFUSED). Tu dois trouver des changements
crédités qui cumulent ≥ 10,5 pts.

## Règles réelles du desk (mesurées, à ne pas re-découvrir)

- Δ̂ = Ŝ_cand − Ŝ_head (annualisé √8760), marge c = max(0,10 ; 5 % × max(Ŝ_head, 0)) → **0,335** quand Ŝ_head ≈ 6,70.
- Accepté si **t = (Δ̂ − c)/SE ≥ 4,25** (6,5 si |Ŝ_head| > 25) et Δ̂ > 0 à coûts doublés (si turnover > 1,5× head → tout le test rejoué à 2×).
- Autres conditions : gross moyen ≥ 0,5, investi ≥ 50 % des heures scorées, peek ic_hour ≤ 0,15, déterministe.
- Code gate : pas de Date/process/Math.random, complexité ≤ 20, ≤ 300 lignes/fichier, ≤ 8 fichiers `strategy/**/*.js` + `docs/changes/*.md`.
- Classes du gain rétréci Δ_s = Δ̂·τ²/(τ²+SE²), τ = 0,25 : w1 < 0,25 ≤ w2 < 0,5 ≤ w3 < 1 ≤ w5 < 2 ≤ w8 ; **points = 1, 2, 3, 5, 8**.
- **Un crédit atterrit dans le repo et devient le nouveau head** (stale_base si on repart de l'ancien).
  Un seul changement plafonne à 8 pts → 10,5 pts exige **au moins deux changements crédités successifs**
  (ex. w8+w3 = 11, w5+w3+w3 = 11, 4×w3 = 12).
- Round ouvert : `desk-sharpe-climb-20261224`, deadline **2026-12-31T12:00:00Z**, head inchangé.
  API : `https://make.fun/api/competitions/desk-sharpe-climb-20261224` (leaderboard `/leaderboard?page=1`).
  Le round du 17 déc. est clôturé (`metrics_withheld: true`).
- Le générateur des 256 chemins est **privé** (prior + clé cachés). Seuls 32 échantillons publics
  (`desk/samples/sample-00..31.json`, 504 h : 168 chauffe + 336 scorées) sont disponibles.

## Ce qui existe déjà dans le dépôt

- `desk/engine.mjs` — moteur officiel copié (MIT) ; `desk/head/` — head figé (17 fichiers) ; `desk/samples/` — 32 échantillons.
- `scripts/desk_test.mjs` — harnais local :
  - `--candidate <fichier index.js OU dossier strategy>` (répétable), `--k` (défaut 256), `--seed` 20261224,
    `--data desk/samples`, `--head desk/head`, `--json <out>`, `--cache desk/cache`, `--quiet`, `--public`.
  - Sans `--public` : 256 chemins = 32 échantillons × 8 rotations de 24 h (offsets 0, 336, 360, 384, 408, 432, 456, 480).
  - `--public` : les 32 échantillons tels quels (head Sharpe 6,700 ; gross 0,547 ; ~2-3 s/candidat).
  - Sur les 256 rotations, head = 5,496 et gross 0,483 (< 0,5 → planchers échoués) : jeu un peu décalé.
- `variants/index.patched.js` (vol-targeting, refusé −0,088, t −20,65), `variants/index.baseline.js` (head).
- `variants/novadrift/` — copie complète du head avec `drift.js` modifié (double fenêtre 144 h + 264 h, amortissement adaptatif).
- `desk/results-256-*.json` — sorties JSON des runs : voltarget, combo-all10, novadrift, novadrift-amp08.
- `docs/DESK-TEST.md` — toutes les règles, méthodes, tableaux de résultats mesurés, commandes.
- `desk/cache/` (ignoré par git) — caches des books head.

## Résultats mesurés déjà obtenus (ne pas refaire)

- `variants/index.patched.js` vol-targeting : Δ̂ −0,103 public / −0,088 rotations, t −20,65, planchers échoués → 0 pt.
- Balayage unitaire 26 réglages (rotations 32) : max +0,090 → 0 pt.
- Balayage 55 variantes en `--public` : top OUTER_HEAD_W 0,5 +0,080 ; REFERENCE 65 +0,067 ; BAND 1,8 +0,065 ;
  pires ANCHOR_W 0,0 −0,175 ; ANCHOR_W 0,1 −0,131 ; EVERY_24 −0,114. Aucun ≥ 0,42 (seuil public effectif).
- Combos : combo_all10 (OUTER_HEAD_W 0,5 + REFERENCE 65 + BAND 1,8 + NO_DRIFT 0,1 + LASTING 0,6 + ANCHOR_MOM 0,1 +
  SP_TILT 8 + SP_HL 240 + ANCHOR_W 0,45 + RAW_HEAD_W 0,35) = **+0,165** (SE 0,053) en public MAIS
  **−0,058 (SE 0,028, t −11,94) sur 256 rotations** → REFUSED, bruit d'échantillon.
- Balayage des 20 réglages de `drift.js` : max +0,061 (NU_COEF 0,02).
- NovaDrift étape A : +0,055 public / +0,016 rotations (t −22,3, gross 0,480) → REFUSED.
  Variante `nd_amp_0.8` : +0,069 public / +0,024 rotations → REFUSED.
- Étude d'événements : saut haussier > 3σ → −0,55 % à 24 h (t −2,51) mais sleeve backtesté Sharpe **négatif**
  après coûts (−0,77 à −1,09). Choc de profondeur : aucun signal.
- Constantes non utilisées dans `execution.js` : `EXEC_GAMMA_22/31` donnent 0,000/SE 0,000 (constante morte).

## Ce qui reste à faire / pistes non explorées

1. Lire `docs/DESK-TEST.md` en entier puis `desk/engine.mjs` et `desk/head/*.js` avant toute modification.
2. Le head est un optimum local très serré : ~100 variantes testées, aucune au-dessus de +0,1 sur public.
   Piste non abordée : une modification **structurelle** d'un module (pas du réglage de constante) :
   - `joint-book.js` (AVERSION/REFERENCE/EVERY/HOLD — le wind-down est inactif sur nos 336 h scorées car il
     ne s'active qu'après 404 h : à exploiter peut-être autrement) ;
   - `challenger.js` / `challenger-state.js` (challenger QP, DIAG_BETA, CORR240_W, SP_HL, SP_TILT, CM_BASE, CM_ADAP) ;
   - `execution.js` (BAND, STEP_DAY, HEAD_ANCHOR, SYNC_GAMMA, JS_MULT, FEE_MULT) ;
   - `volatility.js`, `pair.js`, `drift-phases.js`, `anchor.js`, `posterior.js`, `reversal.js`, `trend-level.js`.
3. Pour un candidat : d'abord `--public` (rapide), puis `--k 256` pour le verdict. Barre : Δ̂ ≥ 0,42 public
   (≈ 0,33 rotations) et t ≥ 4,25. Un gain public qui s'effondre sur rotations = bruit.
4. Ne jamais crier victoire sans run complet : `node scripts/desk_test.mjs --candidate <dossier> --k 256 --json out.json`.
5. Commiter chaque étape mesurée dans le dépôt (docs + JSON de résultats + variante) et pousser sur `origin main`.
6. Clés API : jamais dans git ni en mémoire ; fichier chmod 600 uniquement.

## Commandes utiles

```bash
cd /home/user/Doubao/chats/38435710168663042/sharpe-equipe-100
node scripts/desk_test.mjs --k 32 --public --candidate variants/novadrift --cache /tmp/deskcache-rot
node scripts/desk_test.mjs --k 256 --candidate variants/novadrift --cache /tmp/deskcache-rot --json out.json
git status -sb && git log --oneline -5
```

Le script de balayage `/tmp/sweep_run.py` (créé à la volée) n'est pas dans le dépôt : à recréer si besoin
(spec JSON `{nom: [[fichier, ancien, nouveau], ...]}` → copie `desk/head` dans `/tmp/sweepX/<nom>`, applique les
remplacements, lance `desk_test.mjs` avec `--json`, lit `results[0].test.delta`, `results[0].points`).

## Rappel important

L'objectif « 10,5 points » n'a jamais été mesuré, même approché : le maximum obtenu est +0,165 de Δ̂ sur
public (refusé sur rotations). Sois honnête avec l'utilisateur : ne promets pas un score qui n'est pas mesuré.

## Mise à jour 2026-12-25 (session agent — toujours 0 point)

- **Vérifié via l'API make.fun** : la seule soumission de `thierryzhou973-hue` (« Lucid Helix 239FM »,
  `01a2a9ba-bf17-7674-8abf-1728e8fd93df`, 2026-12-24T20:25:17Z) est `finished`, `points: 0`,
  `reasons: ["below_min_points"]`. Leaderboard : 4 531 entrées, toutes à 0 point. Rien ne confirme un score de 10.
- **Nouveau** : `scripts/make_long_samples.py` fabrique 32 chemins **168 + 504 h** (fenêtre réelle du desk).
  Mode `self` (auto-collé, continu) : head Sharpe **9,30**, gross 0,598. Mode `next` (collé sur l'échantillon
  suivant) : head Sharpe 4,45 car l'état du head adhère au marché (168 h ajoutées à Sharpe ≈ 0,45 en `next`
  contre 8–20 en `self`). Utiliser `self` pour toute mesure à 504 h :
  `python3 scripts/make_long_samples.py desk/samples /tmp/long_self self` puis
  `node scripts/desk_test.mjs --candidate <dir> --public --data /tmp/long_self --cache /tmp/deskcache-self`.
- **Wind-down testé sur 504 h** : retirer le wind-down +0,016 ; WIND_DOWN 252 +0,034 ; 504 +0,008 ; 50 +0,012
  (marge 0,465) → **refusé, 0 pt**. Ce n'est pas un levier.
- **Coût/fréquence** (public) : EVERY 24 −0,114 ; EVERY 6 −0,070 ; phase +6 −0,147 ; HOLD 100 −0,010 ;
  HOLD 45 +0,017 (plancher gross 0,474 échoué) ; BAND_BASE 0,035 −0,016 ; 0,016 −0,028 → 0 pt.
- **Momentum** (IC transversal 0,15–0,21 à 72–168 h) : ANCHOR_MOM 0,35 +0,001 ; PRIM_MOM 0,15 +0,078 (meilleur
  de la session, toujours < 0,42) ; MOM_DAMP 0,75 −0,002 ; 0,30 +0,012 ; combo +0,021 → 0 pt.
- **Déjà acquis, rien à gagner** : book β 0,009 / R² 0,1 % (neutre) ; Sharpe plat sur les déciles de vol
  (4,5→12,0) avec gross 0,71→0,46 (contra-cyclique) ; aucune heure de journée significative (|t| ≤ 3,4).
- **Total session : 21 runs de variantes, 0 point.** Détail dans `docs/DESK-TEST.md` (section « Fenêtre 504 h »).