# Krishi Mitra · AgroNova Smart Farming Assistant (FA-2)

**Course:** CRS – Artificial Intelligence, Generative AI · **Assessment:** Formative Assessment 2 (Web App Building, API Integration, Deployment)

**🌱 Live app:** [agronova-krishi-mitra.streamlit.app](https://agronova-krishi-mitra.streamlit.app) · **FA-1 repo:** [agronova-smart-farming-fa1](https://github.com/kirtandabhii/agronova-smart-farming-fa1)

Most AI farm assistants send a question to a chatbot and print the reply. **Krishi Mitra shows its work.** Before it asks Gemini anything, it reads the live rain, heat and soil moisture for the farmer's exact field. Every answer comes back as numbered steps, each with a reason and the data it rests on. Then a six-point checklist tests the answer before the farmer sees it, and Gemini rewrites it if anything fails.

![Krishi Mitra on a desktop: the talking field, the 16-day strip and the question box](docs/img/desktop-home.png)

| Phone (Safari engine) | A checked answer |
| --- | --- |
| <img src="docs/img/phone-home.png" width="300" alt="Krishi Mitra on a phone"> | <img src="docs/img/desktop-answer.png" width="520" alt="A checked answer"> |

---

## Where each rubric item is answered

| What the brief asks for | Where to find it |
| --- | --- |
| **Design & implementation:** clean, working `app.py` with a functional UI that takes user inputs | [`app.py`](app.py) · the **Ask** page: farm form (place, crop, stage, soil, water, size, preference), 5 topics, free question, 7 answer languages, photo upload |
| Relevant, formatted responses using the Gemini API | [`krishi/gemini.py`](krishi/gemini.py) · [`krishi/schema.py`](krishi/schema.py) (structured JSON answers) · answer cards in the app |
| Excellent interface | A custom interface on top of Streamlit ([`ui/`](ui)), designed with the Hallmark and antislop design rules: see the screenshots and [Design](#design) |
| **Step 4:** formatted outputs with a short “why” for each suggestion, for at least 5 real prompts | [docs/formatted-outputs.md](docs/formatted-outputs.md) (6 farms, raw vs formatted) · every answer in the app |
| **Step 5:** 5–6 test prompts from different regions, compared with trusted sources | [docs/validation.md](docs/validation.md) · the app's **Testing** page |
| Prompt, temperature and length changes that improved results | [docs/validation.md](docs/validation.md#parameter-tests) · [`validation/changes.json`](validation/changes.json) · [`krishi/prompts.py`](krishi/prompts.py) (v1 and v2 side by side) |
| Feedback checklist | [docs/feedback-checklist.md](docs/feedback-checklist.md), run live on every answer |
| User interaction monitoring and feedback collection | The app's **Usage** page: use by country, topic and language, scores, Helpful ratings and notes ([`krishi/store.py`](krishi/store.py)) |
| **Deployment:** `requirements.txt`, public GitHub repo, live Streamlit Cloud link | [`requirements.txt`](requirements.txt) · [Deploy](#deploy-on-streamlit-community-cloud) · link at the top |
| Tested on several devices and browsers | [Testing](#testing-on-devices-and-browsers) · [docs/testing.md](docs/testing.md) |
| Screenshots of model interaction, input handling and responsive design | This README and [`docs/img/`](docs/img) |

---

## What's new since FA-1

FA-1 planned five features, three personas and fifteen prompts, and tested Gemini from Python scripts. FA-2 turns that plan into a working pilot:

1. **Live field data.** FA-1 noted that Gemini can't know today's weather. FA-2 fetches it from [Open-Meteo](https://open-meteo.com) for the farm's exact coordinates and puts the numbers in the prompt.
2. **Formatted, explained answers.** Gemini must answer in a fixed JSON shape: a headline, 3–5 timed steps, a **why** for each step, the data each step is based on, one thing to avoid, and when to call an expert.
3. **A checklist that runs on every answer**, with an automatic rewrite when a check fails.
4. **Pilot farmers in the brief's three countries.** The brief says AgroNova will pilot in **India, Ghana and Canada**. Krishi Mitra adds Kwame (Ejura, Ghana), Jordan (Saskatchewan) and Marie (Québec, in French) to FA-1's Sunil, Bhavna and Grace.
5. **India first, with a live map.** The app opens in Amreli, Gujarat. A satellite map shows live weather for 34 Gujarat district towns and the main farming districts of every other state. **Use my location**, a search or a tap anywhere brings up that village: PIN code, taluka, district, weather now, season and the crops usually grown there. That context goes into the prompt too. The Ghana, Canada and Kenya pilot farms are one tap away.
6. **Leaf check:** a photo of a sick plant goes to Gemini's vision model with the farm's data.
7. **Testing and Usage** pages, so testers can see how the AI was checked and how the pilot is being used.

## How it works

```text
Farmer shares a location, taps the map, picks a pilot farm or types their own place
        │
        ▼
Open-Meteo (requests) ── 30 days of rain, 16-day forecast, heat, frost, soil moisture at 5 depths
        │
        ▼
Prompt v2 = farm + FIELD DATA + topic focus + question + language + local expert
        │
        ▼
Gemini (google-genai), temperature 0.3, structured JSON  ──►  headline · steps · why · based on · don't · get help
        │
        ▼
Self-check: Python rules + a second Gemini reviewer score 6 checks ──► any fail? rewrite once, keep the better one
        │
        ▼
Answer page: "Passed all 6 checks", Listen, Copy for WhatsApp, Show the prompt, Helpful yes/no → Usage page (SQLite + pandas)
```

The farmer's name is never sent to Gemini, and no photos or typed places are stored.

## Pages

| Page | What it does |
| --- | --- |
| **Ask** | **The field talks.** A live 3D scene shows this farm: its crop at its real growth stage, its soil colour, the weather and the local time of day. A scarecrow dressed for the forecast says how the field feels ("I'm thirsty.") with the numbers behind it; tap it for more. A strip of the next 16 days plays the forecast out in the scene. Below, in the soil: one question box (typed or spoken), five topics, seven answer languages and **Get advice**. Answers are numbered steps on a growing stem, each with its reason, timing and data, then Don't, Get help if and How sure I am. **All my readings** unfolds the full data. The farm button in the top bar switches between the six pilot farms or your own. |
| **Map** | Satellite map of India with live weather pins by state. Pick a village to see its details, then **Talk to this field** to ask about it. |
| **Leaf check** | Take or upload a photo (opens the camera on phones). Gemini vision gives the likely problem, a look-alike to rule out, and steps, checked like every answer. |
| **Testing** | The Step 5 evidence inside the app: the checklist, scores by farm, the FA-1 and FA-2 answers side by side, the trusted-source comparison, temperature and length tests and what changed. |
| **Usage** | Monitoring: answers given, average checks passed, first-draft pass rate, rewrites, helpful rate, use by country, topic and language, farmer notes and a CSV download. |
| **About** | The five steps from question to answer, the settings and why, and the limits. |

![The map: live weather in every Gujarat district town, and Anand's PIN code, season, usual crops and soil](docs/img/desktop-map.png)

![The living field: crop, soil, weather and the scarecrow that speaks for it](docs/img/field.png)

## Validation summary

Six farms, four countries, five languages. Each question was asked with the FA-1 prompt (v1) and the FA-2 pipeline (v2), scored on the checklist and compared by hand with a trusted agricultural source (ICAR, FAO, Canola Council of Canada, MAPAQ/IRDA and peer-reviewed studies).

→ **Full results:** [docs/validation.md](docs/validation.md) · **Formatted outputs:** [docs/formatted-outputs.md](docs/formatted-outputs.md) · **Checklist:** [docs/feedback-checklist.md](docs/feedback-checklist.md)

![v1 vs v2 checklist scores per farm](docs/img/scores.png)

## Testing on devices and browsers

[`scripts/ui_check.py`](scripts/ui_check.py) drives the running app in **Chromium** (desktop 1440×900, tablet 820×1180) and **WebKit**, the engine behind Safari, as an **iPhone 14**. On each one it checks that the page loads with live data, that switching farmer reloads the field, that a question returns a checked answer, that the feedback buttons work, that every page opens, that nothing scrolls sideways and that there are no JavaScript errors. Results: [docs/testing.md](docs/testing.md).

| Tablet | Phone: Testing page |
| --- | --- |
| <img src="docs/img/tablet-answer.png" width="420" alt="Answer on a tablet"> | <img src="docs/img/phone-testing.png" width="260" alt="Testing page on a phone"> |

## Design

Three rounds. The first had life but was cluttered and looked AI-made. The second, a plain ruled notebook, fixed that but lost the life. The third keeps the clean page and puts all the life in one place: **the field itself**.

- **The field can talk.** A scarecrow says how the field feels in a few words anyone can read from across a room. The line comes from fixed, tested rules on the live data ([`krishi/mood.py`](krishi/mood.py)), never from Gemini, so it can't contradict the readings.
- **Everything you see is data.** Crop, growth stage, soil colour, water drops in the soil, rain, snow, frost, wind, day and night, even the scarecrow's hat and umbrella come from the farm's details and forecast. It is lit and finished like film, with physically based light, a sky that lights the scene, see-through leaves, soft shadows, mist and a colour grade, all generated in code with no image files ([`scene3d/`](scene3d), three.js).
- **The page is the ground.** The field is cut open at the front, and its soil becomes the rest of the page, in that farm's own soil colour.
- **One job per screen.** The question and **Get advice** show without scrolling on a laptop and on a phone; everything else is folded away.
- **Type that speaks three scripts.** Baloo and Mukta by the Indian foundry Ek Type keep one friendly voice in English, Marathi, Hindi and Gujarati.

Built for phones too: the scene caps its resolution, stops when it is off screen, holds still for people who ask for less motion, and falls back to a painted sky without 3D. The layout follows the [Hallmark](https://github.com/Nutlope/hallmark) and [antislop](https://github.com/miqdadbadjuber/anti-slop) design rules.

**Why the interface isn't made of plain Streamlit widgets.** Streamlit still runs the whole app: `app.py` handles every action in Python, and the app is deployed on Streamlit Community Cloud. The screen itself is one [custom Streamlit component](https://docs.streamlit.io/develop/api-reference/custom-components) (`st.components.v2`, in [`ui/app.js`](ui/app.js) and [`ui/app.css`](ui/app.css)). It sends each tap back to Python and draws what Python returns. This allowed the living field and a phone-first layout that default widgets can't do.

## Run it locally

```bash
git clone https://github.com/kirtandabhii/agronova-smart-farming-fa2.git
cd agronova-smart-farming-fa2
pip install -r requirements.txt
cp .streamlit/secrets.toml.example .streamlit/secrets.toml   # then paste your Gemini key
streamlit run app.py
```

Get a free key at [Google AI Studio](https://aistudio.google.com/app/apikey). `secrets.toml` is in `.gitignore` and is never uploaded.

Optional, for the evidence:

```bash
pip install -r requirements-dev.txt
pytest                              # 26 tests: field data, prompts, checklist rules, the field's voice, usage log
python scripts/run_validation.py    # Step 5: 6 farms × v1/v2 + parameter tests → validation/results.json
python scripts/make_docs.py         # → docs/formatted-outputs.md, docs/validation.md, charts
python scripts/ui_check.py          # cross-device test + screenshots (app must be running)
```

## Deploy on Streamlit Community Cloud

1. Push this repository to GitHub (public).
2. Go to [share.streamlit.io](https://share.streamlit.io) → **Create app** → choose this repo, branch `main`, main file `app.py`. Under **Advanced settings**, pick Python 3.12.
3. Under **Advanced settings → Secrets**, paste: `GEMINI_API_KEY = "your-key"`.
4. Deploy, then put the public link at the top of this README.

## Project structure

```text
├── app.py                     ← Streamlit entry point: state, actions, calls into krishi/
├── requirements.txt
├── krishi/
│   ├── config.py              ← models, settings, pilot farmers, experts by country
│   ├── field.py               ← Open-Meteo: place search, rain, heat, soil moisture → FIELD DATA
│   ├── india.py               ← states, regions, seasons, usual crops, live weather for the map
│   ├── place.py               ← map point → village, taluka, district, PIN code, description
│   ├── data/districts.json    ← district coordinates (made by scripts/build_districts.py)
│   ├── prompts.py             ← v1 (FA-1) and v2 (FA-2) prompts, reviewer instruction
│   ├── schema.py              ← the JSON shape Gemini must answer in
│   ├── gemini.py              ← Gemini calls with model fallback and quota handling
│   ├── checks.py              ← the 6-point checklist: rules + reviewer
│   ├── advisor.py             ← the full pipeline, including the rewrite
│   └── store.py               ← usage and feedback log (SQLite + pandas)
│   ├── mood.py                ← what the field says: fixed rules on the live data
├── ui/                       ← the interface: app.js, app.css, tokens.css, base.css
├── scene3d/                  ← source of the 3D field (bundled into static/field3d.js)
├── static/field3d.js         ← the built 3D field, includes three.js 0.170 (MIT)
├── static/photo/             ← sky, soil and building textures from Poly Haven (CC0)
├── static/leaflet.js         ← Leaflet 1.9.4, the map library (BSD 2-Clause)
├── scripts/                   ← validation, docs and device-test scripts
├── validation/                ← results.json, source notes, change log
├── docs/                      ← formatted outputs, validation, checklist, testing, screenshots
└── tests/test_core.py
```

## Notes

- **Gemini model.** The brief names Gemini 1.5 and `google-generativeai`. Gemini 1.5 is retired and Google has ended support for that library, so FA-1 and FA-2 use the current `google-genai` library and Gemini Flash models. The app tries `gemini-3.8-flash` first and moves down a list of models if one is busy or out of free quota.
- **Free-tier limits.** A free Gemini key allows about 20 requests per model per day. Each answer uses 2 calls (4 with a rewrite), so the model list lets a free key serve a few dozen questions a day. When the day's quota is used up, the app says so and gives the reset time.
- **Soil moisture** is a weather-model estimate for a grid about 10 km wide, not a sensor reading. The app says so and asks farmers to check by hand.
- **State and region notes** (usual crops and soils) are general knowledge, labelled that way in the app and in the prompt. They are not a reading of one field.
- **Location.** Use my location asks the browser first. The position is rounded to about 100 m before it is used to look up the village and weather, and it is not saved in the usage log.
- **Languages.** Answers in Twi and Swahili still need review by native speakers. “Listen” uses the phone's own voices, so not every language is read aloud on every device.
- **Usage** data lives on the server and resets when Streamlit Cloud restarts the app.
- **How it was built.** The idea, research, personas and prompt plan come from my FA-1. I built FA-2 with Claude Code as an AI coding assistant; I directed the product, design and testing.

## Sources

- Open-Meteo weather and soil API: <https://open-meteo.com>
- Map imagery: Esri World Imagery (Maxar, Earthstar Geographics). Place names: © OpenStreetMap contributors, through Nominatim. PIN codes: India Post. Village descriptions: Wikipedia (CC BY-SA).
- Photo textures and skies: [Poly Haven](https://polyhaven.com) (CC0)
- ICAR, Pink bollworm management strategies (2019): <https://icar.org.in/sites/default/files/Circulars/PBW-Management-strategies-2019.pdf>
- Patil et al. (2017), Sustainable management of chickpea pod borer, *Agronomy for Sustainable Development*: <https://link.springer.com/doi/10.1007/s13593-017-0428-8>
- Hermetic storage of maize in Ghana (2023): <https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9964676/>
- Canola Council of Canada, blackleg and rotation: <https://www.canolacouncil.org/canola-watch/topics/blackleg/page/2/>
- IRDA, État de santé des sols agricoles du Québec (2023): <https://irda.qc.ca/media/owgnabnm/irda-santesolquebec-rapport-avril2023.pdf>
- FAO, Fall armyworm guidance note 4: <https://ges.research.ncsu.edu/wp-content/uploads/2018/10/FAW-How-to-Manage-FAW-Guidance-note-4-Allan-Hruska.pdf>
- Kisan Call Centre (India): 1800-180-1551
