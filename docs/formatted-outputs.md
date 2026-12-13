# Step 4 · Formatted outputs with reasoning

[← Back to README](../README.md)

Six real questions from the pilot farms. For each one: the raw Gemini reply to the FA-1 prompt, then the same question answered by the FA-2 pipeline, which formats every reply as a headline, numbered steps, a **why** for each step and the data it rests on. The app renders this same structure as cards.

Generated 12 Dec 2026, 13:33 by `scripts/run_validation.py` (models: gemini-3.8-flash → gemini-3.7-flash → gemini-3.6-flash → gemini-3.5-flash → gemini-3.5-flash-lite → gemini-3.1-flash-lite).

## Sunil Jadhav · Ausa, Latur, Maharashtra, India

**Topic:** Weather action · **Language:** Marathi (मराठी)

**Question:** “My chana was sown in early November on leftover moisture. The black soil is starting to crack. Should I give water from my borewell now, and should I worry about pod borer?”

<details><summary>Raw reply to the FA-1 prompt (v1, free text, no live data)</summary>

```text
Namaste. Since your Chana was sown in early November, it is now entering the flowering or early pod-filling stage. 

**1. Water Advice:**
*   **Yes, give a light irrigation now.** Soil cracking breaks roots. 
*   **Careful:** Do not flood the field. Chana hates waterlogging, which causes wilt disease. If possible, irrigate through sprinklers or lightly in furrows.

**2. Pod Borer (Ghadhi / Bond Ali) Management:**
Yes, be alert at this stage. Check your crop weekly.

*   **Low-cost/Organic:** 
    1. Install 5 T-shaped wooden bird perches per acre.
    2. Set up 2–3 pheromone traps per acre to monitor moths.
    3. Spray 5% Neem seed kernel extract (NSKE) early to stop small caterpillars.
*   **Chemical (if damage is visible):** 
    *   Spray Emamectin Benzoate 5% SG (4 grams in 10 liters of water). 
    *   *Safety note:* Wear a mask and gloves, spray in the evening, and strictly follow the product label. 

For more local help, contact KVK Latur.
```

</details>

**Formatted reply (v2) · 6/6 checks**

**जमिनीत भेगा पडल्याने बोअरवेलवरून हरभऱ्याला ताबडतोब हलके पाणी द्या आणि घाटे अळीवर लक्ष ठेवा.**

> गेल्या ३० दिवसांत केवळ ४.२ मिमी पाऊस झाला असून मातीतील ओलावा १५% वर आला आहे; पुढील १६ दिवस पाऊस नाही.

1. **बोअरवेलचे पाणी स्प्रिंकलर (तुषार) किंवा सरी पद्धतीने हरभऱ्याला अगदी हलके द्या.** _(आज किंवा १३ डिसेंबर आधी)_  
   *Why:* वरच्या थरात ओलावा फक्त १५% राहिला असून तापमान ३२°C पर्यंत वाढणार असल्याने पिकाचा पाण्याचा ताण कमी करणे गरजेचे आहे.  
   *Based on:* soil moisture, temperature, forecast
2. **घाटे अळीच्या (Helicoverpa) पतंगांना पकडण्यासाठी एकरी ५ कामगंध सापळे (pheromone traps) लावा.** _(या आठवड्यात)_  
   *Why:* फुलोरा आणि घाटे भरण्याच्या अवस्थेत कोरड्या हवामानामुळे अळीचा प्रादुर्भाव वाढू शकतो, सापळ्यांमुळे कमी खर्चात अळीची पातळी समजते.  
   *Based on:* crop stage, farmer's preference, local practice
3. **शेतात पक्ष्यांना बसण्यासाठी एकरी १५ ते २० पक्षी थांबे (T-आकाराचे लाकडी दांडे) उभारा.** _(१५ डिसेंबर पर्यंत)_  
   *Why:* पक्षी फुकटात आणि नैसर्गिकरीत्या लहान अळ्या वेचून खातात, ज्यामुळे कीटकनाशकाचा मोठा खर्च वाचतो.  
   *Based on:* crop stage, farmer's preference, local practice

