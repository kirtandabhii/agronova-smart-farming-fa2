"""Step 5 of the brief: test the assistant on 6 farms (India, Ghana, Canada, Kenya) before launch.

For each pilot farmer it asks the same question twice:
  v1 = the FA-1 prompt (free text, no live data, FA-1 settings: temperature 0.3, 800 tokens)
  v2 = the FA-2 pipeline (live field data, structured JSON, self-check and one rewrite if needed)
Both answers are scored on the same 6-point checklist. Then two parameter tests run:
  temperature 0.0 / 0.3 / 0.7 / 1.2 (2 runs each) and max_output_tokens 400 / 800 / 1600 in Marathi.
Writes validation/results.json, which the Validation Lab page reads.

Run:  python scripts/run_validation.py        (needs GEMINI_API_KEY in the environment or .streamlit/secrets.toml)
"""

from __future__ import annotations

import json
import os
import re
import sys
import time
import tomllib
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
if not os.environ.get("GEMINI_API_KEY") and (ROOT / ".streamlit" / "secrets.toml").exists():
    os.environ["GEMINI_API_KEY"] = tomllib.loads((ROOT / ".streamlit" / "secrets.toml").read_text())["GEMINI_API_KEY"]

from krishi import india, advisor, checks as ck, field, gemini  # noqa: E402
from krishi.config import ADVICE_MODELS, COUNTRY_NAMES, JUDGE_MODELS, MAX_OUTPUT_TOKENS, PERSONAS, TEMPERATURE  # noqa: E402
from krishi.prompts import JUDGE_SYSTEM, SYSTEM_V1, SYSTEM_V2, build_judge, build_v1, build_v2  # noqa: E402

OUT = ROOT / "validation" / "results.json"
CACHE = ROOT / "validation" / ".cache"
os.environ.setdefault("KRISHI_ROUNDS", "5")   # be patient with busy/rate-limited models in a batch run
os.environ.setdefault("KRISHI_WAIT", "15")
STOP = set("the a an and or to of in on for with your you is are be it this that at by as from if not do".split())


def place_of(p):
    return {"place": p["place"], "admin": p["admin"], "country": p["country"],
            "country_name": COUNTRY_NAMES[p["country"]], "lat": p["lat"], "lon": p["lon"]}


def words(advice) -> set[str]:
    text = " ".join(s["action"] for s in advice["steps"]).lower()
    return {w for w in re.findall(r"[a-z]+", text) if w not in STOP and len(w) > 2}


def judge_v1(p, place, facts, prompt, text):
    rules = ck.text_rule_checks(text, p, place, p["lang"])
    context = (f"{prompt}\n\nREAL FIELD DATA FOR THIS FARM TODAY (the assistant did NOT see this; use it to judge "
               f"'local' and 'grounded', e.g. advice that waits for rain when none is forecast):\n{facts}")
    try:
        verdict, _ = gemini.judge(JUDGE_SYSTEM, build_judge(context, text))
    except Exception:  # reviewer unavailable: rules decide
        verdict = None
    merged = ck.merge(rules, verdict)
    return merged, ck.score(merged)


def run_case(p):
    place = place_of(p)
    f = field.fetch_field(p["lat"], p["lon"], p["soil"])
    # same FIELD DATA the app sends, including the Indian region and season line
    facts = field.facts_block(place, f) + (india.prompt_line({"district": p["place"]}, india.region(p["admin"], p["place"])) if p["country"] == "IN" else "")
    print(f"\n== {p['name']} ({p['place']}) — {p['lang']}")

    v1_prompt = build_v1(p, p["question"])
    text, info = gemini.ask_text(SYSTEM_V1, v1_prompt, temperature=0.3, max_tokens=800)
    v1_checks, v1_score = judge_v1(p, place, facts, v1_prompt, text)
    print(f"   v1 {v1_score}/6 via {info.model} in {info.seconds}s")

    r = advisor.answer(p, place, facts, p["feature"], p["question"], p["lang"])
    print(f"   v2 {r['score']}/6 (first {r['first_score']}/6) via {r['model']} in {r['seconds']}s")
    return {
        "id": p["id"], "farmer": p["name"], "place": f"{p['place']}, {p['admin']}", "country": p["country"],
        "lang": p["lang"], "feature": p["feature"], "question": p["question"], "facts": facts,
        "v1": {"prompt": v1_prompt, "text": text, "checks": v1_checks, "score": v1_score,
               "model": info.model, "seconds": info.seconds, "tokens_out": info.tokens_out},
        "v2": {"prompt": r["prompt"], "advice": r["advice"], "checks": r["checks"], "score": r["score"],
               "first_score": r["first_score"], "retried": r["retried"], "attempts": r["attempts"],
               "model": r["model"], "seconds": r["seconds"]},
    }


