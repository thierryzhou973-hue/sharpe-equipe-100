"""Chemins « longs » de 672 h (168 h de chauffe + 504 h scorées, comme le desk) à partir des 32 échantillons
publics de 504 h (168 + 336). Le harnais local ne voit que 336 h scorées : le wind-down de `joint-book.js`
(actif à partir de elapsed 404) ne s'y déclenche jamais.

Modes :
  self (défaut) — chaque échantillon i est prolongé par ses propres heures 168..335 (les 168 h scorées de sa
                   seconde moitié), prix recollés au dernier close (facteur par symbole). Chemin continu : c'est
                   l'approximation retenue pour tester une fenêtre de 504 h.
  next          — prolongé par les heures 168..335 de l'échantillon (i+1) % 32. Mesuré : le head s'effondre
                   (Sharpe ≈ 0,45 sur les 168 h ajoutées contre 13–20 en auto-collé) car son état (drift, anchor,
                   QP) adhère au marché : ne pas utiliser pour juger une stratégie, seulement pour étudier
                   l'adaptation à un changement de régime.

Sortie : <dest>/sample-XX.json, même schéma sharpe-climb/sample/v1, utilisable tel quel :
  python3 scripts/make_long_samples.py desk/samples /tmp/long_self
  node scripts/desk_test.mjs --candidate desk/head --public --data /tmp/long_self --cache /tmp/deskcache-self
"""
import json
import os
import sys

_src = sys.argv[1] if len(sys.argv) > 1 else "desk/samples"
_dst = sys.argv[2] if len(sys.argv) > 2 else "/tmp/long_samples"
_mode = sys.argv[3] if len(sys.argv) > 3 else "self"

WARM, WINDOW, FULL = 168, 504, 504
ADD = WARM + WINDOW - FULL  # 168 heures à ajouter

names = sorted(n for n in os.listdir(_src) if n.startswith("sample-") and n.endswith(".json"))
samples = [json.load(open(os.path.join(_src, n))) for n in names]
K = len(samples)
os.makedirs(_dst, exist_ok=True)

# mode self : chaque échantillon se prolonge lui-même ; mode next : par l'échantillon suivant en anneau
partner = [(i + 1) % K for i in range(K)] if _mode == "next" else list(range(K))

for i, a in enumerate(samples):
    b = samples[partner[i]]
    out = {
        "schema": a["schema"], "prior": a.get("prior"), "label": f"long-{i:02d}", "start": a["start"],
        "warmup": WARM, "window": WINDOW, "symbols": a["symbols"], "pools": {}, "bars": {},
    }
    for pn in a["pools"]:
        out["pools"][pn] = {
            "o": list(a["pools"][pn]["o"]) + b["pools"][pn]["o"][WARM:WARM + ADD],
            "c": list(a["pools"][pn]["c"]) + b["pools"][pn]["c"][WARM:WARM + ADD],
        }
    for s in a["symbols"]:
        sym = s["symbol"]
        sa, sb = a["bars"][sym], b["bars"][sym]
        f = sa["c"][-1] / sb["o"][WARM]
        col = {k: list(sa[k]) for k in ("o", "h", "l", "c")}
        col["filled"] = list(sa.get("filled", []))
        for k in range(WARM, WARM + ADD):
            for key in ("o", "h", "l", "c"):
                col[key].append(max(1, int(round(sb[key][k] * f))))
        # une heure « filled » doit répéter le close précédent, et son indice est décalé de FULL - WARM
        col["filled"] += [FULL + (k - WARM) for k in sb.get("filled", []) if WARM <= k < WARM + ADD]
        out["bars"][sym] = col
    json.dump(out, open(os.path.join(_dst, f"sample-{i:02d}.json"), "w"))

print(f"{K} chemins {WARM}+{WINDOW} h écrits dans {_dst} (mode {_mode})")