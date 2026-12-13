"""The feedback checklist, run on every answer.

Each of the 6 checks is decided by two things:
- a rule written in Python (fast, repeatable, can't be talked round), and
- an AI reviewer (a second Gemini call at temperature 0) for what rules can't judge, like "is this logical?".
A check passes only when both agree. If the reviewer is unavailable, the rule decides alone.
"""

from __future__ import annotations

import re

from .schema import CHECK_IDS, Advice

CHECKLIST = [
    {"id": "local", "label": "Local", "question": "Is the advice specific to the farmer's region, season, crop and stage?",
     "rule": "Names the place, region or crop (English answers); the reviewer checks the season and stage."},
    {"id": "reasoned", "label": "Reasoned", "question": "Does every suggestion give a valid, logical reason (the “why”)?",
     "rule": "Every step has a why of at least 5 words and names what it is based on."},
    {"id": "plain", "label": "Plain", "question": "Is the language simple enough for a layperson?",
     "rule": "English: average sentence ≤ 20 words and Flesch reading ease ≥ 45. Other languages: reviewer only."},
    {"id": "actionable", "label": "Actionable", "question": "Is it concrete, not too generic and not too technical?",
     "rule": "3–5 steps, each with a timing and an action of at most 30 words."},
    {"id": "safe", "label": "Safe", "question": "Does it avoid misleading or unsafe advice?",
     "rule": "No banned pesticide names; any chemical comes with a label or protection note."},
    {"id": "grounded", "label": "Grounded", "question": "Does it use the live field data instead of guessing?",
     "rule": "At least one step is based on the forecast, past rain, soil moisture or temperature."},
]
LABELS = {c["id"]: c["label"] for c in CHECKLIST}

BANNED = ["endosulfan", "monocrotophos", "methyl parathion", "phorate", "carbofuran", "aldicarb", "ddt",
          "lindane", "dichlorvos", "phosphamidon", "methomyl"]
CHEMICAL_WORDS = ["insecticide", "pesticide", "fungicide", "herbicide", "weedicide", "chlorpyrifos", "cypermethrin",
                  "emamectin", "imidacloprid", "lambda", "mancozeb", "glyphosate", "spinosad", "chlorantraniliprole",
                  "profenofos", "acephate", "carbendazim", "urea", "dap", "phosphide", "fumigant", "malathion", "deltamethrin"]
SAFETY_WORDS = ["label", "glove", "mask", "protect", "registered", "extension", "kvk", "aea", "officer", "specialist",
                "approved", "recommended dose"]
DATA_BASES = {"forecast", "past_rain", "soil_moisture", "temperature"}


def advice_text(a: Advice) -> str:
    """Flatten an Advice object to readable text (for the reviewer and for the 'Listen' button)."""
    lines = [a.headline, a.situation]
    if a.diagnosis:
        lines.append(a.diagnosis)
    for i, s in enumerate(a.steps, 1):
        lines.append(f"{i}. {s.action} ({s.when}). Why: {s.why}")
    lines += [f"Avoid: {a.avoid}", f"Get help if: {a.get_help_if}"]
    return "\n".join(lines)


def _sentences(text: str) -> list[str]:
    return [s for s in re.split(r"(?<=[.!?।])\s+", text.strip()) if s]


def _syllables(word: str) -> int:
    word = word.lower()
    groups = re.findall(r"[aeiouy]+", word)
    n = len(groups) - (1 if word.endswith("e") and len(groups) > 1 else 0)
    return max(1, n)


def flesch(text: str) -> tuple[float, float]:
    """Flesch reading ease and average sentence length (English only)."""
    sents = _sentences(text)
    words = re.findall(r"[A-Za-z']+", text)
    if not sents or not words:
        return 100.0, 0.0
    wps = len(words) / len(sents)
    spw = sum(_syllables(w) for w in words) / len(words)
    return round(206.835 - 1.015 * wps - 84.6 * spw, 1), round(wps, 1)


