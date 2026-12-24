from __future__ import annotations

import copy
import uuid
from typing import Any, ClassVar, Dict, List, Optional
from pydantic import BaseModel, Field

from backend.app.tools.base import BaseTool
from backend.app.agents.rag import DestinationKnowledgeEngine, EXCHANGE_RATES


class ItineraryInput(BaseModel):
    action: str = Field(default="create", description="Action to perform: 'create', 'modify', 'recalculate'")
    destination: Optional[str] = Field(default="Tokyo", description="Destination city name")
    total_days: int = Field(default=3, ge=1, le=14, description="Number of itinerary days")
    currency: str = Field(default="USD", description="Budget currency code")
    total_budget: float = Field(default=1500.0, ge=100.0, description="Total budget for the trip")
    travel_style: str = Field(default="balanced", description="Travel pace: 'relaxed', 'balanced', 'fast_paced'")
    interests: Optional[List[str]] = Field(default=None, description="Interests: ['art', 'food', 'nature', 'shopping', 'history']")
    
    # Delta modification parameters
    target_day: Optional[int] = Field(default=None, ge=1, le=14, description="Target day number for delta update")
    modification_type: Optional[str] = Field(default=None, description="'add_activity', 'remove_activity', 'replace_activity', 'repace'")
    slot: Optional[str] = Field(default=None, description="Time slot: 'Morning', 'Afternoon', 'Evening'")
    activity_title: Optional[str] = Field(default=None, description="Title for new or replacement activity")
    activity_description: Optional[str] = Field(default=None, description="Description for activity")
    activity_cost: Optional[float] = Field(default=None, ge=0.0, description="Estimated cost for activity")
    activity_category: Optional[str] = Field(default=None, description="Category: 'attraction', 'dining', 'leisure', 'shopping'")
    existing_itinerary: Optional[Dict[str, Any]] = Field(default=None, description="Existing itinerary JSON for delta modification")


