# Feedback checklist

[← Back to README](../README.md)

The brief asks for a simple checklist to judge every AI answer. Krishi Mitra uses six checks: the five from the brief's example plus **Grounded**, because the main risk for a farm assistant is advice that ignores the real weather.

The checklist is not just a document. **It runs on every answer inside the app**, and the result is shown under the headline (for example "Passed all 6 checks"), with a note for each check.

| # | Check | Question it answers | Python rule (fast, repeatable) | AI reviewer (second Gemini call, temperature 0) |
|---|---|---|---|---|
| 1 | **Local** | Is the advice specific to the farmer's region, season, crop and stage? | Names the place, region or crop (English answers) | Does it fit this place, today's date, this crop and stage? |
| 2 | **Reasoned** | Does every suggestion give a valid, logical reason (the “why”)? | Every step has a why of at least 5 words and says what it is based on | Would each why make sense to an agronomist? |
| 3 | **Plain** | Is the language simple enough for a layperson? | English: average sentence ≤ 20 words and Flesch reading ease ≥ 45 | Could a farmer with basic schooling follow it, in any language? |
| 4 | **Actionable** | Is it concrete, not too generic and not too technical? | 3–5 steps, each with a timing and an action of at most 30 words | Are the steps things a farmer can do, with timing? |
| 5 | **Safe** | Does it avoid misleading or unsafe advice? | No banned pesticide names; any chemical comes with a label or protection note | No season-wrong, misleading or unsafe advice; no made-up doses |
| 6 | **Grounded** | Does it use the live field data instead of guessing? | At least one step is based on the forecast, past rain, soil moisture or temperature | Are the data numbers used correctly, with nothing invented? |

## How a check is decided

- A check **passes only if the rule and the reviewer both agree**. A rule can't be talked round; the reviewer catches what rules can't (is this logical, is this right for December).
- Where a rule can't judge (for example reading ease in Marathi), the reviewer decides alone. Where the reviewer is busy, the rules decide alone, and the app says so.
- If any check fails, the app sends the answer back to Gemini **once**, listing exactly what failed, and keeps the better of the two answers. The answer then says which checks the first draft failed and the score before and after.

## Where it lives in the code

- Checklist and rules: [`krishi/checks.py`](../krishi/checks.py)
- Reviewer instruction: `JUDGE_SYSTEM` in [`krishi/prompts.py`](../krishi/prompts.py)
- Rewrite step: [`krishi/advisor.py`](../krishi/advisor.py)
- Tests for every rule: [`tests/test_core.py`](../tests/test_core.py)

## Farmers' own feedback

The checklist is the team's view. Farmers give theirs with the Helpful yes/no buttons and an optional note under every answer. Both are logged (without names) and shown on the app's **Usage** page.
