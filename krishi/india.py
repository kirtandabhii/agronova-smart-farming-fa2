"""India first: states, regions, seasons and what usually grows where, plus live weather for every district on the map.

The farming notes are general knowledge about each region (main soils and usual crops), not a reading of one field.
"""

from __future__ import annotations

import json
from datetime import date
from pathlib import Path

import requests

DISTRICTS: dict[str, list[dict]] = json.loads((Path(__file__).parent / "data" / "districts.json").read_text(encoding="utf-8"))

# state: (answer language, main soils, usual kharif crops, usual rabi crops)
STATES = {
    "Gujarat": ("gu", "Black clay, sandy loam and coastal saline soils", "cotton, groundnut, castor, bajra, rice", "wheat, cumin, chana, mustard, potato"),
    "Maharashtra": ("mr", "Black cotton soil; red and laterite soils near the coast", "soybean, cotton, tur, jowar, rice", "chana, wheat, rabi jowar, onion"),
    "Rajasthan": ("hi", "Sandy desert soils; black and red loams in the south-east", "bajra, guar, moong, soybean, maize", "mustard, wheat, chana, cumin, barley"),
    "Madhya Pradesh": ("hi", "Deep and medium black soils; mixed red soils in the east", "soybean, rice, maize, cotton, urad", "wheat, chana, mustard, lentil, garlic"),
    "Uttar Pradesh": ("hi", "Deep alluvial soils; red and black soils in Bundelkhand", "rice, sugarcane, maize, bajra", "wheat, mustard, potato, pea, chana"),
    "Punjab": ("hi", "Alluvial loams", "rice, cotton, maize", "wheat, potato, mustard"),
    "Haryana": ("hi", "Alluvial loams; sandy soils in the south-west", "rice, cotton, bajra", "wheat, mustard, barley"),
    "Karnataka": ("en", "Red soils; black soils in the north; laterite on the coast", "ragi, maize, tur, rice, groundnut", "jowar, chana, sunflower, wheat"),
    "Telangana": ("en", "Red sandy loams (chalka) and black soils", "cotton, rice, tur, maize, soybean", "rice, maize, chana, groundnut"),
    "Andhra Pradesh": ("en", "Red, black and delta alluvial soils", "rice, groundnut, cotton, chilli", "rice, chana, black gram, maize"),
    "Tamil Nadu": ("en", "Red loams, black soils and delta alluvium", "rice, groundnut, cotton, millets", "rice, black gram, maize, sugarcane"),
    "Kerala": ("en", "Laterite and coastal alluvial soils", "rice, coconut, pepper, rubber", "rice, banana, cassava, vegetables"),
    "West Bengal": ("en", "Gangetic alluvium; laterite in the west", "rice, jute, maize", "potato, mustard, boro rice, lentil"),
    "Bihar": ("hi", "Gangetic alluvium", "rice, maize, jute", "wheat, maize, lentil, potato, mustard"),
    "Odisha": ("en", "Red, laterite and coastal alluvial soils", "rice, ragi, tur, groundnut", "moong, urad, vegetables, sunflower"),
    "Assam": ("en", "Acidic alluvial soils", "rice, jute, tea", "mustard, potato, boro rice"),
    "Chhattisgarh": ("hi", "Red and yellow soils; black soils in the plains", "rice, maize, soybean, kodo millet", "chana, wheat, lathyrus, mustard"),
    "Jharkhand": ("hi", "Red and laterite soils", "rice, maize, ragi, urad", "wheat, chana, mustard, vegetables"),
    "Uttarakhand": ("hi", "Hill soils; alluvium in the Tarai", "rice, mandua (ragi), soybean", "wheat, mustard, pea"),
    "Himachal Pradesh": ("hi", "Brown hill soils", "maize, rice, apple", "wheat, barley, pea"),
}
# Gujarat in more detail, by region
GUJARAT = {
    "Saurashtra": (["amreli", "rajkot", "junagadh", "jamnagar", "bhavnagar", "porbandar", "botad", "morbi", "surendranagar", "gir somnath", "veraval", "devbhumi dwarka", "devbhoomi dwarka", "dwarka", "khambhalia"],
                   "Medium black soils; salty groundwater near the coast", "groundnut, cotton, sesame, castor", "cumin, wheat, chana, garlic, coriander"),
    "North Gujarat": (["mehsana", "mahesana", "banaskantha", "banas kantha", "palanpur", "vav-tharad", "vav tharad", "tharad", "patan", "sabarkantha", "sabar kantha", "himatnagar", "aravalli", "modasa", "gandhinagar"],
                      "Sandy to sandy loam soils", "castor, bajra, cotton, guar", "mustard, potato, cumin, wheat, fennel"),
    "Central Gujarat": (["ahmedabad", "ahmadabad", "anand", "kheda", "nadiad", "vadodara", "panchmahal", "panch mahals", "panchmahals", "godhra", "dahod", "dohad", "mahisagar", "lunavada", "chhota udepur", "chhota udaipur"],
                        "Goradu (sandy loam) and medium black soils", "rice, cotton, maize, tobacco", "wheat, chana, potato, vegetables"),
    "South Gujarat": (["surat", "navsari", "valsad", "bharuch", "narmada", "rajpipla", "tapi", "vyara", "dang", "the dangs", "ahwa"],
                      "Deep black and lateritic soils, with the state's heaviest rain", "rice, sugarcane, cotton, tur", "sugarcane, chana, vegetables, mango, banana"),
    "Kutch": (["kutch", "kachchh", "bhuj"], "Sandy and saline soils", "castor, guar, bajra, cotton", "cumin, mustard, isabgol, dates"),
}