class ItineraryTool(BaseTool[ItineraryInput, dict]):
    """
    Itinerary Planner & Delta Mutation Engine.
    Creates structured day-by-day itineraries and performs surgical delta edits
    without altering untouched days, maintaining version numbers and budget consistency.
    """

    name: ClassVar[str] = "itinerary_planner"
    description: ClassVar[str] = (
        "Generate multi-day travel itineraries and perform conversational delta edits "
        "(add, remove, or swap activities on specific days) with automatic cost recalculations."
    )
    input_model: ClassVar[type[BaseModel]] = ItineraryInput
    timeout_seconds: ClassVar[float] = 4.0

    async def _run(self, input_data: ItineraryInput) -> dict[str, Any]:
        if input_data.action == "modify" and input_data.existing_itinerary:
            return self._modify_itinerary(input_data)
        
        return self._create_itinerary(input_data)

    def _create_itinerary(self, input_data: ItineraryInput) -> dict[str, Any]:
        dest = (input_data.destination or "Your Destination").title()
        days_count = input_data.total_days
        budget = input_data.total_budget
        curr = input_data.currency.upper()
        interests = input_data.interests or ["Culture", "Dining", "Sightseeing"]

        # City-specific curated highlights database including major Sacred Temple & Pilgrimage hubs
        CITY_PLANS = {
            "Varanasi": [
                {
                    "theme": "Kashi Vishwanath Darshan & Ganga Aarti",
                    "morning": ("Shri Kashi Vishwanath Golden Temple Darshan", "Early morning sacred Jyotirlinga Abhishek and darshan through the grand Vishwanath Corridor.", 0.0, "attraction"),
                    "afternoon": ("Shri Annapurna Temple Free Mahaprasad (Langar)", "Wholesome free traditional sattvic Annakshetra lunch served with devotion to all pilgrims.", 0.0, "dining"),
                    "evening": ("Dashashwamedh Ghat Grand Maha Ganga Aarti", "Mesmerizing evening prayer ceremony with multi-tiered brass lamps on a wooden riverboat.", 10.0, "leisure"),
                },
                {
                    "theme": "Sacred Ghats Boat Ride & Ancient Sarnath",
                    "morning": ("Sunrise Subah-e-Banaras Boat Tour (Assi to Manikarnika)", "Peaceful morning rowing boat witness to centuries-old riverside rituals and temple bells.", 8.0, "leisure"),
                    "afternoon": ("Kashi Thandai, Kachori Sabzi & Banarasi Paan", "Sample iconic Banarasi street culinary specialties in Godowlia heritage market.", 5.0, "dining"),
                    "evening": ("Sarnath Dhamek Stupa & Buddha Deer Park", "Visit the sacred site where Lord Buddha delivered his first sermon followed by light & sound show.", 6.0, "attraction"),
                },
            ],
            "Amritsar": [
                {
                    "theme": "Golden Temple Bliss & 24/7 Guru Ka Langar",
                    "morning": ("Sri Harmandir Sahib (Golden Temple) & Amrit Sarovar", "Experience divine tranquility, sacred Gurbani kirtan, and holy dip in the sacred pool of nectar.", 0.0, "attraction"),
                    "afternoon": ("Guru Ka Langar - World's Largest Free Community Kitchen", "Partake in the blessed, free hot meal (dal, roti, kheer) served with unconditional love to 100,000+ people daily.", 0.0, "dining"),
                    "evening": ("Heritage Walk & Illuminated Golden Temple View", "Peaceful nighttime circumambulation of the sanctum sanctorum under moonlit golden reflections.", 0.0, "leisure"),
                },
                {
                    "theme": "Historical Bravery & Patriotic Wagah Border",
                    "morning": ("Jallianwala Bagh Memorial & Durgiana Temple", "Pay solemn homage at the historic memorial followed by darshan at the sacred Lakshmi Narayan temple.", 0.0, "attraction"),
                    "afternoon": ("Amritsari Kulcha & Pure Desi Ghee Lassi", "Taste famous crisp Amritsari aloo-pyaaz kulchas baked in clay tandoors.", 4.0, "dining"),
                    "evening": ("Wagah Border Beating Retreat Ceremony", "Electrifying patriotic flag-lowering parade with martial bands and energetic crowds.", 0.0, "attraction"),
                },
            ],
            "Ayodhya": [
                {
                    "theme": "Ram Janmabhoomi Darshan & Sacred Sarayu Aarti",
                    "morning": ("Grand Shri Ram Janmabhoomi Mandir Darshan", "Divine morning darshan of Ram Lalla in the magnificent newly consecrated Nagara-style stone temple.", 0.0, "attraction"),
                    "afternoon": ("Shri Ram Rasoi & Amrit Mahaprasad (Free Feast)", "Partake in free, hygienic divine prasad meal served to visiting devotees by temple trust.", 0.0, "dining"),
                    "evening": ("Sarayu River Ghat Sunset & Maha Aarti", "Spiritual evening prayer with floating earthen diyas along Ram Ki Paidi illuminated ghats.", 0.0, "leisure"),
                },
                {
                    "theme": "Hanuman Garhi & Ancient Palace Shrines",
                    "morning": ("Hanuman Garhi Temple Fortress", "Climb the 76 steps to seek blessings of Lord Hanuman, the guardian deity of Ayodhya.", 0.0, "attraction"),
                    "afternoon": ("Kanak Bhawan (Golden Palace of Sita-Rama)", "Admire intricate Rajasthani-Bundelkhandi palace architecture and melodious afternoon bhajans.", 0.0, "attraction"),
                    "evening": ("Guptar Ghat Riverside Meditation & Deepotsav Walk", "Serene sunset walk where Lord Rama completed his earthly journey.", 0.0, "leisure"),
                },
            ],
            "Tirupati": [
                {
                    "theme": "Sri Venkateswara Swamy (Balaji) Darshan & Annadanam",
                    "morning": ("Tirumala Balaji Temple VIP/Supadam Darshan", "Holy darshan of Lord Venkateswara at Seven Hills and collection of consecrated Tirupati Laddu Prasadam.", 5.0, "attraction"),
                    "afternoon": ("Tarigonda Vengamamba Nitya Annadanam (Free Sacred Feast)", "Relish the world-renowned free hot sanctified meal with unlimited sambar rice, sweet pongal, and rasam.", 0.0, "dining"),
                    "evening": ("Swami Pushkarini & Silathoranam Rock Gardens", "Sacred temple tank circumambulation followed by geological natural stone arch wonder.", 0.0, "leisure"),
                },
                {
                    "theme": "Padmavathi Temple & Kapila Theertham Falls",
                    "morning": ("Sri Padmavathi Ammavari Temple (Tiruchanur)", "Divine morning darshan of Goddess Lakshmi Padmavathi in pure silk alankaram.", 0.0, "attraction"),
                    "afternoon": ("Traditional Andhra Brahmin Bhojanam", "Authentic satvik vegetarian thali on fresh green plantain leaves.", 4.0, "dining"),
                    "evening": ("Kapila Theertham Sacred Shiva Waterfall Temple", "Scenic temple located right at the foot of mountain waterfalls dedicated to Lord Kapileswara.", 0.0, "attraction"),
                },
            ],
            "Puri": [
                {
                    "theme": "Jagannath Temple Darshan & Ananda Bazar 56 Bhog",
                    "morning": ("Shree Jagannath Temple & Patitapavana Darshan", "Seek blessings of Lord Jagannath, Balabhadra, and Subhadra in the 12th-century Kalinga marvel.", 0.0, "attraction"),
                    "afternoon": ("Ananda Bazar 56 Bhog Mahaprasad Tasting", "Savor the world's largest open-air food market with clay pot cooked Mahaprasad (Kanika, Dalma, Kheeri).", 4.0, "dining"),
                    "evening": ("Puri Golden Beach Walk & Sand Art", "Relax on the clean Blue Flag certified golden beach and view famous sand sculptures.", 0.0, "leisure"),
                },
            ],
            "Haridwar": [
                {
                    "theme": "Har Ki Pauri Snan & Ganga Maha Aarti",
                    "morning": ("Brahma Kund Holy Snan & Mansa Devi Temple", "Sacred morning dip in crystalline Ganga waters followed by hilltop ropeway darshan.", 3.0, "attraction"),
                    "afternoon": ("Shantikunj Ashram Free Satvik Langar & Sadhana", "Spiritual ashram tour with free balanced satvik lunch and herbal tea.", 0.0, "dining"),
                    "evening": ("World-Renowned Har Ki Pauri Evening Ganga Aarti", "Atmospheric chanting, conch shells, and thousands of glowing diyas floating down the sacred river.", 0.0, "leisure"),
                },
            ],
            "Shirdi": [
                {
                    "theme": "Sai Baba Samadhi Mandir & Mega Prasadalaya",
                    "morning": ("Shri Sai Baba Samadhi Temple Kakad Aarti & Darshan", "Soul-elevating morning prayer at the sacred marble samadhi of Sai Baba.", 0.0, "attraction"),
                    "afternoon": ("Shri Sai Prasadalaya (World's Largest Solar Langar)", "Hygienic, heartwarming wholesome thali meal served to 80,000+ pilgrims daily.", 0.0, "dining"),
                    "evening": ("Dwarkamai, Chavadi & Lendi Baug Walk", "Visit the sacred mosque where Baba lived, holy Dhuni perpetual fire, and serene gardens.", 0.0, "attraction"),
                },
            ],
            "Mathura": [
                {
                    "theme": "Krishna Janmabhoomi & Banke Bihari Vrindavan",
                    "morning": ("Shri Krishna Janmabhoomi & Dwarkadhish Temple", "Darshan at the sacred prison cell birthplace of Lord Krishna on the Yamuna banks.", 0.0, "attraction"),
                    "afternoon": ("Mathura Peda & Brijwasi Lassi Tasting", "Sample authentic world-famous caramelized Mathura pedas and rich sweet curd.", 3.0, "dining"),
                    "evening": ("Prem Mandir Light & Musical Fountain Show", "Exquisite Italian white marble temple depicting Krishna Leela illuminated in rainbow colors.", 0.0, "leisure"),
                },
            ],
            "Kedarnath": [
                {
                    "theme": "Himalayan Jyotirlinga Darshan & Meditation",
                    "morning": ("Shri Kedarnath Ji Temple Darshan at 3,584m", "Darshan at the highest Jyotirlinga surrounded by snow-clad Himalayan peaks.", 0.0, "attraction"),
                    "afternoon": ("GMVN Pilgrim Annakshetra Hot Khichdi & Tea", "Warm wholesome lentils and rice served to pilgrims in high-altitude mountain base.", 2.0, "dining"),
                    "evening": ("Bhairavnath Temple Sunset Trek & Night Aarti", "Panoramic viewpoint overlooking the Kedarnath valley bathed in alpine sunset glow.", 0.0, "leisure"),
                },
            ],
            "Tokyo": [
                {
                    "theme": "Historic Shrines & Traditional Edo",
                    "morning": ("Senso-ji Temple & Nakamise Street", "Walk through Tokyo's oldest Buddhist temple and explore historic craft stalls.", 10.0, "attraction"),
                    "afternoon": ("Tsukiji Outer Market Tasting", "Sample fresh sushi, tamagoyaki, and Japanese street food delicacies.", 30.0, "dining"),
                    "evening": ("Asakusa River Cruise to Odaiba", "Scenic water bus cruise followed by dinner overlooking Tokyo Bay.", 45.0, "dining"),
                },
                {
                    "theme": "Neon Culture, Art & Harajuku",
                    "morning": ("Meiji Jingu Shrine & Harajuku", "Peaceful forest shrine walk followed by vibrant Takeshita Street fashion.", 0.0, "attraction"),
                    "afternoon": ("Shibuya Crossing & Hachiko Plaza", "Experience the famous scramble crossing and browse Shibuya Sky viewpoints.", 25.0, "leisure"),
                    "evening": ("Omoide Yokocho Izakaya Dinner", "Atmospheric dinner with yakitori skewers and craft beer in Shinjuku.", 40.0, "dining"),
                },
                {
                    "theme": "Digital Art & Modern Wonder",
                    "morning": ("teamLab Borderless Digital Museum", "Immerse in breathtaking projection art and light installations.", 35.0, "attraction"),
                    "afternoon": ("Ginza Luxury Avenue & Cafe", "Explore world-class department stores and traditional green tea shops.", 25.0, "shopping"),
                    "evening": ("Roppongi Hills Sunset Skyline", "Panoramic views of Tokyo Tower from the 52nd-floor observation deck.", 30.0, "leisure"),
                },
            ],
            "Paris": [
                {
                    "theme": "Classic Landmarks & Royal Heritage",
                    "morning": ("The Louvre & Tuileries Garden", "Admire Mona Lisa and Venus de Milo followed by a stroll through palace gardens.", 22.0, "attraction"),
                    "afternoon": ("Latin Quarter Bistro Lunch", "Enjoy traditional French onion soup and croque monsieur in a historic courtyard.", 30.0, "dining"),
                    "evening": ("Eiffel Tower & Seine Sunset Cruise", "Watch the sparkling lights of the Eiffel Tower from an evening river boat.", 45.0, "leisure"),
                },
                {
                    "theme": "Bohemian Art & Montmartre Hills",
                    "morning": ("Sacré-Cœur Basilica & Place du Tertre", "Panoramic views over Paris and street artists in bohemian Montmartre.", 0.0, "attraction"),
                    "afternoon": ("Artisan Bakery & Patisserie Tour", "Taste warm freshly baked baguettes, croissants, and delicate macarons.", 25.0, "dining"),
                    "evening": ("Le Marais Evening Stroll & Wine Bar", "Charming cobblestone streets with boutique shopping and cheese tasting.", 40.0, "dining"),
                },
                {
                    "theme": "Impressionist Masterpieces & Gardens",
                    "morning": ("Musée d'Orsay", "Explore stunning Impressionist collections housed in a majestic Beaux-Arts station.", 18.0, "attraction"),
                    "afternoon": ("Luxembourg Gardens & Bookstalls", "Peaceful afternoon beside the Medici Fountain reading and relaxing.", 0.0, "leisure"),
                    "evening": ("Champs-Élysées & Arc de Triomphe", "Walk the grand avenue to the top of Arc de Triomphe for panoramic views.", 35.0, "attraction"),
                },
            ],
            "Rome": [
                {
                    "theme": "Ancient Gladiators & Imperial Forums",
                    "morning": ("Colosseum & Roman Forum Tour", "Step inside the iconic ancient amphitheater and walk the triumphal road.", 24.0, "attraction"),
                    "afternoon": ("Monti Quarter Pizza Al Taglio", "Authentic crispy Roman pizza and artisan espresso near ancient ruins.", 20.0, "dining"),
                    "evening": ("Trevi Fountain & Spanish Steps", "Toss a coin into the illuminated fountain and savor artisan pistachio gelato.", 15.0, "leisure"),
                },
                {
                    "theme": "Vatican Treasures & Renaissance Art",
                    "morning": ("Vatican Museums & Sistine Chapel", "Marvel at Michelangelo's ceiling frescoes and St. Peter's Basilica dome.", 30.0, "attraction"),
                    "afternoon": ("Prati Neighborhood Pasta Lunch", "Handmade cacio e pepe and carbonara at a family-run trattoria.", 28.0, "dining"),
                    "evening": ("Trastevere Evening Walk & Wine", "Cobblestone alleys with lively terraces, buskers, and local Chianti wine.", 35.0, "dining"),
                },
            ],
            "Goa": [
                {
                    "theme": "Coastal Sun & Beachside Shacks",
                    "morning": ("Baga & Calangute Beach Walk", "Morning ocean breeze, golden sands, and fresh tender coconut water.", 5.0, "leisure"),
                    "afternoon": ("Beachfront Seafood Lunch", "Savor Goan fish curry, prawn balchao, and buttery poi bread.", 25.0, "dining"),
                    "evening": ("Sunset at Fort Aguada", "Portuguese 17th-century lighthouse and fort overlooking the Arabian Sea.", 10.0, "attraction"),
                },
                {
                    "theme": "Portuguese Heritage & Spice Plantations",
                    "morning": ("Old Goa Cathedrals & Basilica", "Explore UNESCO World Heritage Basilica of Bom Jesus and Se Cathedral.", 0.0, "attraction"),
                    "afternoon": ("Sahakari Spice Plantation Tour", "Guided herbal walk with traditional buffet lunch on banana leaves.", 20.0, "attraction"),
                    "evening": ("Anjuna Flea Market & Live Music", "Eclectic beachfront shopping, hippie jewelry, and acoustic sunset tunes.", 25.0, "dining"),
                },
            ],
        }

        city_preset = CITY_PLANS.get(dest)
        grounded = DestinationKnowledgeEngine.get_grounded_or_inferred(dest)
        rate = EXCHANGE_RATES.get(curr, 1.0)

        CITY_COORDS = {
            "Hajipur": (25.6858, 85.2146),
            "Patna": (25.5941, 85.1376),
            "Vaishali": (25.9900, 85.1256),
            "Bodh Gaya": (24.6961, 84.9870),
            "Varanasi": (25.3176, 82.9739),
            "Ayodhya": (26.7922, 82.1998),
            "Amritsar": (31.6340, 74.8723),
            "Tirupati": (13.6288, 79.4192),
            "Puri": (19.8135, 85.8312),
            "Haridwar": (29.9457, 78.1642),
            "Rishikesh": (30.0869, 78.2676),
            "Shirdi": (19.7645, 74.4762),
            "Mathura": (27.4924, 77.6737),
            "Kedarnath": (30.7346, 79.0669),
            "Agra": (27.1767, 78.0081),
            "Jaipur": (26.9124, 75.7873),
            "Jaisalmer": (26.9157, 70.9083),
            "Udaipur": (24.5854, 73.7125),
            "Goa": (15.2993, 74.1240),
            "Manali": (32.2432, 77.1892),
            "Shimla": (31.1048, 77.1734),
            "Tokyo": (35.6762, 139.6503),
            "Kyoto": (35.0116, 135.7681),
            "Paris": (48.8566, 2.3522),
            "Rome": (41.9028, 12.4964),
            "London": (51.5072, -0.1276),
            "Dubai": (25.2048, 55.2708),
            "Bali": (-8.4095, 115.1889),
            "Bangkok": (13.7563, 100.5018),
            "Zurich": (47.3769, 8.5417),
        }
        base_lat, base_lng = CITY_COORDS.get(grounded.name, CITY_COORDS.get(dest, (20.5937, 78.9629)))

        # Build RAG-backed dynamic fallback days when a city is not explicitly in CITY_PLANS
        rag_attractions = list(grounded.must_visit_attractions or [])
        rag_foods = list(grounded.local_food_specialties or [])
        rag_langar = grounded.free_or_langar_offerings

        days = []
        for d in range(1, days_count + 1):
            if city_preset and d <= len(city_preset):
                plan = city_preset[d - 1]
                theme = plan["theme"]
                m_title, m_desc, m_cost, m_cat = plan["morning"]
                a_title, a_desc, a_cost, a_cat = plan["afternoon"]
                e_title, e_desc, e_cost, e_cat = plan["evening"]
                # Convert USD preset costs into target currency if INR/JPY/etc.
                if curr != "USD":
                    m_cost = round(m_cost * rate, 2)
                    a_cost = round(a_cost * rate, 2)
                    e_cost = round(e_cost * rate, 2)
            elif rag_attractions:
                # Cycle through REAL grounded attractions & local foods for this specific city
                att_m = rag_attractions[((d - 1) * 2) % len(rag_attractions)]
                att_e = rag_attractions[((d - 1) * 2 + 1) % len(rag_attractions)]
                food_item = rag_foods[(d - 1) % len(rag_foods)] if rag_foods else None

                theme = f"{att_m.get('title', dest)} & {att_e.get('title', 'Local Highlights')}"
                m_title = att_m.get("title", f"{dest} Morning Sightseeing")
                m_desc = att_m.get("desc", f"Explore {m_title} in {dest}.")
                m_cost = round(float(att_m.get("cost_usd", 0.0)) * rate, 2)
                m_cat = att_m.get("category", "attraction")

                if d == 1 and rag_langar:
                    a_title = rag_langar.get("title", f"{dest} Community Prasad")
                    a_desc = f"{rag_langar.get('menu', 'Wholesome satvik meal')} ({rag_langar.get('timing', 'Midday')})."
                    a_cost = 0.0
                    a_cat = "dining"
                elif food_item:
                    a_title = food_item.get("item", f"{dest} Local Cuisine")
                    a_desc = f"Enjoy authentic {food_item.get('meal_type', 'regional meal')} specialty in {dest}."
                    a_cost = round(float(food_item.get("cost_usd", 5.0)) * rate, 2)
                    a_cat = "dining"
                else:
                    a_title = f"{dest} Regional Culinary Tasting"
                    a_desc = f"Sample authentic local recipes in central {dest}."
                    a_cost = round(grounded.cost_profile.daily_food_per_person_usd.get("standard", 15.0) * 0.4 * rate, 2)
                    a_cat = "dining"

                e_title = att_e.get("title", f"{dest} Evening Walk")
                e_desc = att_e.get("desc", f"Relaxed evening visit to {e_title} in {dest}.")
                e_cost = round(float(att_e.get("cost_usd", 0.0)) * rate, 2)
                e_cat = att_e.get("category", "leisure")
            else:
                if d == 1:
                    theme = f"Arrival & Historic Heart of {dest}"
                    m_title = f"{dest} Heritage Quarter & Orientation"
                    m_desc = f"Morning exploration of {dest}'s historic core and architecture."
                    m_cost = round(15.0 * rate, 2)
                    m_cat = "attraction"
                    a_title = f"{dest} Traditional Food Market"
                    a_desc = f"Sample renowned regional specialties in {dest}."
                    a_cost = round(20.0 * rate, 2)
                    a_cat = "dining"
                    e_title = f"{dest} Sunset Promenade & Dinner"
                    e_desc = f"Golden hour views of {dest} followed by dinner."
                    e_cost = round(30.0 * rate, 2)
                    e_cat = "dining"
                else:
                    theme = f"Culture, Views & Hidden Gems - Day {d}"
                    m_title = f"{dest} Cultural Museum & Gallery"
                    m_desc = f"Curated art, history, and local heritage in {dest}."
                    m_cost = round(15.0 * rate, 2)
                    m_cat = "attraction"
                    a_title = f"{dest} Artisan Cafes & Lanes"
                    a_desc = f"Leisurely afternoon across charming districts in {dest}."
                    a_cost = round(18.0 * rate, 2)
                    a_cat = "dining"
                    e_title = f"{dest} Evening Panorama & Dining"
                    e_desc = f"Evening views and local cuisine in {dest}."
                    e_cost = round(28.0 * rate, 2)
                    e_cat = "dining"

            activities = [
                {
                    "id": str(uuid.uuid4()),
                    "time_slot": "Morning",
                    "start_time": "09:00 AM",
                    "title": m_title,
                    "description": m_desc,
                    "duration_minutes": 120,
                    "estimated_cost": m_cost,
                    "category": m_cat,
                    "location_name": f"{m_title}, {dest}",
                    "latitude": round(base_lat + 0.008 * d, 4),
                    "longitude": round(base_lng + 0.006 * d, 4),
                    "weather_suitable": "Indoor / Outdoor",
                    "sort_order": 1,
                },
                {
                    "id": str(uuid.uuid4()),
                    "time_slot": "Afternoon",
                    "start_time": "01:00 PM",
                    "title": a_title,
                    "description": a_desc,
                    "duration_minutes": 90,
                    "estimated_cost": a_cost,
                    "category": a_cat,
                    "location_name": f"{dest} District",
                    "latitude": round(base_lat + 0.004 * d, 4),
                    "longitude": round(base_lng - 0.005 * d, 4),
                    "weather_suitable": "Indoor",
                    "sort_order": 2,
                },
                {
                    "id": str(uuid.uuid4()),
                    "time_slot": "Evening",
                    "start_time": "06:30 PM",
                    "title": e_title,
                    "description": e_desc,
                    "duration_minutes": 120,
                    "estimated_cost": e_cost,
                    "category": e_cat,
                    "location_name": f"{e_title}, {dest}",
                    "latitude": round(base_lat - 0.006 * d, 4),
                    "longitude": round(base_lng + 0.004 * d, 4),
                    "weather_suitable": "Outdoor",
                    "sort_order": 3,
                },
            ]

            days.append({
                "day_number": d,
                "theme": theme,
                "weather_summary": grounded.weather_summary,
                "day_estimated_cost": round(sum(a["estimated_cost"] for a in activities), 2),
                "activities": activities,
            })

        # Calculate realistic grounded pricing based on destination & current situation
        grounded_data = DestinationKnowledgeEngine.calculate_grounded_pricing(
            destination=dest,
            duration_days=days_count,
            traveler_count=1,
            target_currency=curr,
            travel_style=input_data.travel_style,
        )

        grounded_breakdown = grounded_data["breakdown"]
        
        # If user gave a specific non-default budget, scale breakdown proportionally, else use exact grounded prices
        if input_data.total_budget and input_data.total_budget != 1500.0:
            scale = input_data.total_budget / max(1.0, grounded_breakdown["total"])
            breakdown = {
                "accommodation": round(grounded_breakdown["accommodation"] * scale, 2),
                "flights_and_transit": round(grounded_breakdown["flights_and_transit"] * scale, 2),
                "dining_and_food": round(grounded_breakdown["dining_and_food"] * scale, 2),
                "activities_and_tickets": round(grounded_breakdown["activities_and_tickets"] * scale, 2),
                "emergency_buffer": round(grounded_breakdown["emergency_buffer"] * scale, 2),
                "total": round(input_data.total_budget, 2),
            }
            effective_total = round(input_data.total_budget, 2)
        else:
            breakdown = grounded_breakdown
            effective_total = grounded_breakdown["total"]

        intel = grounded_data.get("grounded_intel", {})
        notes_str = f"Curated {days_count}-day itinerary for {dest} ({grounded_data.get('tier', 'standard').replace('_', ' ').title()} cost tier). Best Season: {intel.get('best_season', 'Spring/Autumn')}. Transit: {intel.get('local_transit_tip', 'Local passes')}"

        return {
            "trip_id": str(uuid.uuid4()),
            "destination": dest,
            "total_days": days_count,
            "currency": curr,
            "total_estimated_cost": effective_total,
            "version": 1,
            "budget_breakdown": breakdown,
            "days": days,
            "notes": notes_str,
        }

    def _modify_itinerary(self, input_data: ItineraryInput) -> dict[str, Any]:
        """
        Surgically patches the targeted day and activities while preserving all other days.
        """
        itin = copy.deepcopy(input_data.existing_itinerary or {})
        target_day = input_data.target_day or 1
        mod_type = input_data.modification_type or "replace_activity"
        slot = input_data.slot or "Afternoon"

        days = itin.get("days", [])
        old_days_total = round(
            sum(
                sum(float(a.get("estimated_cost", 0.0)) for a in d.get("activities", []))
                for d in days
            ),
            2,
        )
        modified_day_obj = None

        for day in days:
            if day.get("day_number") == target_day:
                modified_day_obj = day
                break

        if modified_day_obj is None and days:
            modified_day_obj = days[0]

        new_cat = input_data.activity_category or "leisure"

        if modified_day_obj:
            activities = modified_day_obj.get("activities", [])
            new_title = input_data.activity_title or "Updated Custom Activity"
            new_desc = input_data.activity_description or f"Customized activity in {slot.lower()} slot."
            new_cost = input_data.activity_cost if input_data.activity_cost is not None else 25.0

            if mod_type == "add_activity":
                existing_lat = activities[0].get("latitude", 20.5937) if activities else 20.5937
                existing_lng = activities[0].get("longitude", 78.9629) if activities else 78.9629
                activities.append({
                    "id": str(uuid.uuid4()),
                    "time_slot": slot,
                    "start_time": "04:00 PM" if slot == "Afternoon" else "11:00 AM",
                    "title": new_title,
                    "description": new_desc,
                    "duration_minutes": 60,
                    "estimated_cost": new_cost,
                    "category": new_cat,
                    "location_name": f"{itin.get('destination', 'City')} Center",
                    "latitude": existing_lat,
                    "longitude": existing_lng,
                    "weather_suitable": "Indoor / Outdoor",
                    "sort_order": len(activities) + 1,
                    "is_recently_modified": True,
                })
            elif mod_type == "remove_activity":
                for idx, a in enumerate(activities):
                    if a.get("time_slot", "").lower() == slot.lower():
                        removed = activities.pop(idx)
                        new_cat = removed.get("category") or new_cat
                        break
            else:  # replace_activity or modify
                found = False
                for a in activities:
                    if a.get("time_slot", "").lower() == slot.lower():
                        a["title"] = new_title
                        a["description"] = new_desc
                        a["estimated_cost"] = new_cost
                        a["category"] = new_cat
                        a["is_recently_modified"] = True
                        found = True
                        break
                if not found and activities:
                    activities[0]["title"] = new_title
                    activities[0]["description"] = new_desc
                    activities[0]["estimated_cost"] = new_cost
                    activities[0]["is_recently_modified"] = True

            # Recalculate day cost
            modified_day_obj["day_estimated_cost"] = round(sum(float(a.get("estimated_cost", 0.0)) for a in activities), 2)
            modified_day_obj["activities"] = activities

        # Recalculate total itinerary cost using exact activity delta to avoid double-counting breakdown buckets
        if days:
            old_total = float(itin.get("total_estimated_cost", 0.0))
            new_days_total = round(sum(float(d.get("day_estimated_cost", 0.0)) for d in days), 2)
            delta = round(new_days_total - old_days_total, 2)
            breakdown = itin.get("budget_breakdown")
            if isinstance(breakdown, dict):
                bucket_key = "dining_and_food" if new_cat == "dining" else "activities_and_tickets"
                breakdown[bucket_key] = round(max(0.0, float(breakdown.get(bucket_key, 0.0)) + delta), 2)
                new_total = round(max(0.0, old_total + delta), 2)
                breakdown["total"] = new_total
                itin["budget_breakdown"] = breakdown
                itin["total_estimated_cost"] = new_total
            else:
                itin["total_estimated_cost"] = new_days_total

        # Increment itinerary version
        current_version = itin.get("version", 1)
        itin["version"] = current_version + 1
        itin["last_modified_day"] = target_day

        return itin
