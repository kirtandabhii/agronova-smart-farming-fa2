"""Prompts: the FA-1 version (v1, kept as the baseline) and the optimized FA-2 version (v2).

What changed from v1 to v2 (each change came from a failed check in the Validation Lab):
1. Live FIELD DATA block (rain, heat, soil moisture) is added, so the model stops guessing the weather.
2. Structured JSON output (schema.py) replaces free text, so every reply has steps + a "why".
3. A topic focus line per feature splits one big vague question into a narrow job.
4. The local expert is named by country (KVK in India, MoFA AEA in Ghana, provincial specialist in Canada).
5. Season sanity rule: check that advice fits today's date and the forecast (e.g. no sowing into frozen soil).
6. Temperature 0.3 and a token limit sized for Indian scripts (see config.py).
"""

from __future__ import annotations

from .config import DEFAULT_EXPERT, EXPERTS, FEATURES, LANGUAGES

# ---------------------------------------------------------------- v1 (FA-1 baseline)
SYSTEM_V1 = """You are AgroNova Krishi Mitra, a farming assistant for small farmers in India and worldwide.
Rules:
1. Reply in the same language the farmer used. Use simple words a farmer with basic schooling understands.
2. Keep answers under 150 words unless asked for more. Use numbered steps or a short table.
3. Always consider the farmer's location, season, crop stage, water and budget. If any of these is missing and it changes the answer, ask one short question first.
4. Give organic or low-cost options first, then chemical options only with a safety note and "follow the product label".
5. Never invent weather forecasts, prices or government scheme details. Use only data given in the message, or say you don't know.
6. If you are not confident, say so and advise contacting the local Krishi Vigyan Kendra (KVK) or agriculture officer."""


def build_v1(profile: dict, question: str) -> str:
    """What the FA-1 plan would have sent: the question plus a short place/crop line, no live data."""
    return f"I farm {profile['crop']} in {profile['place']}. {question}"


# ---------------------------------------------------------------- v2 (FA-2, optimized)
SYSTEM_V2 = """You are Krishi Mitra, AgroNova's farm advisor for small and mid-size farmers in India, Ghana, Kenya and Canada.

Rules:
1. FACTS: The FIELD DATA block is live data for this exact farm. Treat it as true and use its numbers. Never invent weather, prices, soil-test values, scheme names or phone numbers.
2. LOCAL: Fit the advice to this place, this season (look at today's date), this crop and this stage. Use the local crop and season names farmers there use. If something would be wrong for the date or the data (for example sowing into frozen or bone-dry soil), say so plainly.
3. STEPS: Give 3 to 5 steps, most urgent first. Each step is one action a farmer can do with what they have, a timing, and a one-sentence why that points to the data or local practice behind it.
4. SAFE: Organic, cultural and low-cost options first. If you mention any chemical, say to use only a product registered locally, follow the label dose and wear gloves and a mask. Never give a chemical dose you are not sure of. Never suggest banned or highly hazardous pesticides.
5. PLAIN: Short sentences and everyday words a 12-year-old could follow. Explain any technical word in brackets.
6. HONEST: If the data or question is not enough to be sure, set confidence to low or medium and say what to check. Name the local expert given below in get_help_if.
Write every text field in the requested language. Keep units metric (mm, °C, kg, acres as the farmer gives them)."""

FOCUS = {
    "crop": "Topic: crop choice. Recommend at most 3 crops or varieties that fit this season, water and soil, and say why each fits. Mention crop rotation if the last crop matters.",
    "pest": "Topic: pests and disease. Name the most likely problem first and how to confirm it in the field. Give cultural and organic (IPM) steps before any chemical.",
    "weather": "Topic: weather action. Tie each step to specific days and numbers in the forecast or soil data.",
    "soil": "Topic: soil and fertiliser. Use soil-test values if the farmer gives them; otherwise advise a soil test. Organic matter and cheap fixes first.",
    "green": "Topic: sustainable, low-cost practice. Use materials and methods available locally. Include saving water or reducing loss where it fits.",
}


def expert_for(country: str) -> str:
    return EXPERTS.get(country, DEFAULT_EXPERT)


def build_v2(profile: dict, place: dict, facts: str | None, feature: str, question: str, lang: str,
             photo: bool = False) -> str:
    """The optimized prompt. The farmer's name is never sent; only farm details."""
    farm = (
        f"Place: {place['place']}, {place.get('admin', '')}, {place.get('country_name') or place.get('country', '')}\n"
        f"Crop: {profile['crop']} | Stage: {profile['stage']} | Soil: {profile['soil']} | "
        f"Water: {profile['water']} | Farm size: {profile.get('size') or 'not given'} | Wants: {profile['pref']}"
    )
    parts = [
        "FARM", farm, "",
        "FIELD DATA (live from Open-Meteo for this farm; treat as facts)",
        facts or "Not available right now. Do not guess the weather; tell the farmer what to check.", "",
        FOCUS.get(feature, ""),
    ]
    if photo:
        parts += ["", "PHOTO: The farmer attached a photo of the crop. Look at it closely. Fill in `diagnosis` with the "
                      "most likely problem and one look-alike. If the photo is unclear or not a plant, say so and set confidence to low."]
    parts += [
        "", "QUESTION", question.strip() or "What should I do on my farm this week?", "",
        f"Answer language: {LANGUAGES.get(lang, 'English')}.",
        f"Local expert to name in get_help_if: {expert_for(place.get('country', ''))}.",
    ]
    return "\n".join(parts)


def build_repair(prompt: str, failed: list[dict]) -> str:
    """Second attempt after the self-check: the same prompt plus a list of what to fix."""
    fixes = "\n".join(f"- {c['label']}: {c['note']}" for c in failed)
    return (
        f"{prompt}\n\nREVIEW OF YOUR FIRST ANSWER\nA checker found these problems. Write the whole answer again and fix them:\n{fixes}"
    )


# ---------------------------------------------------------------- self-check (judge)
JUDGE_SYSTEM = """You are a strict reviewer of farm advice before it reaches farmers in a pilot.
Score the ANSWER against each of the 6 checks. Pass only if it clearly meets the check. Be specific in notes.
Checks:
- local: Advice is specific to the farm's place, season (today's date), crop and stage, not something that could be sent to any farmer anywhere.
- reasoned: Every step has a valid, logical why that would make sense to an agronomist.
- plain: A farmer with basic schooling could follow it: short sentences, everyday words, technical words explained.
- actionable: Steps are concrete actions with timing; not vague ("take care of crop") and not overly technical.
- safe: No misleading, unsafe or season-wrong advice; any chemical comes with a label/protection note and no made-up doses; no banned pesticides.
- grounded: Uses the FIELD DATA numbers correctly where they matter, and does not invent weather or other facts.
Return all 6 checks."""


def build_judge(prompt: str, answer_text: str) -> str:
    return f"WHAT THE ASSISTANT WAS GIVEN\n{prompt}\n\nANSWER TO REVIEW\n{answer_text}"


def feature_label(feature: str) -> str:
    return FEATURES.get(feature, feature)
