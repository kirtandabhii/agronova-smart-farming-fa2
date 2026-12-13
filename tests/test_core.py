"""Tests for the parts that don't need the internet: field summary, prompts, checklist rules, the usage log."""

from datetime import date, timedelta

import pytest

from krishi import checks as ck
from krishi import field, mood, prompts, store
from krishi.config import PERSONAS
from krishi.schema import Advice, CheckResult, Step, Verdict

SUNIL = PERSONAS[0]
PLACE = {"place": "Ausa", "admin": "Maharashtra", "country": "IN", "country_name": "India", "lat": 18.25, "lon": 76.5}


def raw_open_meteo(rain_past=0.0, rain_future=0.0, theta=0.25, tmin=18.0, soil_t=25.0):
    """A small fake Open-Meteo reply: 30 past days + 16 forecast days, hourly soil data."""
    today = date.today()
    days = [today + timedelta(days=i) for i in range(-30, 16)]
    hours = [f"{d.isoformat()}T{h:02d}:00" for d in days for h in range(24)]
    n = len(days)
    daily = {
        "time": [d.isoformat() for d in days],
        "precipitation_sum": [rain_past if d < today else rain_future for d in days],
        "precipitation_probability_max": [10] * n,
        "temperature_2m_max": [31.0] * n,
        "temperature_2m_min": [tmin] * n,
        "et0_fao_evapotranspiration": [4.5] * n,
        "weather_code": [0] * n,
    }
    hourly = {"time": hours, "soil_temperature_6cm": [soil_t] * len(hours)}
    for _, var in field.SOIL_LAYERS:
        hourly[var] = [theta] * len(hours)
    return {"daily": daily, "hourly": hourly, "utc_offset_seconds": 19800}


def advice(**over):
    base = dict(
        headline="Give a light irrigation to your chana in Ausa before Sunday.",
        situation="No rain fell for 30 days and none is forecast. Top soil holds 18% of usable water.",
        diagnosis="",
        steps=[
            Step(action="Give one light irrigation from the borewell.", when="Before Sun 13 Dec",
                 why="The top soil is dry and no rain is coming for 16 days.", based_on=["soil_moisture", "forecast"]),
            Step(action="Put up 2 pheromone traps per acre.", when="This week",
                 why="Traps show early if pod borer moths are arriving.", based_on=["crop_stage"]),
            Step(action="Place bird perches across the field.", when="This week",
                 why="Birds sit on them and eat pod borer caterpillars for free.", based_on=["local_practice"]),
        ],
        avoid="Don't flood the field, because wet black soil can rot chana roots.",
        get_help_if="Call the KVK if you count more than one caterpillar per metre of row.",
        confidence="high", confidence_reason="The data clearly shows a dry spell.",
    )
    base.update(over)
    return Advice(**base)


# ------------------------------------------------------------------ field data
def test_summary_counts_rain_and_dry_streak():
    f = field.summarise(raw_open_meteo(rain_past=0.0, rain_future=2.0), "Black (clay)")
    assert f["rain_past30"] == 0.0
    assert f["rain_next7"] == 14.0
    assert f["dry_streak"] == 30
    assert f["first_wet_day"] is None  # 2 mm/day never reaches the 5 mm "wet day" mark


def test_soil_moisture_becomes_plant_available_percent():
    f = field.summarise(raw_open_meteo(theta=0.32), "Black (clay)")  # clay: wilting 0.22, full 0.42
    assert f["layers"][0]["available"] == 50
    assert f["layers"][0]["state"] == "moist"


def test_frozen_soil_is_flagged():
    f = field.summarise(raw_open_meteo(tmin=-15, soil_t=-4), "Clay loam")
    assert f["frozen"] is True
    assert f["frost_days"] == 7
    assert [l["state"] for l in f["layers"][:3]] == ["frozen"] * 3   # top 9 cm is ice, not usable water
    assert f["precip_word"] == "Rain + snow"
    assert "rain + snow" in field.facts_block(PLACE, f)


def test_facts_block_has_real_numbers_and_no_name():
    f = field.summarise(raw_open_meteo(rain_past=1.0), "Black (clay)")
    facts = field.facts_block(PLACE, f)
    assert "30.0 mm" in facts and "Ausa" in facts
    assert "Sunil" not in facts


