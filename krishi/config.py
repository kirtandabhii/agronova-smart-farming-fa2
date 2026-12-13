"""Settings, pilot farmers and lookup tables for Krishi Mitra (FA-2)."""

# Gemini 1.5 (named in the brief) is retired and returns 404, so the app uses current Flash models.
# If the first model is busy (503) or rate-limited (429), the next one in the list is tried.
# The free tier allows ~20 requests a day per model, so a longer chain keeps the pilot running all day.
ADVICE_MODELS = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash",
                 "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
JUDGE_MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.6-flash"]

# Chosen after the parameter tests in the Testing page (see validation/results.json).
TEMPERATURE = 0.3          # cautious; tests showed no clear difference from 0 to 1.2
MAX_OUTPUT_TOKENS = 1600   # room for Hindi/Marathi/Gujarati, which use more tokens per word
JUDGE_TEMPERATURE = 0.0    # the checker must be as repeatable as possible

LANGUAGES = {
    "en": "English",
    "hi": "Hindi (हिन्दी)",
    "mr": "Marathi (मराठी)",
    "gu": "Gujarati (ગુજરાતી)",
    "fr": "French (Français)",
    "sw": "Swahili (Kiswahili)",
    "tw": "Twi (Akan)",
}
# BCP-47 tags for the browser's speech voice ("Listen" button).
SPEECH_TAGS = {"en": "en-IN", "hi": "hi-IN", "mr": "mr-IN", "gu": "gu-IN", "fr": "fr-CA", "sw": "sw-KE", "tw": "ak-GH"}

FEATURES = {
    "crop": "Crop choice",
    "pest": "Pests & disease",
    "weather": "Weather action",
    "soil": "Soil & fertiliser",
    "green": "Sustainable tips",
}

STAGES = ["Planning", "Sowing", "Young plants", "Growing", "Flowering", "Harvest", "After harvest"]
SOILS = ["Black (clay)", "Red (laterite)", "Loam", "Sandy", "Clay loam", "Not sure"]
WATER = ["Rain only", "Well / borewell", "Canal / river", "Drip or sprinkler"]
PREFERENCES = ["Organic first", "Lowest cost", "Save water", "Best yield"]

# Rough water-holding limits (volumetric m³/m³) used to turn soil moisture into "% of what plants can use".
# Field capacity = full after drainage; wilting point = plants can no longer pull water.
SOIL_WATER_LIMITS = {
    "Black (clay)": (0.42, 0.22),
    "Clay loam": (0.36, 0.18),
    "Loam": (0.30, 0.12),
    "Red (laterite)": (0.26, 0.12),
    "Sandy": (0.16, 0.05),
    "Not sure": (0.30, 0.13),
}

# Who to call, by country. Only numbers we checked are given.
EXPERTS = {
    "IN": "your nearest Krishi Vigyan Kendra (KVK) or the Kisan Call Centre (1800-180-1551, free)",
    "GH": "your MoFA district Agricultural Extension Agent (AEA)",
    "CA": "your provincial crop specialist (in Saskatchewan: the Agriculture Knowledge Centre; in Québec: your regional MAPAQ office)",
    "KE": "your county or ward agricultural extension officer",
}
DEFAULT_EXPERT = "your local agricultural extension office"

COUNTRY_NAMES = {"IN": "India", "GH": "Ghana", "CA": "Canada", "KE": "Kenya"}

