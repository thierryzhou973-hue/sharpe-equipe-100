#!/usr/bin/env python3
"""Génère index.md à partir du dépôt et de sharpe-equipe-100.zip (stdlib uniquement)."""
import re, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ZIP = ROOT / "sharpe-equipe-100.zip"

def titre(md: str) -> str:
    for line in md.splitlines():
        s = line.strip()
        if s and not s.startswith("#"):
            return s[:110]
        if s.startswith("#"):
            return s.lstrip("# ").strip()[:110]
    return ""

def main() -> None:
    z = zipfile.ZipFile(ZIP)
    names = z.namelist()
    S = {int(m.group(1)): n for n in names if (m := re.fullmatch(r"sharpe-100/S(\d+)\.md", n))}
    D = {n: j for n in names if (j := n.startswith("sharpe-discussion100/"))}
    modules = sorted(p.name for p in ROOT.glob("*.js"))
    docs = sorted(n for n in names if n.startswith("repo-sharpe/docs/"))

    out = ["# Index — sharpe-equipe-100", "",
           "Généré par `scripts/build_index.py`. Source : dépôt + `sharpe-equipe-100.zip` (417 entrées).", ""]

    out += ["## 1. Stratégie (code exécutable, racine)", "",
            f"{len(modules)} modules ES (`node tests/smoke.test.mjs`) :", "",
            "| Fichier | Lignes | Octets |", "|---|---:|---:|"]
    for m in modules:
        p = ROOT / m
        out.append(f"| `{m}` | {len(p.read_text().splitlines())} | {p.stat().st_size} |")
    out += ["", "Variantes dans le zip : `repo-sharpe/strategy/index.js.baseline`, `index.js.patched` "
            "(vol-targeting 1,5 %/h, lookback 48 h, scaler borné 0,3–1,0).", "",
            "Docs de changements :", ""]
    for d in docs:
        out.append(f"- `{d.split('repo-sharpe/')[-1]}`")
    out.append("")

    out += ["## 2. Propositions (sharpe-100)", "",
            "| # | Statut | Octets | Titre |", "|---:|---|---:|---|"]
    n_ok = n_vide = n_abs = 0
    for i in range(1, 101):
        n = S.get(i)
        if not n:
            n_abs += 1
            out.append(f"| S{i} | manquant | — | — |")
            continue
        data = z.read(n).decode("utf-8", "replace")
        if not data.strip():
            n_vide += 1
            out.append(f"| S{i} | vide | 0 | — |")
        else:
            n_ok += 1
            t = titre(data).replace("|", "\\|")
            out.append(f"| S{i} | ok | {len(data.encode())} | {t} |")
    out += ["", f"Bilan : **{n_ok} non vides**, {n_vide} vides, {n_abs} manquants (sur 100).", ""]

    out += ["## 3. Discussions (sharpe-discussion100)", "", "| Tour | Fichiers | Vides | Manquants |", "|---|---:|---:|---|"]
    for t in ("T1", "T2", "T3"):
        have = {int(m.group(1)): n for n in names if (m := re.fullmatch(rf"sharpe-discussion100/{t}-M(\d+)\.md", n))}
        vides = sum(1 for n in have.values() if not z.read(n).strip())
        out.append(f"| {t} | {len(have)}/100 | {vides} | {100 - len(have)} |")
    # incohérence n° déclaré vs nom de fichier
    mism = 0
    for n in names:
        if not n.startswith("sharpe-discussion100/"):
            continue
        m = re.match(r"sharpe-discussion100/(T\d)-M(\d+)\.md", n)
        txt = z.read(n).decode("utf-8", "replace")
        mm = re.search(r"Membre\s*#?\s*(\d+)\s*/\s*100", txt[:200])
        if m and mm and int(mm.group(1)) != int(m.group(2)):
            mism += 1
    out += ["", f"Incohérences « Membre #X » déclaré ≠ nom de fichier : **{mism}** fichier(s).", ""]

    out += ["## 4. Transcript et fichiers racine", ""]
    tr = (ROOT / "transcript.md").read_text().splitlines()
    lignes = [l for l in tr if re.match(r"^M\d+:", l)]
    vides = sum(1 for l in lignes if not l.split(":", 1)[1].strip())
    out += [f"- `transcript.md` : {len(lignes)} tours, {vides} vides, {len({l.split(':')[0] for l in lignes})} membres distincts.",
            "- `propositions-100.md` : version consolidée (230 Ko) des propositions.",
            "- `discussion-100.md` : version consolidée (431 Ko) de la discussion.",
            "- `sharpe-equipe-100.zip` : 417 entrées (dont 146 fichiers vides) — archive d'origine non modifiée.", ""]
    out += ["## 5. Modifications apportées", "",
            "- 8 modules manquants recopiés du zip vers la racine (`challenger-state.js`, `drift.js`, `drift-phases.js`, `pair.js`, `prng.js`, `reversal.js`, `trend-level.js`, `universe.js`) → `index.js` importe enfin la stratégie complète.",
            "- `package.json` (type module) + `tests/smoke.test.mjs` : la stratégie tourne sur 1 200 h de flux synthétique, 1 033 heures avec poids, gross max 0,999998.",
            "- `index.md` (ce fichier) généré par `scripts/build_index.py`.", ""]
    (ROOT / "index.md").write_text("\n".join(out), encoding="utf-8")
    print("index.md écrit :", n_ok, "ok,", n_vide, "vides,", n_abs, "manquants, mismatches:", mism)

if __name__ == "__main__":
    main()
