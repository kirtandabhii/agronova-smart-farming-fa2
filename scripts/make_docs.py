"""Turn validation/results.json into the written evidence the brief asks for.

Writes:
  docs/formatted-outputs.md   Step 4: raw Gemini output vs the cleaned, formatted answer with a "why" per step
  docs/validation.md          Step 5: scores, source comparisons, parameter tests, what changed
  docs/img/scores.png         v1 vs v2 checklist scores per farm (matplotlib)
  docs/img/temperature.png    temperature test chart (matplotlib)

Run:  python scripts/make_docs.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from krishi.checks import CHECKLIST  # noqa: E402
from krishi.config import COUNTRY_NAMES, FEATURES, LANGUAGES  # noqa: E402

V = ROOT / "validation"
DOCS = ROOT / "docs"
IMG = DOCS / "img"
BASIS = {"forecast": "forecast", "past_rain": "past rain", "soil_moisture": "soil moisture", "temperature": "temperature",
         "crop_stage": "crop stage", "soil_type": "soil type", "water_source": "water source", "preference": "farmer's preference",
         "local_practice": "local practice", "photo": "photo"}
INK, SPROUT, WATER, PAPER, MUTED, LINE = "#231c14", "#2e6a3b", "#2c5e88", "#f2ede1", "#6a5d4d", "#d9cfbc"


def load():
    res = json.loads((V / "results.json").read_text(encoding="utf-8"))
    notes = json.loads((V / "source_notes.json").read_text(encoding="utf-8")) if (V / "source_notes.json").exists() else {}
    changes = json.loads((V / "changes.json").read_text(encoding="utf-8")) if (V / "changes.json").exists() else []
    return res, notes, changes


def mark(c):
    return "✅" if c["passed"] else "❌"


def checks_row(checks):
    by = {c["id"]: c for c in checks}
    return " | ".join(mark(by[k["id"]]) if k["id"] in by else "–" for k in CHECKLIST)


def formatted(case) -> str:
    a = case["v2"]["advice"]
    out = [f"**{a['headline']}**", "", f"> {a['situation']}", ""]
    for i, s in enumerate(a["steps"], 1):
        basis = ", ".join(BASIS.get(b, b) for b in s["based_on"])
        out.append(f"{i}. **{s['action']}** _({s['when']})_  ")
        out.append(f"   *Why:* {s['why']}  ")
        out.append(f"   *Based on:* {basis}")
    out += ["", f"- **Don't:** {a['avoid']}", f"- **Get help if:** {a['get_help_if']}",
            f"- **Confidence:** {a['confidence']} ({a['confidence_reason']})"]
    return "\n".join(out)


def write_formatted(res, notes):
    lines = ["# Step 4 · Formatted outputs with reasoning", "",
             "[← Back to README](../README.md)", "",
             "Six real questions from the pilot farms. For each one: the raw Gemini reply to the FA-1 prompt, then the "
             "same question answered by the FA-2 pipeline, which formats every reply as a headline, numbered steps, a "
             "**why** for each step and the data it rests on. The app renders this same structure as cards.", "",
             f"Generated {res['generated']} by `scripts/run_validation.py` (models: {res['models']['advice']}).", ""]
    for c in res["cases"]:
        lang = LANGUAGES.get(c["lang"], c["lang"])
        lines += [f"## {c['farmer']} · {c['place']}, {COUNTRY_NAMES.get(c['country'], c['country'])}", "",
                  f"**Topic:** {FEATURES.get(c['feature'], c['feature'])} · **Language:** {lang}", "",
                  f"**Question:** “{c['question']}”", "",
                  "<details><summary>Raw reply to the FA-1 prompt (v1, free text, no live data)</summary>", "",
                  "```text", c["v1"]["text"].strip(), "```", "", "</details>", "",
                  f"**Formatted reply (v2) · {c['v2']['score']}/6 checks**", "", formatted(c), ""]
        if c["lang"] != "en" and notes.get(c["id"], {}).get("english"):
            lines += [f"<details><summary>English meaning (translated for this report)</summary>\n\n{notes[c['id']]['english']}\n\n</details>", ""]
    (DOCS / "formatted-outputs.md").write_text("\n".join(lines), encoding="utf-8")


def write_validation(res, notes, changes):
    cases = res["cases"]
    n = len(cases)
    v1 = sum(c["v1"]["score"] for c in cases) / n
    v2 = sum(c["v2"]["score"] for c in cases) / n
    head = " | ".join(k["label"] for k in CHECKLIST)
    lines = ["# Step 5 · Model validation and optimization", "", "[← Back to README](../README.md)", "",
             f"Six farms in {len({c['country'] for c in cases})} countries and {len({c['lang'] for c in cases})} languages. "
             "Each question was asked with the FA-1 prompt (**v1**) and the optimized FA-2 pipeline (**v2**), scored on the "
             "[feedback checklist](feedback-checklist.md), and compared by hand with a trusted agricultural source.", "",
             f"**Average checks passed: v1 {v1:.1f}/6 → v2 {v2:.1f}/6.**", "",
             "![v1 vs v2 checklist scores per farm](img/scores.png)", "",
             "## Scoreboard", "", f"| Farm | Prompt | {head} | Score |", "|---|---|" + "---|" * len(CHECKLIST) + "---|"]
    for c in cases:
        name = f"{c['farmer']} ({c['place'].split(',')[0]}, {LANGUAGES.get(c['lang'], c['lang']).split(' (')[0]})"
        lines.append(f"| {name} | v1 | {checks_row(c['v1']['checks'])} | **{c['v1']['score']}/6** |")
        lines.append(f"| | v2 | {checks_row(c['v2']['checks'])} | **{c['v2']['score']}/6** |")
    lines += ["", "## Compared with trusted sources", ""]
    for c in cases:
        s = notes.get(c["id"], {})
        if not s:
            continue
        verdict = {"match": "✅ matches", "partial": "🟡 partly matches", "miss": "❌ doesn't match"}
        lines += [f"### {c['farmer']} · {c['place']}", "",
                  f"- **Question:** {c['question']}",
                  f"- **Source:** [{s.get('name')}]({s.get('url')})",
                  f"- **What the source says:** {s.get('says')}",
                  f"- **v1:** {verdict.get(s.get('v1_verdict'), '–')} · **v2:** {verdict.get(s.get('verdict'), '–')}",
                  f"- **What we found:** {s.get('notes')}",
                  f"- **What we changed:** {s.get('changed')}", ""]
    P = res.get("params", {})
    pn = notes.get("_params", {})
    if P:
        lines += ["## Parameter tests", "", pn.get("note", ""), "",
                  "![Temperature test](img/temperature.png)", "",
                  "| Temperature | Agreement between 2 runs | Average checks passed |", "|---|---|---|"]
        for t in P.get("temperature", []):
            lines.append(f"| {t['t']} | {round(t['overlap'] * 100)}% | {t['avg_score']}/6 |")
        lines += ["", pn.get("temperature_finding", ""), "", "| max_output_tokens | Language | Result | Tokens used |", "|---|---|---|---|"]
        for k in P.get("tokens", []):
            lines.append(f"| {k['max']} | {LANGUAGES.get(k['lang'], k['lang'])} | {'complete' if k['complete'] else k.get('error', 'cut off')} | {k.get('tokens_out', '–')} |")
        lines += ["", pn.get("tokens_finding", ""), ""]
    if changes:
        lines += ["## What we changed (v1 → v2)", "", "| # | Change | Why | Fixes |", "|---|---|---|---|"]
        for i, ch in enumerate(changes, 1):
            lines.append(f"| {i} | **{ch['title']}** | {ch['detail']} | {ch['fixes']} |")
        lines.append("")
    if notes.get("_reviewer"):
        lines += ["## About the AI reviewer", "", notes["_reviewer"], ""]
    (DOCS / "validation.md").write_text("\n".join(lines), encoding="utf-8")


def style(ax):
    ax.set_facecolor(PAPER)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    for s in ("left", "bottom"):
        ax.spines[s].set_color(LINE)
    ax.tick_params(colors=INK, labelsize=10)


def charts(res):
    IMG.mkdir(parents=True, exist_ok=True)
    cases = res["cases"]
    labels = [f"{c['farmer'].split()[0]}\n{c['place'].split(',')[0]}" for c in cases]
    fig, ax = plt.subplots(figsize=(9, 3.8), dpi=160)
    fig.patch.set_facecolor(PAPER)
    style(ax)
    x = range(len(cases))
    ax.bar([i - 0.2 for i in x], [c["v1"]["score"] for c in cases], 0.38, color="#c8bba3", label="v1 · FA-1 prompt")
    ax.bar([i + 0.2 for i in x], [c["v2"]["score"] for c in cases], 0.38, color=SPROUT, label="v2 · FA-2 pipeline")
    ax.set_xticks(list(x), labels)
    ax.set_ylim(0, 6.6)
    ax.set_yticks(range(0, 7))
    ax.set_ylabel("checks passed (of 6)", color=MUTED)
    ax.legend(frameon=False, loc="lower right", fontsize=9)
    ax.set_title("Feedback checklist score per farm", loc="left", color=INK, fontsize=13, fontweight="bold")
    fig.tight_layout()
    fig.savefig(IMG / "scores.png")
    plt.close(fig)

    T = res.get("params", {}).get("temperature", [])
    if T:
        fig, ax = plt.subplots(figsize=(7, 3.4), dpi=160)
        fig.patch.set_facecolor(PAPER)
        style(ax)
        xs = range(len(T))
        ax.bar([i - 0.2 for i in xs], [t["overlap"] * 100 for t in T], 0.38, color=WATER, label="agreement between 2 runs (%)")
        ax2 = ax.twinx()
        ax2.plot(list(xs), [t["avg_score"] for t in T], color=SPROUT, marker="o", lw=2.4, label="checks passed (of 6)")
        ax2.set_ylim(0, 6.5)
        ax2.spines["top"].set_visible(False)
        ax2.tick_params(colors=SPROUT)
        ax.set_xticks(list(xs), [str(t["t"]) for t in T])
        ax.set_xlabel("temperature", color=MUTED)
        ax.set_ylim(0, 100)
        ax.set_title("Same question, two runs per temperature", loc="left", color=INK, fontsize=12, fontweight="bold")
        h1, l1 = ax.get_legend_handles_labels()
        h2, l2 = ax2.get_legend_handles_labels()
        ax.legend(h1 + h2, l1 + l2, frameon=False, fontsize=8.5, loc="lower left")
        fig.tight_layout()
        fig.savefig(IMG / "temperature.png")
        plt.close(fig)


def write_testing():
    f = DOCS / "testing-results.json"
    if not f.exists():
        return
    runs = json.loads(f.read_text(encoding="utf-8"))
    names = list(dict.fromkeys(k for r in runs for k in r["checks"]))
    lines = ["# Testing on devices and browsers", "", "[← Back to README](../README.md)", "",
             "## Automated (scripts/ui_check.py)", "",
             "The script opens the running app in real browser engines at three sizes, uses it like a farmer "
             "(choose a farmer, ask, rate the answer, open every page) and checks the results. Gemini and "
             "Open-Meteo are called for real.", "",
             "| Check | " + " | ".join(f"{r['device']}<br>{r['viewport']}" for r in runs) + " |",
             "|---|" + "---|" * len(runs)]
    for n in names:
        lines.append(f"| {n} | " + " | ".join("✅" if r["checks"].get(n) else ("❌" if n in r["checks"] else "–") for r in runs) + " |")
    lines.append("| Page load (s) | " + " | ".join(str(r.get("load_seconds", "–")) for r in runs) + " |")
    lines.append("| Answer time (s) | " + " | ".join(str(r.get("answer_seconds", "–")) for r in runs) + " |")
    lines.append("| Checklist stamp | " + " | ".join(r.get("stamp", "–") for r in runs) + " |")
    lines += ["", "## Real devices (after deploying)", "",
              "| Device | Browser | Asked a question | Photo from camera | Layout OK | Notes |",
              "|---|---|---|---|---|---|",
              "| _your phone_ | | | | | |",
              "| _a classmate's phone_ | | | | | |",
              "| _school laptop_ | | | | | |", ""]
    (DOCS / "testing.md").write_text("\n".join(lines), encoding="utf-8")


def main():
    write_testing()
    if not (V / "results.json").exists():
        print("Wrote docs/testing.md (no validation/results.json yet)")
        return
    res, notes, changes = load()
    DOCS.mkdir(exist_ok=True)
    charts(res)
    write_formatted(res, notes)
    write_validation(res, notes, changes)
    print("Wrote docs/formatted-outputs.md, docs/validation.md, docs/img/*.png")


if __name__ == "__main__":
    main()