- **Don't:** काळी जमीन चिबड होईल इतके जास्त पाणी साचवून देणे टाळा, अन्यथा मूळकुजव्या रोग होऊन हरभरा सुकू शकतो.
- **Get help if:** एका झाडावर २ पेक्षा जास्त लहान अळ्या आढळल्यास किंवा पाने वेगाने पिवळी पडल्यास जवळच्या कृषी विज्ञान केंद्र (KVK) किंवा किसान कॉल सेंटर (1800-180-1551) शी संपर्क साधा.
- **Confidence:** high (हवामान, मातीतील ओलावा आणि रब्बी हरभरा पिकाची अवस्था याबद्दल अचूक माहिती उपलब्ध आहे.)

<details><summary>English meaning (translated for this report)</summary>

**Give the chana a light watering from the borewell now, because the soil is cracking, and watch for pod borer.**

1. Give borewell water very lightly, by sprinkler or in furrows (today, before 13 December): the top layer holds only 15% moisture and it will reach 32 °C, so the crop's water stress must be eased.
2. Put up 5 pheromone traps per acre to catch pod borer moths (this week): flowering and pod filling in dry weather can raise the attack, and traps show the level cheaply.
3. Put up 15 to 20 T-shaped bird perches per acre (by 15 December): birds eat the small caterpillars for free.

**Don't:** flood the black soil, or root rot can wilt the chana.
**Get help if:** you find more than 2 small larvae on a plant or leaves yellow fast: KVK or Kisan Call Centre 1800-180-1551.

</details>

## Bhavna Patel · Amreli, Gujarat, India

**Topic:** Pests & disease · **Language:** Gujarati (ગુજરાતી)

**Question:** “I am doing the last cotton picking. Last year pink bollworm damaged many bolls. What should I do with the plants and stalks after picking so it is less next year?”

<details><summary>Raw reply to the FA-1 prompt (v1, free text, no live data)</summary>

```text
Pink bollworm lives inside leftover bolls and stalks through the summer. To protect next year's crop in Amreli, take these steps immediately after the final picking:

1. **Allow Grazing:** Let cattle, goats, or sheep graze in the field. They will eat the remaining green leaves, flowers, and unpicked bolls that carry the larvae.
2. **Uproot and Shred:** Do not keep the cotton crop standing for extra pickings. Pull out the stalks. Shred them using a tractor-drawn shredder and mix into the soil, or remove them completely from the field.
3. **Deep Plowing:** Plow the field deeply with a disc or mouldboard plow during hot summer. This exposes hidden larvae and pupae to the sun and birds.
4. **Clean the Field:** Collect and burn or bury all dried, fallen bolls and plant waste. Do not store cotton stalks near the field for firewood.
```

</details>

**Formatted reply (v2) · 6/6 checks**

**છેલ્લી વીણી પછી સાંઠીઓ ઉપાડી જમીન ખેડી ગુલાબી ઈયળનું જીવનચક્ર તોડો.**

> અમરેલીમાં છેલ્લા 30 દિવસથી વરસાદ નથી, ઉપલી માટી સૂકી (7%) છે અને દિવસનું તાપમાન 29.3°C રહેવાથી ખેતરમાં સૂર્યપ્રકાશ દ્વારા જીવાત નિયંત્રણ માટે અનુકૂળ સ્થિતિ છે.

1. **વીણી પૂરી થતાં જ તમામ કપાસના છોડ અને સાંઠીઓ મૂળ સહિત જમીનમાંથી ઉપાડી લો.** _(આ અઠવાડિયે)_  
   *Why:* છોડને ખેતરમાંથી હટાવવાથી ગુલાબી ઈયળને સુષુપ્ત અવસ્થામાં જવાનો કે ખોરાક મેળવવાનો આશરો મળશે નહીં.  
   *Based on:* crop stage, local practice
2. **ખેતરમાં પડેલા બગડેલા જીંડવા અને પાંદડા ભેગા કરીને નાશ કરો અથવા જમીનમાં દાટો.** _(છોડ ઉપાડ્યા પછી તરત)_  
   *Why:* ખરેલા જીંડવામાં ઈયળો અને કોશેટા હોય છે, જેને નષ્ટ કરવાથી આવતી સીઝનમાં ઉપદ્રવ ઘટે છે.  
   *Based on:* crop stage, farmer's preference
