"""Look up coordinates for India's districts once (Open-Meteo geocoding) and save krishi/data/districts.json.

Only places the geocoder puts in the right state are kept, so a wrong match can't end up on the map.
"""
import json
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

STATES = {
    "Gujarat": "Ahmedabad Amreli Anand Modasa Palanpur Bharuch Bhavnagar Botad Chhota-Udepur Dohad Ahwa Khambhalia Gandhinagar Veraval Jamnagar Junagadh Bhuj Nadiad Mahesana Lunavada Morvi Rajpipla Navsari Godhra Patan Porbandar Rajkot Himatnagar Surat Surendranagar Tharad Vyara Vadodara Valsad",
    "Maharashtra": "Mumbai Pune Nagpur Nashik Aurangabad Latur Nanded Beed Jalna Parbhani Osmanabad Solapur Sangli Satara Kolhapur Ahmadnagar Jalgaon Dhule Nandurbar Akola Amravati Yavatmal Wardha Chandrapur Ratnagiri Buldana Washim Gondia",
    "Rajasthan": "Jaipur Jodhpur Udaipur Kota Bikaner Ajmer Alwar Bharatpur Barmer Jaisalmer Nagaur Pali Sikar Jhunjhunun Churu Hanumangarh Bhilwara Chittorgarh Tonk Dungarpur Banswara Jalor Sirohi",
    "Madhya Pradesh": "Bhopal Indore Ujjain Gwalior Jabalpur Sagar Rewa Satna Ratlam Dewas Khandwa Khargone Chhindwara Vidisha Sehore Mandsaur Nimach Betul Narmadapuram Guna Shivpuri",
    "Uttar Pradesh": "Lucknow Kanpur Varanasi Agra Meerut Prayagraj Bareilly Gorakhpur Jhansi Aligarh Moradabad Saharanpur Faizabad Azamgarh Banda Mathura Sitapur Basti Etawah Budaun",
    "Punjab": "Ludhiana Amritsar Jalandhar Patiala Bathinda Firozpur Sangrur Moga Hoshiarpur Gurdaspur Faridkot Fazilka Barnala Pathankot",
    "Haryana": "Karnal Hisar Rohtak Ambala Sirsa Panipat Kurukshetra Jind Kaithal Bhiwani Gurugram Rewari Sonipat Fatehabad",
    "Karnataka": "Bengaluru Mysore Hubli Belgaum Kalaburagi Bijapur Raichur Bellary Davangere Shivamogga Tumkur Hassan Mandya Bidar Gadag Chitradurga Mangalore Kolar",
    "Telangana": "Hyderabad Warangal Karimnagar Nizamabad Khammam Nalgonda Mahbubnagar Adilabad Siddipet Suriapet Medak Mancherial",
    "Andhra Pradesh": "Vijayawada Guntur Visakhapatnam Kurnool Anantapur Nellore Tirupati Kadapa Rajahmundry Kakinada Ongole Eluru Srikakulam Vizianagaram Chittoor",
    "Tamil Nadu": "Chennai Coimbatore Madurai Tiruchirappalli Thanjavur Salem Tirunelveli Erode Vellore Dindigul Cuddalore Nagapattinam Dharmapuri Karur Sivaganga Thoothukudi",
    "Kerala": "Thiruvananthapuram Kochi Kozhikode Thrissur Palakkad Kollam Alappuzha Kottayam Kannur Kasaragod Malappuram Kalpetta",
    "West Bengal": "Kolkata Bardhaman Siliguri Malda Murshidabad Krishnanagar Midnapore Bankura Purulia Jalpaiguri Suri Balurghat",
    "Bihar": "Patna Gaya Bhagalpur Muzaffarpur Darbhanga Purnia Begusarai Samastipur Siwan Sasaram Katihar Motihari Nalanda Saharsa",
    "Odisha": "Bhubaneswar Cuttack Sambalpur Balangir Koraput Puri Balasore Baripada Kendujhar Rayagada Angul Kalahandi",
    "Assam": "Guwahati Dibrugarh Jorhat Silchar Tezpur Nagaon Dhubri Barpeta Goalpara Tinsukia",
    "Chhattisgarh": "Raipur Bilaspur Durg Jagdalpur Raj-Nandgaon Korba Raigarh Ambikapur Dhamtari Mahasamund",
    "Jharkhand": "Ranchi Dhanbad Jamshedpur Dumka Hazaribagh Palamu Giridih Deoghar Gumla",
    "Uttarakhand": "Dehradun Haridwar Nainital Almora Pithoragarh Rudrapur Pauri",
    "Himachal Pradesh": "Shimla Mandi Kangra Solan Kullu Una Chamba Hamirpur",
    "Goa": "Panjim Margao", "Tripura": "Agartala Udaipur", "Meghalaya": "Shillong Tura", "Manipur": "Imphal", "Mizoram": "Aizawl", "Nagaland": "Kohima Dimapur",
    "Arunachal Pradesh": "Itanagar Pasighat", "Sikkim": "Gangtok", "Jammu and Kashmir": "Srinagar Jammu Anantnag Baramulla Kathua", "Ladakh": "Leh Kargil",
}
SHOW = {"Dohad": "Dahod", "Morvi": "Morbi", "Ahmadnagar": "Ahmednagar", "Nimach": "Neemuch", "Raj Nandgaon": "Rajnandgaon", "Panjim": "Panaji"}


def find(job):
    state, name = job
    q = name.replace("-", " ")
    for _ in range(3):
        try:
            r = requests.get("https://geocoding-api.open-meteo.com/v1/search", params={"name": q, "count": 10, "countryCode": "IN"}, timeout=20).json()
            break
        except Exception:
            time.sleep(1)
    else:
        return None
    key = state.lower()
    hits = [p for p in r.get("results") or [] if p.get("country_code") == "IN" and (p.get("admin1") or "").lower().replace("&", "and") == key]
    if not hits:
        return None
    p = max(hits, key=lambda x: x.get("population") or 0)
    return state, {"name": SHOW.get(q, q), "lat": round(p["latitude"], 3), "lon": round(p["longitude"], 3)}


jobs = [(s, n) for s, names in STATES.items() for n in names.split()]
out, miss = {s: [] for s in STATES}, []
with ThreadPoolExecutor(5) as ex:
    for job, hit in zip(jobs, ex.map(find, jobs)):
        out[hit[0]].append(hit[1]) if hit else miss.append(job)
Path(__file__).resolve().parent.parent.joinpath("krishi/data/districts.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print(sum(map(len, out.values())), "found; missed:", miss)
