"""Live field data from Open-Meteo (free, no key): place search, rain, heat and soil moisture by depth.

These numbers are put into the Gemini prompt as facts, so the model never has to guess the weather.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import requests

from .config import SOIL_WATER_LIMITS

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
TIMEOUT = 15

# Open-Meteo soil layers (cm) and the hourly variable that holds each one.
SOIL_LAYERS = [
    ("0–1 cm", "soil_moisture_0_to_1cm"),
    ("1–3 cm", "soil_moisture_1_to_3cm"),
    ("3–9 cm", "soil_moisture_3_to_9cm"),
    ("9–27 cm", "soil_moisture_9_to_27cm"),
    ("27–81 cm", "soil_moisture_27_to_81cm"),
]
PAST_DAYS = 30
FORECAST_DAYS = 16


class FieldDataError(RuntimeError):
    """Raised when a place can't be found or the weather service fails."""


def geocode(name: str) -> dict:
    """Turn a typed place name into coordinates. Tries the full text, then the first part before a comma."""
    tries = [name.strip()]
    if "," in name:
        tries.append(name.split(",")[0].strip())
    for q in tries:
        if not q:
            continue
        r = requests.get(GEOCODE_URL, params={"name": q, "count": 5, "language": "en"}, timeout=TIMEOUT)
        r.raise_for_status()
        results = r.json().get("results") or []
        if results:
            # Prefer a match whose region/country words appear in what the farmer typed.
            words = name.lower()
            # (then India, where the pilot is focused, then the bigger place).
            best = max(results, key=lambda p: (sum(
                1 for k in ("admin1", "admin2", "country") if p.get(k) and p[k].lower() in words),
                p.get("country_code") == "IN", p.get("population") or 0))
            return {
                "place": best["name"],
                "admin": best.get("admin1", ""),
                "district": best.get("admin2", ""),
                "country": best.get("country_code", ""),
                "country_name": best.get("country", ""),
                "lat": round(best["latitude"], 4),
                "lon": round(best["longitude"], 4),
                "tz": best.get("timezone", "auto"),
            }
    raise FieldDataError(f"Couldn't find “{name}”. Try the nearest town or district name.")


def fetch_field(lat: float, lon: float, soil: str = "Not sure") -> dict:
    """Fetch 30 days of past weather, a 16-day forecast and today's soil moisture, then summarise it."""
    params = {
        "latitude": lat,
        "longitude": lon,
        "daily": ",".join([
            "precipitation_sum", "precipitation_probability_max", "temperature_2m_max",
            "temperature_2m_min", "et0_fao_evapotranspiration", "weather_code",
        ]),
        "current": "temperature_2m,wind_speed_10m,is_day,weather_code,precipitation",
        "hourly": ",".join([v for _, v in SOIL_LAYERS] + ["soil_temperature_6cm"]),
        "past_days": PAST_DAYS,
        "forecast_days": FORECAST_DAYS,
        "timezone": "auto",
    }
    try:
        r = requests.get(FORECAST_URL, params=params, timeout=TIMEOUT)
        r.raise_for_status()
        raw = r.json()
    except requests.RequestException as err:
        raise FieldDataError(f"The weather service didn't answer ({err.__class__.__name__}). Try again in a minute.") from err
    return summarise(raw, soil)


def _round(v, n=1):
    return None if v is None else round(float(v), n)


