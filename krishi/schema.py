"""The exact shape Gemini must answer in (structured JSON output).

Asking for a schema instead of free text is the main formatting fix from validation:
every reply now arrives as a headline, 3-5 numbered steps, and a "why" for each step.
"""

from typing import Literal

from pydantic import BaseModel, Field

Basis = Literal[
    "forecast", "past_rain", "soil_moisture", "temperature", "crop_stage",
    "soil_type", "water_source", "preference", "local_practice", "photo",
]


class Step(BaseModel):
    action: str = Field(description="One thing the farmer should do. Start with a verb. At most 20 words.")
    when: str = Field(description="When to do it, short: 'Today', 'This week', 'Before Thu 17 Dec', 'At sowing'.")
    why: str = Field(description="One plain sentence: why this helps, naming the field data or local practice it rests on.")
    based_on: list[Basis] = Field(description="Which inputs this step rests on (1-3 items).")


class Advice(BaseModel):
    headline: str = Field(description="The single most important thing to do now, in at most 16 words.")
    situation: str = Field(description="What the field data says about this farm right now, in at most 35 words, with real numbers.")
    diagnosis: str = Field(description="Only for photo questions: the most likely problem and one look-alike to rule out. Otherwise an empty string.")
    steps: list[Step] = Field(description="3 to 5 steps, most urgent first.")
    avoid: str = Field(description="One thing NOT to do, and why, in one sentence.")
    get_help_if: str = Field(description="The warning signs that mean the farmer should contact the named local expert, in one sentence.")
    confidence: Literal["high", "medium", "low"]
    confidence_reason: str = Field(description="Why you are this confident, in at most 20 words.")


CHECK_IDS = ["local", "reasoned", "plain", "actionable", "safe", "grounded"]


class CheckResult(BaseModel):
    id: Literal["local", "reasoned", "plain", "actionable", "safe", "grounded"]
    passed: bool
    note: str = Field(description="At most 15 words, in English, saying what is good or what is wrong.")


class Verdict(BaseModel):
    checks: list[CheckResult]