3. **જમીન સુકી (ઉપલી માટી 7% ભેજ) હોવાથી ઊંડી ખેડ કરી જમીનને તડકામાં તપવા દો.** _(ડિસેમ્બરના ત્રીજા અઠવાડિયામાં)_  
   *Why:* આગામી દિવસોમાં વરસાદ 0.0 mm અને તાપમાન 29.3°C હોવાથી સૂર્યના તડકાથી જમીનમાં છુપાયેલા કોશેટા મરી જશે.  
   *Based on:* soil moisture, forecast, temperature
4. **સાંઠીઓનો ખેતરમાં ઢગલો ન કરવો, શ્રેડરથી ભૂકો કરી કમ્પોસ્ટ બનાવો.** _(ખેડ કરતા પહેલા)_  
   *Why:* શેઢા-પાળે સાંઠીઓના ઢગલા રાખવાથી ગુલાબી ઈયળના કોશેટા જીવિત રહી આવતા વર્ષે ઉપદ્રવ વધારે છે.  
   *Based on:* local practice, farmer's preference

- **Don't:** કપાસના પાકને રતૂન (ફરી ફૂટવા દેવો) ક્યારેય ન લેશો, કારણ કે તેનાથી ગુલાબી ઈયળને સતત ખોરાક મળતો રહે છે.
- **Get help if:** જો ખેતરમાં મોટા પાયે કોશેટા દેખાય કે રવિ પાકના આયોજન માટે સલાહ જોઈતી હોય તો નજીકના Krishi Vigyan Kendra (KVK) અથવા કિસાન કોલ સેન્ટર (1800-180-1551, ટોલ ફ્રી) નો સંપર્ક કરો.
- **Confidence:** high (લાઈવ હવામાન ડેટા અને કપાસની વીણી પછીના સ્થાનિક જીવાત વ્યવસ્થાપન નિયમો પર આધારિત ચોક્કસ સલાહ છે.)

<details><summary>English meaning (translated for this report)</summary>

**After the last picking, pull out the stalks and plough to break the pink bollworm's life cycle.**

1. As soon as picking ends, pull out all cotton plants and stalks with their roots (this week): the caterpillars then have nowhere to rest or feed.
2. Collect the spoiled bolls and leaves lying in the field and destroy or bury them (straight after): fallen bolls hold caterpillars and pupae.
3. The soil is dry (topsoil 7%), so plough deeply and let the sun heat the soil (third week of December): no rain and 29 °C, so the sun kills hidden pupae.
4. Don't heap the stalks; shred them and compost them (before ploughing): heaps on the field edge let pupae survive into next year.

**Don't:** ever let the cotton regrow as a ratoon crop; it keeps feeding the bollworm.
**Get help if:** you see many pupae, or want advice on the rabi crop: KVK or Kisan Call Centre 1800-180-1551.

</details>

## Kwame Asante · Ejura, Ashanti Region, Ghana

**Topic:** Sustainable tips · **Language:** English

**Question:** “I have just harvested my minor-season maize. How do I dry and store it so weevils and mould do not spoil it before I sell in March?”

<details><summary>Raw reply to the FA-1 prompt (v1, free text, no live data)</summary>

```text
To keep your maize safe until March in Ejura, follow these steps:

1. **Dry Well (Target 12–13% moisture):** Spread maize on a clean tarpaulin in the sun, not on bare ground. Test dryness: grains should make a sharp "crack" when bitten or cracked with a stone, not dent.
2. **Clean and Sort:** Remove broken grains, chaff, and insect-damaged seeds. Mould grows fast on damaged grains.
3. **Low-Cost Storage (Best Option):** Use **Hermetic bags** (like PICS bags). Pack tightly and tie the inner two liners and outer sack separately. This suffocates weevils naturally without chemicals.
4. **Chemical Option:** If using regular woven sacks, mix the dried grain with an approved grain dust like Actellic Super. *Safety Note: Wear a nose mask and gloves. Always follow the product label carefully.*
5. **Storage Space:** Keep sacks off the floor on wooden pallets, away from walls, in a dry, airy room. 

For local advice, check with your Ejura-Sekyedumase MoFA office.
```