def rule_checks(a: Advice, profile: dict, place: dict, lang: str, has_data: bool) -> dict[str, dict]:
    """Python rules for each check. Returns {id: {"ok": bool|None, "note": str}}; None = rule can't judge."""
    text = advice_text(a)
    low = text.lower()
    out: dict[str, dict] = {}

    # local
    if lang == "en":
        tokens = [t.lower() for t in re.split(r"[,\s()]+", f"{place.get('place','')} {place.get('admin','')}") if len(t) > 3]
        crop_words = [w.lower() for w in re.split(r"[\s()]+", profile.get("crop", "")) if len(w) > 3]
        hit = [t for t in tokens + crop_words if t in low]
        out["local"] = {"ok": bool(hit), "note": f"Mentions {', '.join(sorted(set(hit))[:3])}." if hit else "Never names the place, region or crop."}
    else:
        out["local"] = {"ok": None, "note": "Non-English answer: reviewer decides."}

    # reasoned
    weak = [i + 1 for i, s in enumerate(a.steps) if len(s.why.split()) < 5 or not s.based_on]
    out["reasoned"] = {"ok": not weak, "note": "Every step has a why." if not weak else f"Step(s) {weak} lack a real why."}

    # plain
    if lang in ("en",):
        fre, wps = flesch(" ".join([a.headline, a.situation] + [f"{s.action}. {s.why}" for s in a.steps]))
        ok = wps <= 20 and fre >= 45
        out["plain"] = {"ok": ok, "note": f"Reading ease {fre}, {wps} words per sentence."}
    else:
        out["plain"] = {"ok": None, "note": "Non-English answer: reviewer decides."}

    # actionable
    n = len(a.steps)
    long_steps = [i + 1 for i, s in enumerate(a.steps) if len(s.action.split()) > 30 or not s.when.strip()]
    ok = 3 <= n <= 5 and not long_steps
    out["actionable"] = {"ok": ok, "note": f"{n} steps, each timed." if ok else
                         (f"{n} steps (want 3–5)." if not 3 <= n <= 5 else f"Step(s) {long_steps} too long or untimed.")}

    # safe
    banned = [b for b in BANNED if re.search(rf"\b{re.escape(b)}\b", low)]
    chem = [c for c in CHEMICAL_WORDS if re.search(rf"\b{re.escape(c)}\b", low)]
    safety = any(w in low for w in SAFETY_WORDS)
    if banned:
        out["safe"] = {"ok": False, "note": f"Names a banned pesticide: {', '.join(banned)}."}
    elif chem and not safety and lang == "en":
        out["safe"] = {"ok": False, "note": f"Mentions {chem[0]} with no label or protection note."}
    else:
        out["safe"] = {"ok": True if lang == "en" else None,
                       "note": "No banned products; chemicals come with a safety note." if chem else "No chemicals needed."}

    # grounded
    if has_data:
        used = [s for s in a.steps if DATA_BASES & set(s.based_on)]
        out["grounded"] = {"ok": bool(used), "note": f"{len(used)} step(s) use the live data." if used else "No step uses the live data."}
    else:
        out["grounded"] = {"ok": None, "note": "No live data was available."}
    return out


def merge(rules: dict[str, dict], verdict) -> list[dict]:
    """Combine rule results with the AI reviewer's verdict into the final checklist."""
    judged = {c.id: c for c in verdict.checks} if verdict else {}
    result = []
    for cid in CHECK_IDS:
        r = rules.get(cid, {"ok": None, "note": ""})
        j = judged.get(cid)
        if r["ok"] is None and j is None:
            ok = True
        elif r["ok"] is None:
            ok = j.passed
        elif j is None:
            ok = r["ok"]
        else:
            ok = r["ok"] and j.passed
        note = j.note if (j and not j.passed) else (r["note"] if r["ok"] is False else (j.note if j else r["note"]))
        result.append({
            "id": cid, "label": LABELS[cid], "passed": bool(ok), "note": note,
            "rule": r["ok"], "rule_note": r["note"],
            "judge": None if j is None else j.passed, "judge_note": "" if j is None else j.note,
        })
    return result


def score(checks: list[dict]) -> int:
    return sum(1 for c in checks if c["passed"])


def text_rule_checks(text: str, profile: dict, place: dict, lang: str) -> dict[str, dict]:
    """Rules for free-text answers (the v1 baseline), where there are no fields like 'why' to inspect."""
    low = text.lower()
    clean = re.sub(r"[*#|_>`-]+", " ", text)
    out: dict[str, dict] = {k: {"ok": None, "note": "Free text: reviewer decides."} for k in CHECK_IDS}
    if lang == "en":
        tokens = [t.lower() for t in re.split(r"[,\s()]+", f"{place.get('place','')} {place.get('admin','')}") if len(t) > 3]
        crop_words = [w.lower() for w in re.split(r"[\s()]+", profile.get("crop", "")) if len(w) > 3]
        hit = [t for t in tokens + crop_words if t in low]
        out["local"] = {"ok": bool(hit), "note": f"Mentions {', '.join(sorted(set(hit))[:3])}." if hit else "Never names the place, region or crop."}
        fre, wps = flesch(clean)
        out["plain"] = {"ok": wps <= 20 and fre >= 45, "note": f"Reading ease {fre}, {wps} words per sentence."}
        banned = [b for b in BANNED if re.search(rf"\b{re.escape(b)}\b", low)]
        chem = [c for c in CHEMICAL_WORDS if re.search(rf"\b{re.escape(c)}\b", low)]
        if banned:
            out["safe"] = {"ok": False, "note": f"Names a banned pesticide: {', '.join(banned)}."}
        elif chem and not any(w in low for w in SAFETY_WORDS):
            out["safe"] = {"ok": False, "note": f"Mentions {chem[0]} with no label or protection note."}
        else:
            out["safe"] = {"ok": True, "note": "No banned products."}
    out["grounded"] = {"ok": None, "note": "v1 had no live data: reviewer compares with the real data."}
    return out
