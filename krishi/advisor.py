"""The full answer pipeline: prompt → Gemini → self-check → (fix once if needed) → result for the UI."""

from __future__ import annotations

import time
import uuid

from . import checks as ck
from . import gemini
from .prompts import (JUDGE_SYSTEM, SYSTEM_V2, build_judge, build_repair, build_v2,
                      expert_for, feature_label)
from .schema import Advice


def _review(advice: Advice, prompt: str, profile: dict, place: dict, lang: str, has_data: bool):
    rules = ck.rule_checks(advice, profile, place, lang, has_data)
    verdict, judge_model = None, ""
    try:
        verdict, jinfo = gemini.judge(JUDGE_SYSTEM, build_judge(prompt, ck.advice_text(advice)))
        judge_model = jinfo.model
    except Exception:  # reviewer busy: rules alone decide, and the UI says so
        verdict = None
    merged = ck.merge(rules, verdict)
    return merged, judge_model


def answer(profile: dict, place: dict, facts: str | None, feature: str, question: str, lang: str,
           image: bytes | None = None, mime: str = "image/jpeg", self_check: bool = True) -> dict:
    """Run the whole pipeline and return a JSON-friendly dict the interface renders."""
    t0 = time.time()
    prompt = build_v2(profile, place, facts, feature, question, lang, photo=image is not None)
    advice, info = gemini.ask_advice(SYSTEM_V2, prompt, image=image, mime=mime)
    has_data = facts is not None

    first_checks, judge_model, attempts = None, "", []
    final_checks = None
    if self_check:
        first_checks, judge_model = _review(advice, prompt, profile, place, lang, has_data)
        final_checks = first_checks
        failed = [c for c in first_checks if not c["passed"]]
        attempts.append({"score": ck.score(first_checks), "failed": [c["label"] for c in failed]})
        if failed:
            try:
                fixed, info2 = gemini.ask_advice(SYSTEM_V2, build_repair(prompt, failed), image=image, mime=mime)
                fixed_checks, _ = _review(fixed, prompt, profile, place, lang, has_data)
                attempts.append({"score": ck.score(fixed_checks), "failed": [c["label"] for c in fixed_checks if not c["passed"]]})
                if ck.score(fixed_checks) >= ck.score(first_checks):
                    advice, final_checks, info = fixed, fixed_checks, info2
            except gemini.GeminiUnavailable:
                pass  # keep the first answer; the checklist shows what failed

    return {
        "id": uuid.uuid4().hex[:10],
        "feature": feature,
        "feature_label": feature_label(feature),
        "question": question,
        "lang": lang,
        "photo": image is not None,
        "advice": advice.model_dump(),
        "text": ck.advice_text(advice),
        "checks": final_checks or [],
        "score": ck.score(final_checks) if final_checks else None,
        "first_score": attempts[0]["score"] if attempts else None,
        "attempts": attempts,
        "retried": len(attempts) > 1,
        "judge_model": judge_model,
        "model": info.model,
        "seconds": round(time.time() - t0, 1),
        "tokens": info.tokens_in + info.tokens_out,
        "expert": expert_for(place.get("country", "")),
        "prompt": prompt,
        "system": SYSTEM_V2,
        "place": place,
        "profile": {k: profile.get(k) for k in ("crop", "stage", "soil", "water", "size", "pref")},
    }