def summarise(raw: dict, soil: str = "Not sure") -> dict:
    """Turn Open-Meteo's raw JSON into the small, readable summary the app and the prompt use."""
    daily = raw["daily"]
    hourly = raw["hourly"]
    offset = raw.get("utc_offset_seconds", 0)
    now_local = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(seconds=offset)
    today = now_local.strftime("%Y-%m-%d")

    days = []
    for i, d in enumerate(daily["time"]):
        days.append({
            "date": d,
            "rain": _round(daily["precipitation_sum"][i]) or 0.0,
            "chance": daily["precipitation_probability_max"][i],
            "tmax": _round(daily["temperature_2m_max"][i]),
            "tmin": _round(daily["temperature_2m_min"][i]),
            "et0": _round(daily["et0_fao_evapotranspiration"][i]),
            "code": daily["weather_code"][i],
            "past": d < today,
            "today": d == today,
        })
    past = [d for d in days if d["past"]]
    future = [d for d in days if not d["past"]]
    next7 = future[:7]

    # Soil moisture: take the latest hour that has already happened.
    stamp = now_local.strftime("%Y-%m-%dT%H:00")
    idx = max((i for i, t in enumerate(hourly["time"]) if t <= stamp), default=0)
    fc, wp = SOIL_WATER_LIMITS.get(soil, SOIL_WATER_LIMITS["Not sure"])
    layers = []
    for label, var in SOIL_LAYERS:
        theta = hourly[var][idx]
        if theta is None:
            continue
        avail = max(0.0, min(1.0, (theta - wp) / (fc - wp)))
        layers.append({
            "depth": label,
            "water": round(theta, 3),
            "available": round(avail * 100),
            "state": _moisture_word(avail),
        })
    soil_temp = _round(hourly["soil_temperature_6cm"][idx])
    if soil_temp is not None and soil_temp <= 0:  # the top ~9 cm is frozen: water is ice, not available to plants
        for l in layers:
            if l["depth"] in ("0–1 cm", "1–3 cm", "3–9 cm"):
                l["state"] = "frozen"
    root = [l for l in layers if l["depth"] in ("9–27 cm", "27–81 cm")]
    root_avail = round(sum(l["available"] for l in root) / len(root)) if root else None

    rain_past30 = round(sum(d["rain"] for d in past), 1)
    rain_past7 = round(sum(d["rain"] for d in past[-7:]), 1)
    rain_next7 = round(sum(d["rain"] for d in next7), 1)
    rain_next16 = round(sum(d["rain"] for d in future), 1)
    wet_days = [d for d in future if d["rain"] >= 5]
    hottest = max(next7, key=lambda d: d["tmax"] if d["tmax"] is not None else -99) if next7 else None
    coldest = min(next7, key=lambda d: d["tmin"] if d["tmin"] is not None else 99) if next7 else None
    et0_next7 = round(sum(d["et0"] or 0 for d in next7), 1)
    dry_streak = 0
    for d in reversed(past):
        if d["rain"] >= 2.5:
            break
        dry_streak += 1

    cold = any(d["tmin"] is not None and d["tmin"] <= 0 for d in past[-7:] + next7)
    return {
        "today": today,
        "precip_word": "Rain + snow" if cold else "Rain",
        "elevation": raw.get("elevation"),
        "utc_offset": offset,
        "now": {k: (raw.get("current") or {}).get(v) for k, v in {
            "temp": "temperature_2m", "wind": "wind_speed_10m", "is_day": "is_day", "code": "weather_code", "rain": "precipitation"}.items()},
        "updated": now_local.strftime("%H:%M"),
        "days": days,
        "layers": layers,
        "soil_temp": soil_temp,
        "frozen": soil_temp is not None and soil_temp <= 0,
        "root_available": root_avail,
        "root_state": _moisture_word((root_avail or 0) / 100) if root_avail is not None else "unknown",
        "rain_past30": rain_past30,
        "rain_past7": rain_past7,
        "rain_next7": rain_next7,
        "rain_next16": rain_next16,
        "dry_streak": dry_streak,
        "first_wet_day": wet_days[0]["date"] if wet_days else None,
        "hottest": {"date": hottest["date"], "t": hottest["tmax"]} if hottest else None,
        "coldest": {"date": coldest["date"], "t": coldest["tmin"]} if coldest else None,
        "et0_next7": et0_next7,
        "frost_days": sum(1 for d in next7 if d["tmin"] is not None and d["tmin"] <= 0),
    }


def _moisture_word(avail: float) -> str:
    if avail < 0.15:
        return "very dry"
    if avail < 0.4:
        return "dry"
    if avail < 0.75:
        return "moist"
    if avail < 0.95:
        return "wet"
    return "full"


def facts_block(place: dict, f: dict) -> str:
    """The FIELD DATA block that goes into the prompt. Plain sentences with real numbers."""
    fmt = lambda d: datetime.strptime(d, "%Y-%m-%d").strftime("%a %d %b")
    word = f.get("precip_word", "Rain")
    if word != "Rain":
        word = "Precipitation (rain + snow, as water)"
    lines = [
        f"Location: {place['place']}, {place.get('admin', '')}, {place.get('country_name', place.get('country', ''))} "
        f"({place['lat']}, {place['lon']}). Local date today: {fmt(f['today'])}.",
        f"{word} in the last 30 days: {f['rain_past30']} mm (last 7 days: {f['rain_past7']} mm). "
        f"Days since the last real {word.lower()} (≥2.5 mm): {f['dry_streak']}.",
        f"Forecast {word.lower()}: next 7 days {f['rain_next7']} mm, next 16 days {f['rain_next16']} mm."
        + (f" First day with ≥5 mm: {fmt(f['first_wet_day'])}." if f["first_wet_day"] else " No day with ≥5 mm in the next 16 days."),
    ]
    if f["hottest"] and f["coldest"]:
        lines.append(
            f"Next 7 days temperature: hottest {f['hottest']['t']}°C on {fmt(f['hottest']['date'])}, "
            f"coldest {f['coldest']['t']}°C on {fmt(f['coldest']['date'])}"
            + (f"; {f['frost_days']} day(s) at or below 0°C." if f["frost_days"] else ".")
        )
    lines.append(f"Crop water use (reference evapotranspiration ET0) next 7 days: {f['et0_next7']} mm.")
    if f["layers"]:
        soil = "; ".join(f"{l['depth']} {l['state']} ({l['available']}% of plant-available water)" for l in f["layers"])
        lines.append(f"Soil moisture now (model estimate): {soil}.")
    if f["soil_temp"] is not None:
        lines.append(f"Soil temperature at 6 cm: {f['soil_temp']}°C" + (" (frozen)." if f["frozen"] else "."))
    return "\n".join(lines)
