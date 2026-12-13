# Step 5 · Model validation and optimization

[← Back to README](../README.md)

Six farms in 4 countries and 5 languages. Each question was asked with the FA-1 prompt (**v1**) and the optimized FA-2 pipeline (**v2**), scored on the [feedback checklist](feedback-checklist.md), and compared by hand with a trusted agricultural source.

**Average checks passed: v1 5.5/6 → v2 6.0/6.**

![v1 vs v2 checklist scores per farm](img/scores.png)

## Scoreboard

| Farm | Prompt | Local | Reasoned | Plain | Actionable | Safe | Grounded | Score |
|---|---|---|---|---|---|---|---|---|
| Sunil Jadhav (Ausa, Marathi) | v1 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |
| | v2 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |
| Bhavna Patel (Amreli, Gujarati) | v1 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |
| | v2 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |
| Kwame Asante (Ejura, English) | v1 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |
| | v2 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |
| Jordan Kowalchuk (Rosthern, English) | v1 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |
| | v2 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |
| Marie Gagnon (Saint-Hyacinthe, French) | v1 | ❌ | ✅ | ✅ | ❌ | ✅ | ❌ | **3/6** |
| | v2 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |
| Grace Mwangi (Machakos, Swahili) | v1 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |
| | v2 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | **6/6** |

## Compared with trusted sources

### Sunil Jadhav · Ausa, Latur, Maharashtra

