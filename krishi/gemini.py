"""Talking to Gemini: structured advice, plain text (for the v1 baseline), photos, and the self-check judge.

Uses the `google-genai` library. The brief names `google-generativeai`, but Google ended support for it
and Gemini 1.5 is retired, so FA-1 and FA-2 both use the current library and models.
"""

from __future__ import annotations

import json
import os
import re
import time
from dataclasses import dataclass, field

from google import genai
from google.genai import types

from .config import (ADVICE_MODELS, JUDGE_MODELS, JUDGE_TEMPERATURE, MAX_OUTPUT_TOKENS,
                     TEMPERATURE)
from .schema import Advice, Verdict

_clients: dict[str, genai.Client] = {}


class GeminiUnavailable(RuntimeError):
    """Every model in the chain was busy, rate-limited or failed."""


@dataclass
class CallInfo:
    model: str = ""
    seconds: float = 0.0
    tokens_in: int = 0
    tokens_out: int = 0
    tried: list[str] = field(default_factory=list)


def get_key() -> str | None:
    key = os.environ.get("GEMINI_API_KEY")
    if key:
        return key
    try:  # Streamlit Cloud keeps the key in Secrets
        import streamlit as st
        return st.secrets.get("GEMINI_API_KEY")
    except Exception:
        return None


def client() -> genai.Client:
    key = get_key()
    if not key:
        raise GeminiUnavailable("No Gemini API key. Add GEMINI_API_KEY to .streamlit/secrets.toml or the environment.")
    if key not in _clients:
        _clients[key] = genai.Client(api_key=key, http_options=types.HttpOptions(timeout=60_000))
    return _clients[key]


def _retryable(err: Exception) -> bool:
    s = str(err)
    return any(code in s for code in ("429", "500", "503", "504", "UNAVAILABLE", "RESOURCE_EXHAUSTED", "DEADLINE", "timed out"))


# Models whose free daily quota is used up, and when to try them again (epoch seconds).
_exhausted: dict[str, float] = {}


def _daily_quota_hit(err: Exception) -> float | None:
    """If this is the free tier's per-day limit, return seconds until reset (from the API's retryDelay)."""
    s = str(err)
    if "PerDay" not in s:
        return None
    m = re.search(r"retryDelay': '(\d+)s'", s)
    return float(m.group(1)) if m else 3600.0


def _call(models: list[str], contents, config: types.GenerateContentConfig) -> tuple[object, CallInfo]:
    """Try each model in turn. If all are busy, wait and go round again (KRISHI_ROUNDS times, default 2).
    Models that hit their daily free quota are skipped until it resets."""
    info = CallInfo()
    last: Exception | None = None
    rounds = int(os.environ.get("KRISHI_ROUNDS", "3"))
    wait = float(os.environ.get("KRISHI_WAIT", "2"))
    for attempt in range(rounds):
        tried_live = False
        for model in models:
            if _exhausted.get(model, 0) > time.time():
                continue
            tried_live = True
            info.tried.append(model)
            t0 = time.time()
            try:
                resp = client().models.generate_content(model=model, contents=contents, config=config)
                info.model, info.seconds = model, round(time.time() - t0, 2)
                um = getattr(resp, "usage_metadata", None)
                if um:
                    info.tokens_in = um.prompt_token_count or 0
                    info.tokens_out = um.candidates_token_count or 0
                return resp, info
            except Exception as err:  # noqa: BLE001 - the SDK raises several error types
                last = err
                reset = _daily_quota_hit(err)
                if reset:
                    _exhausted[model] = time.time() + reset
                    continue
                if _retryable(err) or "404" in str(err) or "NOT_FOUND" in str(err):
                    continue  # busy or retired: try the next model
                raise
        if not tried_live:
            break
        if attempt < rounds - 1:
            time.sleep(wait * (attempt + 1))
    if all(_exhausted.get(m, 0) > time.time() for m in models):
        raise GeminiUnavailable("Today's free Gemini quota is used up. It resets at midnight Pacific time "
                                "(1:30 pm in India, 8 am in Ghana). Please try again then.")
    raise GeminiUnavailable(f"Gemini is busy right now. Please try again in a minute. ({str(last)[:120]})")


def _thinking(model_list: list[str]) -> types.ThinkingConfig | None:
    return types.ThinkingConfig(thinking_level="low")


def ask_advice(system: str, prompt: str, image: bytes | None = None, mime: str = "image/jpeg",
               temperature: float = TEMPERATURE, max_tokens: int = MAX_OUTPUT_TOKENS) -> tuple[Advice, CallInfo]:
    """Ask for advice in the Advice JSON shape. Returns the parsed object and call info."""
    contents: list = [prompt]
    if image:
        contents = [types.Part.from_bytes(data=image, mime_type=mime), prompt]
    config = types.GenerateContentConfig(
        system_instruction=system,
        temperature=temperature,
        max_output_tokens=max_tokens,
        response_mime_type="application/json",
        response_schema=Advice,
        thinking_config=_thinking(ADVICE_MODELS),
    )
    # A model sometimes runs on until it hits the token limit, leaving broken JSON. Don't fail the farmer:
    # hand the same question to the next model in the chain.
    models = list(ADVICE_MODELS)
    for _ in range(3):
        resp, info = _call(models, contents, config)
        advice = getattr(resp, "parsed", None)
        if advice is None:
            try:
                advice = Advice.model_validate(json.loads(resp.text or ""))
            except Exception:  # truncated or malformed JSON
                models = [m for m in models if m != info.model] or list(ADVICE_MODELS)
                continue
        return advice, info
    raise GeminiUnavailable("Gemini's answer was cut off before it finished. Please ask again.")


def ask_text(system: str, prompt: str, temperature: float = TEMPERATURE,
             max_tokens: int = MAX_OUTPUT_TOKENS) -> tuple[str, CallInfo]:
    """Plain free-text answer (used for the FA-1 v1 baseline on the Testing page)."""
    config = types.GenerateContentConfig(
        system_instruction=system, temperature=temperature, max_output_tokens=max_tokens,
        thinking_config=_thinking(ADVICE_MODELS),
    )
    resp, info = _call(ADVICE_MODELS, prompt, config)
    return (resp.text or "").strip(), info


def judge(system: str, prompt: str) -> tuple[Verdict, CallInfo]:
    config = types.GenerateContentConfig(
        system_instruction=system,
        temperature=JUDGE_TEMPERATURE,
        max_output_tokens=2000,
        response_mime_type="application/json",
        response_schema=Verdict,
        thinking_config=types.ThinkingConfig(thinking_level="low"),
    )
    resp, info = _call(JUDGE_MODELS + ADVICE_MODELS[-2:], prompt, config)
    verdict = getattr(resp, "parsed", None)
    if verdict is None:
        try:
            verdict = Verdict.model_validate(json.loads(resp.text or "{}"))
        except Exception as err:  # cut off or malformed: callers fall back to the rules
            raise GeminiUnavailable("The reviewer's answer was incomplete.") from err
    return verdict, info
