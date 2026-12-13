"""Krishi Mitra: AgroNova's smart farming assistant (FA-2).

Streamlit runs this file. Python does the real work: live field data (Open-Meteo), the Gemini calls,
the self-check and the usage log. The whole interface is one custom Streamlit component (ui/app.js + ui/app.css)
that sends the farmer's actions back here and draws whatever this script returns.

Run locally:  streamlit run app.py
"""

from __future__ import annotations

import base64
import binascii
import hashlib
import json
from pathlib import Path

import streamlit as st

from krishi import advisor, store
from krishi import config as C
from krishi import field, india, mood, place as places
from krishi.checks import CHECKLIST
from krishi.gemini import GeminiUnavailable

ROOT = Path(__file__).parent
st.set_page_config(page_title="Krishi Mitra · AgroNova smart farming assistant", page_icon="🌱",
                   layout="wide", initial_sidebar_state="collapsed")

CROPS = ["Soybean", "Chana (chickpea)", "Tur (pigeon pea)", "Cotton", "Groundnut", "Wheat", "Rice (paddy)", "Maize",
         "Pearl millet (bajra)", "Sorghum (jowar)", "Mustard", "Onion", "Tomato", "Sugarcane", "Cocoa", "Cassava", "Yam",
         "Plantain", "Canola", "Spring wheat", "Barley", "Lentils", "Field peas", "Grain corn", "Beans", "Potato"]


# ------------------------------------------------------------------ cached helpers
@st.cache_resource
def ui(version: str):
    """Register the interface component. The name carries a hash of ui/ so an edited file is picked up."""
    ui_dir = ROOT / "ui"
    css = "\n".join((ui_dir / n).read_text(encoding="utf-8") for n in ("tokens.css", "base.css", "leaflet.css", "app.css"))
    css = "\n".join(line for line in css.splitlines() if not line.startswith("@import"))  # imports are inlined above
    return st.components.v2.component(
        f"krishi_mitra_ui_{version}",
        css=css,
        js=(ui_dir / "app.js").read_text(encoding="utf-8"),
        isolate_styles=False,
    )


def ui_version() -> str:
    h = hashlib.sha1()
    for name in ("tokens.css", "base.css", "leaflet.css", "app.css", "app.js"):
        h.update((ROOT / "ui" / name).read_bytes())
    return h.hexdigest()[:8]


@st.cache_data(ttl=1800, show_spinner=False)
def get_field(lat: float, lon: float, soil: str) -> dict:
    return field.fetch_field(lat, lon, soil)


@st.cache_data(ttl=86400, show_spinner=False)
def get_place(name: str) -> dict:
    return field.geocode(name)


@st.cache_data(show_spinner=False)
def load_lab(stamp: float) -> dict | None:
    """Validation results + the team's source notes + the change log, merged for the Lab page."""
    vdir = ROOT / "validation"
    res = vdir / "results.json"
    if not res.exists():
        return None
    lab = json.loads(res.read_text(encoding="utf-8"))
    notes_file, changes_file = vdir / "source_notes.json", vdir / "changes.json"
    notes = json.loads(notes_file.read_text(encoding="utf-8")) if notes_file.exists() else {}
    for case in lab.get("cases", []):
        case["source"] = notes.get(case["id"], {})
        for v in ("v1", "v2"):  # the Lab page doesn't need the long prompts
            case.get(v, {}).pop("prompt", None)
    lab["changes"] = json.loads(changes_file.read_text(encoding="utf-8")) if changes_file.exists() else []
    params = lab.get("params") or {}
    params.update(notes.get("_params", {}))
    lab["params"] = params
    return lab


def lab_stamp() -> float:
    files = [ROOT / "validation" / n for n in ("results.json", "source_notes.json", "changes.json")]
    return sum(f.stat().st_mtime for f in files if f.exists())


@st.cache_data(ttl=86400, show_spinner=False)
def place_at(lat: float, lon: float) -> dict:
    return places.reverse(lat, lon)


@st.cache_data(ttl=86400, show_spinner=False)
def place_details(place: dict) -> dict:
    return places.details(place)


@st.cache_data(ttl=900, show_spinner=False)
def state_map(state: str) -> dict:
    return india.state_weather(state)


def about(place: dict) -> tuple[dict, dict | None]:
    """The place with its district filled in, and what usually grows in that region. Never raises."""
    try:
        if place.get("country") == "IN" and not place.get("district"):
            near = place_at(place["lat"], place["lon"])
            place = {**place, "district": near.get("district", ""), "taluka": near.get("taluka", "")}
    except Exception:
        pass
    place = {**place, "district": places.district_name(place.get("district", ""))}
    return place, india.region(place.get("admin", ""), place.get("district", "")) if place.get("country") == "IN" else None


def persona(pid: str | None) -> dict | None:
    return next((p for p in C.PERSONAS if p["id"] == pid), None)


def persona_place(p: dict) -> dict:
    return {"place": p["place"], "admin": p["admin"], "country": p["country"],
            "country_name": C.COUNTRY_NAMES.get(p["country"], p["country"]), "lat": p["lat"], "lon": p["lon"]}


# ------------------------------------------------------------------ state
ss = st.session_state
for k, v in {"answers": [], "place": None, "field": None, "facts": None, "field_error": None,
             "error": None, "error_for": None, "done": None, "soil": None,
             "region": None, "details": None, "map": None, "suggest": None}.items():
    ss.setdefault(k, v)