def season(today: date | None = None) -> str:
    m = (today or date.today()).month
    return "kharif" if 6 <= m <= 10 else "rabi" if m >= 11 or m <= 3 else "zaid"


SEASON_WORDS = {"kharif": "kharif (monsoon)", "rabi": "rabi (winter)", "zaid": "zaid (summer)"}


def region(state: str, district: str = "", today: date | None = None) -> dict | None:
    """What usually grows here this season, or None outside the states we hold notes for."""
    if state not in STATES:
        return None
    lang, soil, kharif, rabi = STATES[state]
    name, d = state, (district or "").lower().replace(" district", "").strip()
    if state == "Gujarat":
        for r, (names, rs, rk, rr) in GUJARAT.items():
            if d in names:
                name, soil, kharif, rabi = r if "Gujarat" in r else f"{r}, Gujarat", rs, rk, rr
                break
    s = season(today)
    return {"name": name, "lang": lang, "soil": soil, "kharif": kharif, "rabi": rabi, "season": s, "season_word": SEASON_WORDS[s],
            "crops": kharif if s == "kharif" else rabi if s == "rabi" else "moong, groundnut, watermelon, fodder and vegetables where there is water"}


def suggest(reg: dict | None) -> dict | None:
    """A sensible starting crop, soil and language for a farmer we know nothing about yet."""
    if not reg:
        return None
    text = reg["soil"].lower()
    soil = "Black (clay)" if "black" in text[:24] else "Sandy" if "sandy" in text[:16] and "loam" not in text[:24] else "Red (laterite)" if "red" in text[:14] or "laterite" in text[:14] else "Loam"
    crop = reg["crops"].split(",")[0].strip()
    return {"crop": crop[:1].upper() + crop[1:], "soil": soil, "lang": reg["lang"]}


def prompt_line(p: dict, reg: dict | None) -> str:
    """One extra FIELD DATA line so the advice fits the state and season."""
    if not reg:
        return ""
    where = ", ".join(x for x in (p.get("taluka") and f"{p['taluka']} taluka", p.get("district") and f"{p['district']} district", reg["name"]) if x)
    return (f"\nRegion: {where}. Season now: {reg['season_word']}. Usual soils here: {reg['soil']}. Other crops usually grown in this region this season: "
            f"{reg['crops']} (general knowledge about the region, not a reading of this field).")


def state_weather(state: str) -> dict:
    """Live weather for every district town we know in a state, in one Open-Meteo call."""
    towns = DISTRICTS.get(state) or []
    if not towns:
        return {"state": state, "pins": []}
    r = requests.get("https://api.open-meteo.com/v1/forecast", timeout=20, params={
        "latitude": ",".join(str(t["lat"]) for t in towns), "longitude": ",".join(str(t["lon"]) for t in towns),
        "current": "temperature_2m,weather_code,wind_speed_10m,is_day,precipitation", "daily": "precipitation_sum,temperature_2m_max",
        "forecast_days": 7, "timezone": "Asia/Kolkata"})
    r.raise_for_status()
    rows = r.json()
    rows = rows if isinstance(rows, list) else [rows]
    pins = []
    for t, w in zip(towns, rows):
        c, d = w.get("current") or {}, w.get("daily") or {}
        pins.append({**t, "temp": c.get("temperature_2m"), "code": c.get("weather_code"), "wind": c.get("wind_speed_10m"), "is_day": c.get("is_day"),
                     "rain": c.get("precipitation") or 0, "rain7": round(sum(x or 0 for x in d.get("precipitation_sum") or []), 1), "max": (d.get("temperature_2m_max") or [None])[0]})
    return {"state": state, "pins": pins, "updated": (rows[0].get("current") or {}).get("time", "")[-5:]}