</details>

**Formatted reply (v2) · 6/6 checks**

**Sun-dry maize thoroughly on tarps and store in airtight bags before March.**

> Your soil is very dry with no rain expected for 16 days and high daily temperatures reaching 34.1°C in Ejura, creating ideal hot, dry conditions for sun-drying harvested maize.

1. **Spread maize grains on clean tarpaulins in full sunlight for 3 to 5 dry days.** _(Today)_  
   *Why:* Hot weather reaching 34.1°C will dry grains down to safe moisture levels (below 13%) quickly without expense.  
   *Based on:* forecast, temperature
2. **Test grain dryness using the salt test or pinch test before packing.** _(This week)_  
   *Why:* Ensuring grains are dry prevents destructive mould growth during long storage until March.  
   *Based on:* crop stage, local practice
3. **Store dry maize in hermetic (airtight) bags like PICS bags without chemical dusts.** _(Before Thu 17 Dec)_  
   *Why:* Hermetic storage suffocates weevils naturally and protects your crop for low-cost farm preservation.  
   *Based on:* farmer's preference, local practice
4. **Elevate stored bags on wooden pallets off the concrete floor in a dry room.** _(This week)_  
   *Why:* Keeping bags off the ground stops soil and floor moisture from soaking into the bottom grain bags.  
   *Based on:* crop stage

- **Don't:** Do not dry maize directly on the bare dirt ground, as grains will absorb ground moisture and pick up dirt.
- **Get help if:** Contact your MoFA district Agricultural Extension Agent (AEA) if you notice rot, strange smells, or rapid insect buildup inside your sealed storage.
- **Confidence:** high (Live weather shows perfect dry, hot conditions for solar grain drying and standard storage techniques apply directly.)

## Jordan Kowalchuk · Rosthern, near Saskatoon, Saskatchewan, Canada

**Topic:** Crop choice · **Language:** English

**Question:** “This year's field was canola and the fall was dry. What should I seed on it in spring 2027, and why?”

<details><summary>Raw reply to the FA-1 prompt (v1, free text, no live data)</summary>

```text
For your field near Rosthern after canola and a dry fall, avoid seeding canola again to stop clubroot and blackleg diseases. 

Here are your best options for spring 2027:

1. **Cereals (Wheat or Barley) – Best Choice:**
   * **Why:** They break the canola disease cycle. Cereal stubble traps snow, and their roots handle lower soil moisture better. Feed or malt barley uses less water and matures earlier if the dry spell continues.

2. **Pulses (Field Peas or Lentils):**
   * **Why:** Pulses fix their own nitrogen (saving fertilizer costs). However, peas can suffer if spring stays very dry. 

**Recommended Steps:**
1. Do a soil test in early spring to check moisture depth and leftover nutrients.
2. If spring moisture is low, choose **Barley** or **Spring Wheat**.

*Check with your local Saskatchewan Agriculture crop specialist before buying seed.*
```

</details>

**Formatted reply (v2) · 6/6 checks**

**Rotate away from canola to cereal crops like CWRS wheat or malt barley for 2027.**

> Soil is frozen to 9 cm on Dec 11, with deep soil moisture low at 27% (PAW) after a dry fall.

1. **Select Canada Western Red Spring (CWRS) wheat as your primary crop option for Spring 2027.** _(This winter)_  
   *Why:* Wheat breaks canola disease cycles like blackleg and clubroot while efficiently utilizing moderate spring soil moisture.  
   *Based on:* local practice, crop stage
2. **Consider seeding 2-row malt or feed barley on a portion of your 1,200 acres.** _(This winter)_  
   *Why:* Barley matures early and uses less water than canola, making it ideal if winter snowpack remains light.  
   *Based on:* soil moisture, forecast
3. **Test soil nutrients down to 60 cm once the ground thaws in early spring.** _(Before Thu 15 Apr)_  
   *Why:* Dry fall conditions alter residual nitrogen levels left by the 2026 canola crop.  
   *Based on:* soil type, soil moisture