def set_field(place: dict, soil: str) -> None:
    """Fetch live data for a place and keep it in the session."""
    place, ss.region = about(place)
    ss.details = place_details(place)
    try:
        f = get_field(place["lat"], place["lon"], soil)
        ss.place, ss.field, ss.soil, ss.field_error = place, f, soil, None
        ss.facts = field.facts_block(place, f) + india.prompt_line(place, ss.region)
    except field.FieldDataError as err:
        ss.place, ss.field, ss.facts, ss.field_error = place, None, None, str(err)


def locate(place_text: str, soil: str, pid: str | None = None, at: tuple | None = None, suggest: bool = False) -> None:
    p = persona(pid)
    ss.suggest = None
    if at or suggest:  # a point on the map, the farmer's own location, or a searched village
        try:
            spot = place_at(*at) if at else get_place(place_text)
        except (LookupError, field.FieldDataError):
            raise
        except Exception:  # the village lookup is down: the weather still works from the point itself
            if not at:
                raise
            spot = {"place": "Your field", "admin": "", "country": "", "country_name": "", "lat": at[0], "lon": at[1]}
        spot, reg = about(spot)
        ss.suggest = india.suggest(reg) if suggest else None
        set_field(spot, (ss.suggest or {}).get("soil") or soil)
    elif p and place_text.strip() == f"{p['place']}, {p['admin']}":
        set_field(persona_place(p), soil)
    else:
        set_field(get_place(place_text), soil)


if ss.place is None:  # first visit: open on the first pilot farmer's live field
    first = persona(C.DEFAULT_FARM) or C.PERSONAS[0]
    set_field(persona_place(first), first["soil"])


def friendly(err: Exception) -> str:
    if isinstance(err, (GeminiUnavailable, field.FieldDataError, LookupError)):
        return str(err)
    return f"Something went wrong ({err.__class__.__name__}). Please try again."


def run_answer(a: dict, image: bytes | None = None) -> None:
    prof = a["profile"]
    if a.get("relocate") or ss.place is None:
        locate(prof["place"], prof.get("soil", "Not sure"), a.get("persona"))
    elif ss.soil != prof.get("soil"):
        set_field(ss.place, prof.get("soil", "Not sure"))
    place = ss.place
    feature = "pest" if image else a.get("feature", "crop")
    question = a.get("question") or a.get("note") or ""
    if image and not question.strip():
        question = "What is wrong with my crop in this photo, and what should I do?"
    try:
        result = advisor.answer(prof, place, ss.facts, feature, question, a.get("lang", "en"),
                                image=image, mime=a.get("mime", "image/jpeg"), self_check=a.get("self_check", True))
    except Exception as err:
        store.log_answer(None, place.get("country", ""), "photo" if image else feature, a.get("lang", "en"), bool(image), str(err))
        raise
    ss.answers = ([result] + ss.answers)[:10]
    store.log_answer(result, place.get("country", ""), "photo" if image else feature, a.get("lang", "en"), bool(image))


def on_action() -> None:
    """Runs before the script re-draws, whenever the interface sends an action."""
    value = ss.get("ui")
    a = value.get("action") if hasattr(value, "get") else getattr(value, "action", None)
    if not a:
        return
    kind = a.get("type")
    ss.error = ss.error_for = None
    try:
        if kind == "locate":
            # three decimals is about 100 m: enough for the village, less exact than the phone knows
            at = (round(float(a["lat"]), 3), round(float(a["lon"]), 3)) if a.get("lat") is not None and not a.get("persona") else None
            locate(a.get("place", ""), a.get("soil", "Not sure"), a.get("persona"), at, bool(a.get("suggest")))
        elif kind == "state":
            ss.map = state_map(a.get("state", "Gujarat"))
        elif kind == "ask":
            run_answer(a)
        elif kind == "photo":
            try:
                image = base64.b64decode(a.get("image", ""), validate=True)
            except (binascii.Error, ValueError):
                raise GeminiUnavailable("That photo couldn't be read. Try another one.")
            run_answer(a, image=image)
        elif kind == "feedback":
            store.log_feedback(a["id"], int(a.get("rating", 0)), a.get("comment", ""))
    except Exception as err:  # shown to the farmer in plain words
        ss.error, ss.error_for = friendly(err), kind
        if kind == "locate" and ss.field is None:
            ss.field_error = ss.error
    finally:
        ss.done = a.get("nonce")


# ------------------------------------------------------------------ draw
config = {
    "personas": C.PERSONAS, "states": [s for s in india.DISTRICTS if india.DISTRICTS[s]], "countries": C.COUNTRY_NAMES, "languages": C.LANGUAGES, "features": C.FEATURES,
    "stages": C.STAGES, "soils": C.SOILS, "water": C.WATER, "prefs": C.PREFERENCES, "crops": CROPS,
    "starters": C.STARTERS, "checklist": CHECKLIST, "speech": C.SPEECH_TAGS, "temperature": C.TEMPERATURE,
    "max_tokens": C.MAX_OUTPUT_TOKENS, "models": C.ADVICE_MODELS, "judge_models": C.JUDGE_MODELS,
}
data = {
    "config": config,
    "persona": C.DEFAULT_FARM, "region": ss.region, "details": ss.details, "map": ss.map, "suggest": ss.suggest,
    "place": ss.place, "field": ss.field, "voice": mood.lines(ss.field, C.STAGES), "facts": ss.facts, "field_error": ss.field_error,
    "answers": ss.answers,
    "error": ss.error, "error_for": ss.error_for, "done_nonce": ss.done,
    "lab": load_lab(lab_stamp()),
    "stats": store.stats(),
}
ui(ui_version())(key="ui", data=data, on_action_change=on_action)