# ------------------------------------------------------------------ prompts
def test_v2_prompt_never_sends_the_farmers_name():
    p = prompts.build_v2(SUNIL, PLACE, "FACTS", "weather", SUNIL["question"], "mr")
    assert SUNIL["name"].split()[0] not in p
    assert "Marathi" in p and "FACTS" in p


def test_expert_depends_on_country():
    assert "Kisan Call Centre" in prompts.expert_for("IN")
    assert "MoFA" in prompts.expert_for("GH")
    assert "KVK" not in prompts.expert_for("CA")
    assert prompts.expert_for("BR") == "your local agricultural extension office"


def test_missing_data_tells_model_not_to_guess():
    p = prompts.build_v2(SUNIL, PLACE, None, "weather", "Will it rain?", "en")
    assert "Do not guess the weather" in p


def test_repair_prompt_lists_failed_checks():
    p = prompts.build_repair("BASE", [{"label": "Plain", "note": "Too technical."}])
    assert p.startswith("BASE") and "Plain: Too technical." in p


# ------------------------------------------------------------------ checklist rules
def test_good_answer_passes_all_rules():
    rules = ck.rule_checks(advice(), SUNIL, PLACE, "en", has_data=True)
    assert all(r["ok"] for r in rules.values()), rules


def test_banned_pesticide_fails_safe():
    bad = advice(steps=advice().steps[:2] + [Step(action="Spray endosulfan on the crop.", when="Today",
                                                   why="It kills pod borer quickly in chana fields.", based_on=["crop_stage"])])
    assert ck.rule_checks(bad, SUNIL, PLACE, "en", True)["safe"]["ok"] is False


def test_chemical_without_label_note_fails_safe():
    bad = advice(get_help_if="Ask a neighbour.",
                 steps=advice().steps[:2] + [Step(action="Spray cypermethrin once.", when="Today",
                                                  why="It kills the caterpillars on the pods fast.", based_on=["crop_stage"])])
    assert ck.rule_checks(bad, SUNIL, PLACE, "en", True)["safe"]["ok"] is False


def test_too_few_steps_fails_actionable():
    assert ck.rule_checks(advice(steps=advice().steps[:2]), SUNIL, PLACE, "en", True)["actionable"]["ok"] is False


def test_step_without_data_fails_grounded():
    steps = [s.model_copy(update={"based_on": ["local_practice"]}) for s in advice().steps]
    assert ck.rule_checks(advice(steps=steps), SUNIL, PLACE, "en", True)["grounded"]["ok"] is False


def test_non_english_leaves_language_checks_to_reviewer():
    rules = ck.rule_checks(advice(), SUNIL, PLACE, "mr", True)
    assert rules["plain"]["ok"] is None and rules["local"]["ok"] is None


def test_merge_needs_rule_and_reviewer_to_agree():
    rules = ck.rule_checks(advice(), SUNIL, PLACE, "en", True)
    verdict = Verdict(checks=[CheckResult(id=i, passed=(i != "plain"), note="x") for i in ck.CHECK_IDS])
    merged = ck.merge(rules, verdict)
    assert ck.score(merged) == 5
    assert next(c for c in merged if c["id"] == "plain")["passed"] is False


def test_merge_without_reviewer_uses_rules():
    merged = ck.merge(ck.rule_checks(advice(), SUNIL, PLACE, "en", True), None)
    assert ck.score(merged) == 6


def test_flesch_prefers_short_plain_sentences():
    easy, _ = ck.flesch("Give water today. The soil is dry. Rain is not coming.")
    hard, _ = ck.flesch("Implement supplementary irrigation interventions considering evapotranspirational deficits.")
    assert easy > hard