def temperature_test():
    p = next(x for x in PERSONAS if x["id"] == "kwame")
    place = place_of(p)
    f = field.fetch_field(p["lat"], p["lon"], p["soil"])
    facts = field.facts_block(place, f)
    prompt = build_v2(p, place, facts, p["feature"], p["question"], "en")
    out = []
    for t in (0.0, 0.3, 0.7, 1.2):
        runs = []
        for _ in range(2):
            advice, info = gemini.ask_advice(SYSTEM_V2, prompt, temperature=t)
            checks, _ = advisor._review(advice, prompt, p, place, "en", True)
            runs.append({"advice": advice.model_dump(), "score": ck.score(checks), "model": info.model})
            time.sleep(1)
        a, b = words(runs[0]["advice"]), words(runs[1]["advice"])
        overlap = round(len(a & b) / max(1, len(a | b)), 2)
        avg = round(sum(r["score"] for r in runs) / len(runs), 2)
        print(f"   temperature {t}: overlap {overlap}, avg score {avg}")
        out.append({"t": t, "overlap": overlap, "avg_score": avg,
                    "runs": [{"score": r["score"], "headline": r["advice"]["headline"],
                              "actions": [s["action"] for s in r["advice"]["steps"]]} for r in runs]})
    return out


def token_test():
    p = next(x for x in PERSONAS if x["id"] == "sunil")
    place = place_of(p)
    f = field.fetch_field(p["lat"], p["lon"], p["soil"])
    prompt = build_v2(p, place, field.facts_block(place, f), p["feature"], p["question"], "mr")
    out = []
    for m in (400, 800, 1600):
        try:
            advice, info = gemini.ask_advice(SYSTEM_V2, prompt, max_tokens=m)
            out.append({"max": m, "lang": "mr", "complete": True, "tokens_out": info.tokens_out, "steps": len(advice.steps)})
        except gemini.GeminiUnavailable as err:
            out.append({"max": m, "lang": "mr", "complete": False, "error": "JSON cut off before the end" if "cut off" in str(err) else str(err)[:80], "tokens_out": m})
        print(f"   max_tokens {m}: {out[-1]}")
    return out


def cached(name, fn):
    """Re-use a finished step from an earlier run (delete validation/.cache to start fresh)."""
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f"{name}.json"
    if f.exists():
        print(f"   (re-using {name} from cache)")
        return json.loads(f.read_text(encoding="utf-8"))
    out = fn()
    f.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out


def main():
    cases = [cached(f"case-{p['id']}", lambda p=p: run_case(p)) for p in PERSONAS]
    print("\n== temperature test")
    temps = cached("temperature", temperature_test)
    print("\n== token test")
    tokens = cached("tokens", token_test)
    result = {
        "generated": datetime.now().strftime("%d %b %Y, %H:%M"),
        "models": {"advice": " → ".join(ADVICE_MODELS), "judge": " → ".join(JUDGE_MODELS)},
        "settings": {"temperature": TEMPERATURE, "max_output_tokens": MAX_OUTPUT_TOKENS},
        "cases": cases,
        "params": {"temperature": temps, "tokens": tokens},
    }
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\nSaved {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
