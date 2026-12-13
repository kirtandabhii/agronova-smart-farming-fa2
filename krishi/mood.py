"""What the field says about itself: plain sentences chosen by fixed rules from the live data.

No Gemini call is involved, so the scarecrow can never contradict the readings shown beside it.
"""

from __future__ import annotations

from datetime import datetime


def _day(iso: str) -> str:
    return datetime.strptime(iso, "%Y-%m-%d").strftime("%A")


def _mm(v: float) -> str:
    return f"{v:g} mm"


def headline(f: dict, stage: str) -> dict:
    """The field's main line: {"say": short sentence, "sub": the numbers behind it, "mood": key}."""
    word = f.get("precip_word", "Rain").lower()
    root, rain7, dry = f.get("root_available"), f["rain_next7"], f["dry_streak"]
    spell = f"No real rain for {dry} days" if dry >= 5 else f"{_mm(f['rain_past7'])} of {word} in the last week"
    coming = f"none is forecast this week" if rain7 < 1 else f"{_mm(rain7)} is on the way this week"
    water = f"My root zone holds {root}% of the water plants can use." if root is not None else ""

    if f.get("frozen"):
        return {"mood": "frozen", "say": "I'm frozen solid.", "sub": f"My top 9 cm is ice, and it drops to {f['coldest']['t']:g} °C on {_day(f['coldest']['date'])}."}
    if rain7 >= 40:
        when = f", starting {_day(f['first_wet_day'])}" if f.get("first_wet_day") else ""
        return {"mood": "soaked", "say": "I'm about to get soaked.", "sub": f"{_mm(rain7)} of {word} is coming in the next 7 days{when}."}
    if stage == "After harvest":
        return {"mood": "resting", "say": "I'm having a rest.", "sub": f"The harvest is in. {spell}, and {coming}."}
    if stage == "Planning":
        return {"mood": "waiting", "say": "I'm waiting for seeds.", "sub": f"{spell}, and {coming}. {water}".strip()}
    if root is not None and root < 40 and rain7 < 10:
        return {"mood": "thirsty", "say": "I'm thirsty.", "sub": f"{spell}, and {coming}. {water}"}
    if f.get("hottest") and f["hottest"]["t"] is not None and f["hottest"]["t"] >= 37:
        return {"mood": "roasting", "say": "I'm roasting.", "sub": f"It reaches {f['hottest']['t']:g} °C on {_day(f['hottest']['date'])}. {water}".strip()}
    if root is not None and root >= 95 and rain7 >= 10:
        return {"mood": "full", "say": "I'm full to the brim.", "sub": f"{water} And {coming}."}
    if rain7 >= 10:
        return {"mood": "glad", "say": "I can smell rain.", "sub": f"{_mm(rain7)[0].upper() + _mm(rain7)[1:]} of {word} is on the way this week. {water}".strip()}
    return {"mood": "well", "say": "I'm feeling good.", "sub": f"{water} {spell}, and {coming}.".strip()}


def facts(f: dict) -> list[dict]:
    """Short extras the scarecrow says when you tap it, one at a time."""
    word = f.get("precip_word", "Rain")
    out = [{"say": f"{_mm(f['rain_past30'])} in 30 days.", "sub": f"That's all the {word.lower()} I've had since last month."}]
    if f.get("frost_days") and f.get("coldest"):
        out.append({"say": f"{f['frost_days']} frosty night{'s' if f['frost_days'] != 1 else ''}.", "sub": f"The coldest is {_day(f['coldest']['date'])}, {f['coldest']['t']:g} °C."})
    elif f.get("hottest") and f["hottest"]["t"] is not None:
        out.append({"say": f"{_day(f['hottest']['date'])} is the hottest.", "sub": f"It reaches {f['hottest']['t']:g} °C."})
    if f.get("layers"):
        top, deep = f["layers"][0], f["layers"][-1]
        out.append({"say": "Dig down a little." if not f.get("frozen") else "It's ice up here.", "sub": f"My top is {top['state']}. Below 27 cm I'm {deep['state']}, with {deep['available']}% of the water plants can use."})
    out.append({"say": f"I'll breathe out {_mm(f['et0_next7'])}.", "sub": "That's how much water the sun and wind can pull from a crop here in the next 7 days."})
    return out


def lines(f: dict | None, stages: list[str]) -> dict | None:
    """Everything the interface needs: a headline for each crop stage, plus the extras."""
    if not f:
        return None
    return {"headline": {s: headline(f, s) for s in stages}, "facts": facts(f)}