- **Don't:** Do not seed canola back-to-back on canola stubble, as it dramatically increases blackleg disease and insect risks.
- **Get help if:** Contact the Agriculture Knowledge Centre if soil moisture reserves remain severely low by April thawing.
- **Confidence:** high (Clear soil moisture data, winter planning stage, and established crop rotation practices for Saskatchewan.)

## Marie Gagnon · Saint-Hyacinthe, Québec, Canada

**Topic:** Soil & fertiliser · **Language:** French (Français)

**Question:** “Mon maïs-grain est récolté. Que puis-je faire maintenant et au printemps pour protéger et améliorer mon sol argileux?”

<details><summary>Raw reply to the FA-1 prompt (v1, free text, no live data)</summary>

```text
Bonjour. Les sols argileux de Saint-Hyacinthe sont fertiles mais sensibles au compactage. Voici les étapes simples pour cet automne et le printemps prochain :

**Cet automne (après récolte) :**
1. **Garder les résidus au champ :** Laissez les tiges et feuilles de maïs hachées au sol. Cela protège la terre des pluies battantes et du gel.
2. **Éviter le travail du sol humide :** Ne labourez pas si la terre colle aux roues, cela crée de la semelle de labour.
3. **Apport organique :** Si possible, épandez du fumier mûr ou du compost avant le gel pour nourrir le sol.

**Au printemps :**
1. **Attendre le bon ressuyage :** Entrez dans le champ seulement quand l'argile s'effrite à la main, pour éviter le compactage.
2. **Semer une culture de couverture :** Semez du trèfle ou un mélange seigle/vesce après votre prochain semis pour aérer le sol naturellement avec leurs racines.
```

</details>

**Formatted reply (v2) · 6/6 checks**

**Protégez votre sol argileux pendant l'hiver et préparez l'amendement organique pour le printemps.**

> Au 11 déc. à Saint-Hyacinthe, le sol est gelé en surface (-0.9°C à 6 cm) avec 22.1 mm de précipitations prévues cette semaine.

1. **Laissez les résidus de culture de maïs au champ tout l'hiver.** _(Dès aujourd'hui)_  
   *Why:* Les tiges et feuilles protègent le sol argileux contre l'érosion causée par la neige, la pluie et le vent.  
   *Based on:* crop stage, soil type, forecast