# ------------------------------------------------------------------ usage log
def test_log_and_stats(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB", tmp_path / "usage.db")
    assert store.stats() == {"total": 0}
    result = {"id": "a1", "model": "m", "seconds": 9.5, "score": 6, "first_score": 4, "retried": True}
    store.log_answer(result, "IN", "weather", "mr", False)
    store.log_answer(None, "GH", "pest", "en", False, error="busy")
    store.log_feedback("a1", 1, "Very clear")
    s = store.stats()
    assert s["answered"] == 1 and s["errors"] == 1
    assert s["fixed_by_retry"] == 1 and s["thumbs_up"] == 1
    assert s["comments"][0]["comment"] == "Very clear"


# ------------------------------------------------------------------ the field's voice
def _field(**over):
    f = field.summarise(raw_open_meteo(theta=0.30), "Black (clay)")
    f.update(over)
    return f


@pytest.mark.parametrize("over,stage,expected", [
    (dict(root_available=30, rain_next7=0.0), "Growing", "thirsty"),
    (dict(root_available=68, rain_next7=0.0), "Growing", "well"),          # never thirsty over moist roots
    (dict(root_available=30, rain_next7=25.0), "Growing", "glad"),         # rain on the way: not thirsty
    (dict(root_available=30, rain_next7=66.0), "Growing", "soaked"),
    (dict(root_available=30, rain_next7=0.0), "After harvest", "resting"),
    (dict(frozen=True, coldest={"date": "2026-12-12", "t": -21.2}), "Planning", "frozen"),
])
def test_mood_follows_the_data(over, stage, expected):
    assert mood.headline(_field(**over), stage)["mood"] == expected


def test_mood_quotes_the_same_numbers_as_the_readings():
    f = _field(root_available=33, rain_next7=0.0)
    assert "33%" in mood.headline(f, "Growing")["sub"]
    assert f"{f['rain_past30']:g} mm" in mood.facts(f)[0]["say"]


def test_cut_off_answer_moves_to_the_next_model(monkeypatch):
    from types import SimpleNamespace as NS

    from krishi import gemini
    tried = []

    def fake_call(models, contents, config):
        tried.append(models[0])
        good = len(tried) > 1
        return NS(parsed=advice() if good else None, text="" if good else '{"headline": "Give wat'), gemini.CallInfo(model=models[0])

    monkeypatch.setattr(gemini, "_call", fake_call)
    got, info = gemini.ask_advice("s", "p")
    assert got.headline.startswith("Give a light irrigation")
    assert tried[0] != tried[1] and info.model == tried[1]


# ---------- India first: regions, seasons, villages
def test_seasons_follow_the_indian_farm_year():
    from datetime import date
    from krishi import india
    assert [india.season(date(2026, m, 15)) for m in (1, 5, 7, 10, 12)] == ["rabi", "zaid", "kharif", "kharif", "rabi"]


def test_every_gujarat_region_is_found_and_other_countries_are_not():
    from datetime import date
    from krishi import india
    for district, name in (("Amreli", "Saurashtra"), ("Mahesana", "North"), ("Anand", "Central"), ("Dang", "South"), ("Kutch", "Kutch")):
        r = india.region("Gujarat", district, date(2026, 12, 1))
        assert name in r["name"] and r["season"] == "rabi" and r["lang"] == "gu"
    assert india.region("Ashanti") is None


def test_map_pins_are_all_inside_india():
    from krishi import india
    pins = [p for towns in india.DISTRICTS.values() for p in towns]
    assert len(india.DISTRICTS["Gujarat"]) == 34 and len(pins) > 300
    assert all(6 < p["lat"] < 37.5 and 68 < p["lon"] < 97.5 for p in pins)


def test_suggested_crop_and_soil_are_ones_the_app_knows():
    from krishi import config as C, india
    for state in india.STATES:
        s = india.suggest(india.region(state))
        assert s["soil"] in C.SOILS and s["crop"] and s["lang"] in C.LANGUAGES


def test_region_line_says_it_is_not_a_field_reading():
    from krishi import india
    line = india.prompt_line({"district": "Amreli"}, india.region("Gujarat", "Amreli"))
    assert "Amreli district" in line and "not a reading of this field" in line
    assert india.prompt_line({}, None) == ""


def test_village_names_and_articles():
    from krishi import place
    assert place.tidy("kOTDA SAGHNI") == "Kotda Saghni" and place.tidy("Amreli") == "Amreli"
    assert place.district_name("Anand DIstrict") == place.district_name("Anand") == "Anand"
    assert place.pick_article("Anand", ["Anand railway station", "Anand, Gujarat"]) == "Anand, Gujarat"
    assert place.pick_article("Amreli", ["Amreli Assembly constituency"]) is None


def test_pin_code_needs_both_village_and_district(monkeypatch):
    from krishi import place
    rows = [{"Name": "Gondal", "District": "Mahbubnagar", "BranchType": "Branch Post Office", "Pincode": "509001"},
            {"Name": "Gondal", "District": "Rajkot", "BranchType": "Sub Post Office", "Pincode": "360311"}]
    monkeypatch.setattr(place, "_get", lambda *a, **k: [{"PostOffice": rows}])
    assert place.pin_code("Gondal", "Rajkot") == "360311"
    assert place.pin_code("Gondal", "Surat") == ""