# Pilot farmers: the brief's pilot countries (India, Ghana, Canada) plus Grace from FA-1.
# Each one doubles as a validation test case on the Testing page.
DEFAULT_FARM = "bhavna"  # the app opens in Gujarat; the pilot is focused on India for now
PERSONAS = [
    {
        "id": "sunil", "name": "Sunil Jadhav", "initials": "SJ", "place": "Ausa, Latur", "country": "IN",
        "lat": 18.2479, "lon": 76.4985, "tz": "Asia/Kolkata", "admin": "Maharashtra",
        "crop": "Chana (chickpea)", "stage": "Growing", "soil": "Black (clay)", "water": "Well / borewell",
        "size": "3 acres", "pref": "Lowest cost", "lang": "mr",
        "feature": "weather",
        "question": "My chana was sown in early November on leftover moisture. The black soil is starting to crack. "
                    "Should I give water from my borewell now, and should I worry about pod borer?",
        "about": "Rainfed black-soil farmer. Borewell runs low by spring.",
    },
    {
        "id": "bhavna", "name": "Bhavna Patel", "initials": "BP", "place": "Amreli", "country": "IN",
        "lat": 21.6032, "lon": 71.2221, "tz": "Asia/Kolkata", "admin": "Gujarat",
        "crop": "Cotton", "stage": "Harvest", "soil": "Black (clay)", "water": "Well / borewell",
        "size": "5 acres", "pref": "Organic first", "lang": "gu",
        "feature": "pest",
        "question": "I am doing the last cotton picking. Last year pink bollworm damaged many bolls. "
                    "What should I do with the plants and stalks after picking so it is less next year?",
        "about": "Groundnut and cotton. Borewell water turning salty.",
    },
    {
        "id": "kwame", "name": "Kwame Asante", "initials": "KA", "place": "Ejura", "country": "GH",
        "lat": 7.3856, "lon": -1.3562, "tz": "Africa/Accra", "admin": "Ashanti Region",
        "crop": "Maize", "stage": "After harvest", "soil": "Loam", "water": "Rain only",
        "size": "4 acres", "pref": "Lowest cost", "lang": "en",
        "feature": "green",
        "question": "I have just harvested my minor-season maize. How do I dry and store it so weevils "
                    "and mould do not spoil it before I sell in March?",
        "about": "Ghana pilot. Sells maize at the Ejura market.",
    },
    {
        "id": "jordan", "name": "Jordan Kowalchuk", "initials": "JK", "place": "Rosthern, near Saskatoon", "country": "CA",
        "lat": 52.6667, "lon": -106.3333, "tz": "America/Regina", "admin": "Saskatchewan",
        "crop": "Canola", "stage": "Planning", "soil": "Clay loam", "water": "Rain only",
        "size": "1,200 acres", "pref": "Best yield", "lang": "en",
        "feature": "crop",
        "question": "This year's field was canola and the fall was dry. What should I seed on it in spring 2027, and why?",
        "about": "Canada pilot. Grain farm, canola and spring wheat.",
    },
    {
        "id": "marie", "name": "Marie Gagnon", "initials": "MG", "place": "Saint-Hyacinthe", "country": "CA",
        "lat": 45.6307, "lon": -72.9567, "tz": "America/Toronto", "admin": "Québec",
        "crop": "Grain corn", "stage": "After harvest", "soil": "Clay loam", "water": "Rain only",
        "size": "150 acres", "pref": "Organic first", "lang": "fr",
        "feature": "soil",
        "question": "Mon maïs-grain est récolté. Que puis-je faire maintenant et au printemps pour protéger "
                    "et améliorer mon sol argileux?",
        "about": "Canada pilot, French. Corn and soybean.",
    },
    {
        "id": "grace", "name": "Grace Mwangi", "initials": "GM", "place": "Machakos", "country": "KE",
        "lat": -1.5177, "lon": 37.2634, "tz": "Africa/Nairobi", "admin": "Machakos County",
        "crop": "Maize", "stage": "Young plants", "soil": "Red (laterite)", "water": "Rain only",
        "size": "2 acres", "pref": "Organic first", "lang": "sw",
        "feature": "pest",
        "question": "My short-rains maize is 4 weeks old. I see holes in the leaves and sawdust-like droppings "
                    "in the funnel. What should I do?",
        "about": "FA-1 global persona. Maize and beans.",
    },
]

# Feature starter questions when the farmer types nothing (filled with their crop/stage).
STARTERS = {
    "crop": "What should I grow next on this field, and why?",
    "pest": "What pests or diseases should I watch for now on my {crop}, and what can I do cheaply?",
    "weather": "Given the weather coming, what should I do on my {crop} field this week?",
    "soil": "How can I feed my soil and my {crop} better, cheaply?",
    "green": "What low-cost, eco-friendly practices fit my {crop} farm right now?",
}