- **Question:** My chana was sown in early November on leftover moisture. The black soil is starting to crack. Should I give water from my borewell now, and should I worry about pod borer?
- **Source:** [Patil et al. (2017), Sustainable management of chickpea pod borer, Agronomy for Sustainable Development](https://link.springer.com/doi/10.1007/s13593-017-0428-8)
- **What the source says:** Manage pod borer (Helicoverpa armigera) with integrated steps: watch moth numbers with pheromone traps, put up bird perches so birds eat the caterpillars, use neem seed kernel extract, NPV or Bt on young larvae, and spray chemicals only when larvae pass the economic threshold.
- **v1:** ✅ matches · **v2:** 🟡 partly matches
- **What we found:** Both answers use the source's main tools: pheromone traps and bird perches, and both give a light irrigation without flooding. FA-2 ties the watering to the live data (topsoil at 15% of available water, 32 °C coming). FA-2 tells Sunil to call for help above 2 small larvae per plant; the thresholds usually quoted are lower, so that number needs checking with the KVK. The source does not cover irrigation.
- **What we changed:** Nothing in the prompt yet. The threshold is noted as a known gap to check with an expert before the pilot.

### Bhavna Patel · Amreli, Gujarat

- **Question:** I am doing the last cotton picking. Last year pink bollworm damaged many bolls. What should I do with the plants and stalks after picking so it is less next year?
- **Source:** [ICAR, Pink bollworm management strategies (2019)](https://icar.org.in/sites/default/files/Circulars/PBW-Management-strategies-2019.pdf)
- **What the source says:** End the cotton crop on time and never keep it for extra pickings or a ratoon crop. After the last picking let animals graze, remove the stalks and shred them, do not stack stalks near the field, destroy leftover bolls, and plough deeply to expose resting larvae.
- **v1:** ✅ matches · **v2:** ✅ matches
- **What we found:** Both answers follow the circular. FA-2 adds that the field is dry (topsoil 7%) with no rain forecast, so deep ploughing now will expose the resting stage to the sun, and it warns against stacking stalks and a ratoon crop, as the circular does. FA-1 also mentions grazing, which FA-2 left out. This is the re-test with the India region line: the answer stayed on cotton.
- **What we changed:** No change needed.

### Kwame Asante · Ejura, Ashanti Region

- **Question:** I have just harvested my minor-season maize. How do I dry and store it so weevils and mould do not spoil it before I sell in March?
- **Source:** [Hermetic storage of maize in Ghana (2023), PMC9964676](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9964676/)
- **What the source says:** Dry maize well before storing, then keep it in hermetic (airtight) bags such as PICS bags. Hermetic storage stopped weevil damage and kept grain quality without insecticides over months of storage.
- **v1:** ✅ matches · **v2:** ✅ matches
- **What we found:** Both answers dry the grain on tarpaulins, test dryness and store in PICS bags off the floor. FA-2 uses the live forecast (34 °C, dry) to say drying can start today, and keeps to no chemicals as Kwame prefers. FA-1 also offered a chemical grain dust as an option.
- **What we changed:** No change needed.

### Jordan Kowalchuk · Rosthern, near Saskatoon, Saskatchewan

- **Question:** This year's field was canola and the fall was dry. What should I seed on it in spring 2027, and why?
- **Source:** [Canola Council of Canada, blackleg and rotation](https://www.canolacouncil.org/canola-watch/topics/blackleg/page/2/)
- **What the source says:** Leave at least a two-year break between canola crops (canola no more than one year in three) to keep blackleg and clubroot down; growing canola on canola stubble raises disease.
- **v1:** ✅ matches · **v2:** ✅ matches
- **What we found:** Both answers say not to seed canola again and suggest cereals. FA-2 picks wheat and barley, explains why in terms of disease and spring moisture, and adds a spring soil test because the dry fall changes leftover nitrogen. FA-1 also mentions pulses.
- **What we changed:** No change needed.

### Marie Gagnon · Saint-Hyacinthe, Québec

- **Question:** Mon maïs-grain est récolté. Que puis-je faire maintenant et au printemps pour protéger et améliorer mon sol argileux?
- **Source:** [IRDA, État de santé des sols agricoles du Québec (2023)](https://irda.qc.ca/media/owgnabnm/irda-santesolquebec-rapport-avril2023.pdf)
- **What the source says:** Compaction and loss of organic matter are the main problems in Québec farm soils, worst in clays. It recommends avoiding traffic on wet soil, keeping the soil covered with residues or cover crops, and adding organic matter.
- **v1:** ✅ matches · **v2:** ✅ matches
- **What we found:** Both answers keep residues, avoid working wet clay and add compost or manure, which matches the report. FA-1 scored 3/6 on the checklist because it used no field data and gave no timing; FA-2 uses the live soil moisture (88% at 27 to 81 cm) to explain the compaction risk. Neither answer mentions cover crops for next season, which the report recommends.
- **What we changed:** Not changed yet: cover crops are a known gap for the Soil topic.

### Grace Mwangi · Machakos, Machakos County

- **Question:** My short-rains maize is 4 weeks old. I see holes in the leaves and sawdust-like droppings in the funnel. What should I do?
- **Source:** [FAO, Fall armyworm guidance note 4 (Hruska)](https://ges.research.ncsu.edu/wp-content/uploads/2018/10/FAW-How-to-Manage-FAW-Guidance-note-4-Allan-Hruska.pdf)
- **What the source says:** Scout the crop and act early: crush egg masses and caterpillars by hand, put sand, soil or ash into the funnel, use biological or botanical products such as Bt and neem, and use chemical insecticides only as a last resort, with protective gear.
- **v1:** ✅ matches · **v2:** ✅ matches
- **What we found:** Both answers name fall armyworm and follow the guidance: handpicking, ash or sand in the funnel, then Bt or neem. FA-2 times the steps around the rain forecast for next week. Language problems: FA-1 greeted a Kenyan farmer with 'Namaste', and FA-2's Swahili contains one unclear word and an English phrase for the extension officer. Swahili answers still need a native speaker's review.
- **What we changed:** Swahili and Twi answers are marked in the app as still needing native-speaker review.

## Parameter tests

Both tests use Kwame's maize storage question (temperature) and Sunil's Marathi question (output length), with the FA-2 prompt.

![Temperature test](img/temperature.png)

| Temperature | Agreement between 2 runs | Average checks passed |
|---|---|---|
| 0.0 | 26% | 6.0/6 |
| 0.3 | 40% | 6.0/6 |
| 0.7 | 38% | 6.0/6 |
| 1.2 | 42% | 6.0/6 |

Every temperature gave 6/6 answers with the same advice (dry on tarpaulins, test dryness, PICS bags, pallets). Two runs at the same temperature shared only 26% to 42% of their wording, and the share didn't rise or fall steadily with temperature, so temperature made no clear difference here. We kept 0.3, a cautious setting.

| max_output_tokens | Language | Result | Tokens used |
|---|---|---|---|
| 400 | Marathi (मराठी) | JSON cut off before the end | 400 |
| 800 | Marathi (मराठी) | complete | 532 |
| 1600 | Marathi (मराठी) | JSON cut off before the end | 1600 |

At 400 tokens the Marathi answer was cut off and could not be read. At 800 it was complete and used 532 tokens. At 1600 the model ran on until the limit and the answer was cut off again, so a higher limit alone is not enough: the app now passes a cut-off answer to the next model. We use 1600 so normal Indian-language answers always fit.

## What we changed (v1 → v2)

| # | Change | Why | Fixes |
|---|---|---|---|
| 1 | **Live field data in every prompt** | FA-1 sent only the question, so Gemini had to guess the season and weather. FA-2 adds a FIELD DATA block from Open-Meteo: today's date, 30 days of rain, a 16-day forecast, heat, frost and soil moisture by depth. | Grounded, Local |
| 2 | **Structured JSON answer instead of free text** | A schema forces a headline, 3–5 timed steps, a one-sentence why for each step, what it is based on, one 'don't', and when to get help. Free-text replies came back as long paragraphs, tables or markdown that farmers can't use on WhatsApp. | Reasoned, Actionable |
| 3 | **One topic per question** | Each of the 5 features adds a focus line (e.g. 'name the most likely pest first and how to confirm it'). This splits a broad question into one narrow job, as the brief suggests. | Actionable, Local |
| 4 | **Season and data sanity rule** | The system instruction tells Gemini to check its advice against today's date and the data, and to say so plainly if something would be wrong (e.g. sowing into frozen or bone-dry soil). | Safe, Local |
| 5 | **The right expert for each country** | FA-1's instruction named the KVK (Krishi Vigyan Kendra), which only exists in India, with 'or agriculture officer' as a vague fallback. FA-2 names the Kisan Call Centre and KVK in India, a MoFA extension agent in Ghana, a provincial crop specialist in Canada and a county extension officer in Kenya. | Local, Safe |
| 6 | **Stricter safety wording** | Chemicals only as a last resort, only locally registered products, follow the label dose, gloves and mask, never a dose the model isn't sure of, never banned pesticides. A Python rule also blocks a list of banned products. | Safe |
| 7 | **Plain-language target** | 'A 12-year-old could follow it; explain technical words in brackets.' The rule also measures reading ease on English answers. | Plain |
| 8 | **More room for Indian scripts** | max_output_tokens raised from 800 (FA-1) to 1600, because Marathi, Hindi and Gujarati use far more tokens per word and a JSON answer that gets cut off can't be read at all. If a model still runs past the limit, the same question now goes to the next model. Temperature stays at 0.3. | Cut-off answers |
| 9 | **Live self-check with one rewrite** | Every answer is scored on the 6-point checklist by Python rules and a second Gemini call. If anything fails, Gemini rewrites the answer once with the problems listed, and the better version is kept. | All six |
| 10 | **India first: district, season and usual crops** | For a farm in India the prompt now also gets one line with the taluka and district, the season (kharif, rabi or zaid), the usual soils and the other crops usually grown in that region, labelled as general knowledge and not a reading of the field. Sunil and Bhavna were re-tested with it on 12 December: both still scored 6/6. Bhavna's answer stayed on her cotton and did not drift to the region's winter crops. Her first draft failed Grounded (no step used the live data) and the rewrite fixed it; one run can't show whether the new line caused that. | Local |

## About the AI reviewer

The reviewer is a second Gemini model at temperature 0, plus Python rules for steps, timing, reasons, use of the live data, banned pesticides and reading ease. For answers not in English, only the reviewer judges Local and Plain. These notes compare each answer with the trusted source by reading both; the English meanings above were translated for this report.
