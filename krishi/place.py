"""Where a farm is: turn a point on the map into a village, taluka, district and state, and gather a few facts about it.

Names come from OpenStreetMap (Nominatim), PIN codes from India Post, the short description from Wikipedia.
Every lookup may fail quietly: the app still works with just the weather.
"""

from __future__ import annotations

import re
import time
from concurrent.futures import ThreadPoolExecutor

import requests

UA = {"User-Agent": "farm-weather-demo/1.0"}
WIKI = "https://en.wikipedia.org/w/api.php"


def _get(url: str, timeout: float = 5, **params) -> dict | list:
    r = requests.get(url, params=params, headers=UA, timeout=timeout)
    r.raise_for_status()
    return r.json()


def tidy(name: str) -> str:
    """Some villages are typed into the map as "kOTDA SAGHNI". Fix the capitals, leave normal names alone."""
    return name.title() if len(name) > 3 and (name.isupper() or name[:1].islower()) else name


def district_name(s: str) -> str:
    """ "Anand DIstrict" and "Valsad district" both become the plain name."""
    return tidy(re.sub(r"\s+district$", "", (s or "").strip(), flags=re.I))


def reverse(lat: float, lon: float) -> dict:
    """The village or town at a point. Raises if nothing is there (open sea, for example)."""
    j = _get("https://nominatim.openstreetmap.org/reverse", lat=round(lat, 4), lon=round(lon, 4), format="jsonv2", zoom=14, **{"accept-language": "en"})
    a = j.get("address") or {}
    if not a:
        raise LookupError("There's no village at that point. Try a spot on land.")
    district = district_name(a.get("state_district") or a.get("county") or "")
    taluka = re.sub(r"\s+(taluka|tehsil|tahsil|mandal|taluk)$", "", a.get("county") or a.get("municipality") or "", flags=re.I)
    name = next((a[k] for k in ("village", "hamlet", "town", "city", "suburb", "municipality", "county", "state_district") if a.get(k)), j.get("name") or "This spot")
    name = tidy(re.sub(r"\s+(taluka|tehsil|tahsil)$", "", name, flags=re.I))
    return {"place": name, "admin": a.get("state", ""), "district": district, "taluka": taluka if taluka != district else "",
            "country": (a.get("country_code") or "").upper(), "country_name": a.get("country", ""), "lat": round(lat, 4), "lon": round(lon, 4)}


def _norm(s: str) -> str:
    return re.sub(r"[^a-z]", "", (s or "").lower())


def pin_code(name: str, district: str) -> str:
    """India Post's PIN for this place, only when both the post office and the district match."""
    j = _get(f"https://api.postalpincode.in/postoffice/{requests.utils.quote(name)}", timeout=6)
    rows = [o for o in (j[0].get("PostOffice") or []) if _norm(o["Name"]).startswith(_norm(name)) and (not district or _norm(district)[:5] in _norm(o["District"]))]
    rows.sort(key=lambda o: (_norm(o["Name"]) != _norm(name), {"Head Post Office": 0, "Sub Post Office": 1}.get(o["BranchType"], 2)))
    return rows[0]["Pincode"] if rows else ""


def pick_article(name: str, titles: list[str]) -> str | None:
    """The nearby Wikipedia article that is the village itself, not its railway station or constituency."""
    n = _norm(name)
    for t in titles:
        if _norm(t.split(",")[0].split(" (")[0]) == n:
            return t
    return None


def wiki(p: dict) -> dict | None:
    near = _get(WIKI, action="query", list="geosearch", gscoord=f"{p['lat']}|{p['lon']}", gsradius=10000, gslimit=30, format="json")
    title = pick_article(p["place"], [g["title"] for g in near.get("query", {}).get("geosearch", [])]) or (f"{p['district']} district" if p.get("district") else None)
    if not title:
        return None
    j = _get(WIKI, action="query", prop="extracts|info", exintro=1, explaintext=1, exsentences=2, inprop="url", redirects=1, titles=title, format="json")
    page = next(iter(j["query"]["pages"].values()))
    text = re.sub(r"\s+", " ", re.sub(r"\s*\([^)]*\)", "", page.get("extract") or "")).strip()
    return {"title": page["title"], "text": text[:300], "url": page.get("fullurl", "")} if text else None


def details(p: dict) -> dict:
    """PIN and a short description, fetched side by side. Missing pieces are simply left out."""
    out: dict = {}
    ex = ThreadPoolExecutor(2)
    jobs = {"wiki": ex.submit(wiki, p)}
    if p.get("country") == "IN":
        jobs["pin"] = ex.submit(pin_code, p["place"], p.get("district", ""))
    end = time.monotonic() + 6
    for k, f in jobs.items():
        try:
            out[k] = f.result(timeout=max(0.1, end - time.monotonic()))
        except Exception:  # a slow or missing service never blocks the farm
            out[k] = None
    ex.shutdown(wait=False, cancel_futures=True)  # don't wait for a lookup that ran out of time
    return out