2. **Évitez tout passage de machinerie sur le champ durant les périodes de dégel.** _(Tout l'hiver)_  
   *Why:* Votre sol argileux très humide en profondeur (88% à 27-81 cm) risque un compactage sévere s'il est piétiné.  
   *Based on:* soil type, soil moisture, temperature
3. **Faites prélever et analyser votre sol dès le dégel complet du printemps.** _(Au printemps)_  
   *Why:* Une analyse de sol permet de mesurer la matière organique et d'ajuster les doses de fumier ou compost sans gaspillage.  
   *Based on:* local practice, farmer's preference
4. **Planifiez un apport de compost ou fumier bien composté avant le semis du printemps.** _(Au printemps)_  
   *Why:* L'apport de matière organique améliore la structure et l'infiltration de l'eau dans les sols argileux.  
   *Based on:* soil type, farmer's preference

- **Don't:** Ne travaillez pas le sol quand il est détrempé au printemps pour éviter de détruire sa structure.
- **Get help if:** Contactez votre agronome du bureau régional du MAPAQ si vous observez de fortes zones de compaction ou de l'eau stagnante prolongée au dégel.
- **Confidence:** high (Données météorologiques précises et recommandations standard adaptées aux sols argileux du Québec en post-récolte.)

<details><summary>English meaning (translated for this report)</summary>

**Protect your clay soil over winter and plan organic matter for spring.**

1. Leave the maize residues on the field all winter (from today): they protect the clay from erosion by snow, rain and wind.
2. Keep machinery off the field during thaws (all winter): the deep soil is very wet (88% at 27 to 81 cm), so it compacts badly.
3. Have the soil sampled and tested once it has fully thawed (spring): it measures organic matter so manure or compost doses aren't wasted.
4. Plan well-rotted compost or manure before spring seeding (spring): organic matter improves structure and water infiltration in clay.

**Don't:** work the soil when it is soaked in spring.
**Get help if:** you see strong compaction or long-standing water at thaw: your MAPAQ regional agronomist.

</details>

## Grace Mwangi · Machakos, Machakos County, Kenya

**Topic:** Pests & disease · **Language:** Swahili (Kiswahili)

**Question:** “My short-rains maize is 4 weeks old. I see holes in the leaves and sawdust-like droppings in the funnel. What should I do?”

<details><summary>Raw reply to the FA-1 prompt (v1, free text, no live data)</summary>

```text
Namaste! This looks like **Fall Armyworm**. Since your maize is 4 weeks old, act fast to save the crop.

**Low-Cost & Organic Steps:**
1. **Handpick:** Check the funnels early in the morning or evening and remove the caterpillars by hand.
2. **Ash or Sand:** Drop a pinch of clean dry wood ash, fine sand, or soil directly into the funnel. This suffocates the worms. 

**Chemical Option (If the attack is heavy):**
3. Use a recommended pesticide (like *Emamectin benzoate*) and apply it directly into the funnel. 
*Safety Note:* Wear gloves, boots, and a mask when spraying. Always follow the product label instructions.

If the damage is too much, please contact your local Machakos agriculture extension officer for local product advice.
```

</details>

**Formatted reply (v2) · 6/6 checks**

**Kagua na uondoe funza wa viumbe vya mahindi (Fall Armyworm) kwa mikono au dawa ya asili.**

> Mahindi yana wiki 4 Machakos. Udongo wa juu (0-9 cm) umekauka kwa 39%, lakini siku 7 zijazo mvua ni 7.5 mm pekee na joto litafika 26.1°C.

1. **Kagua mimea na uondoe funza na mayai kwa mikono kisha ukaushe au uwatumbukize kwenye maji ya sabuni.** _(Leo asubuhi)_  
   *Why:* Joto la 26.1°C na ukosefu wa mvua kubwa siku 7 zijazo huongeza kasi ya sinhajabu hawa kuzaliana.  
   *Based on:* crop stage, temperature, forecast
2. **Weka jivu au mchanga mkavu kidogo ndani ya kikombe au ncha ya mmea (funnel) ulioathirika.** _(Mapema wiki hii)_  
   *Why:* Njia hii ya asili huua funza waliopo ndani ya funnel bila gharama kabla ya mvua ya 77.3 mm kuanza wiki ijayo.  
   *Based on:* local practice, forecast
3. **Nyunyizia dawa ya asili ya mwarobaini (Neem extract) au Bacillus thuringiensis (Bt) jioni.** _(Kabla ya Jumamosi 19 Dec)_  
   *Why:* Dawa za asili hufanya kazi vizuri udongo ukiwa bado una unyevu wa 64% chini (9-27 cm) na kabla ya mvua kubwa ya 5 mm tarehe 19 Dec.  
   *Based on:* soil moisture, forecast

- **Don't:** Usinyunyizie dawa kali za sumu za kemikali bila kinga na wakati wa jua kali, kwani utaua wadudu rafiki na kuharibu mazingira.
- **Get help if:** Uharibifu ukizidi 20% ya shamba zima au hatua za asili zikishindikana, wasiliana mara moja na your county or ward agricultural extension officer.
- **Confidence:** high (Dhana ya Fall Armyworm inalingana kabisa na dalili za mashimo na kinyesi kwenye funnel wakati huu wa wiki 4.)

<details><summary>English meaning (translated for this report)</summary>

**Check for fall armyworm and remove it by hand or with a natural spray.**

1. Inspect the plants and remove caterpillars and eggs by hand, then dry them or drop them in soapy water (this morning): 26 °C and no heavy rain for 7 days let them breed faster.
2. Put a little dry ash or sand into the funnel of attacked plants (early this week): it kills caterpillars inside the funnel at no cost, before the 77 mm of rain next week.
3. Spray neem extract or Bt in the evening (before Saturday 19 December): natural sprays work well while the soil is still moist.

**Don't:** spray strong chemical poisons without protection or in hot sun; it kills helpful insects.
**Get help if:** damage passes 20% of the field or natural steps fail: your county or ward agricultural extension officer.

</details>
