from __future__ import annotations

import re
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

from backend.app.core.logging import logger


class CostProfile(BaseModel):
    tier: str = Field(..., description="Cost tier: ultra_budget | budget | moderate | high | luxury")
    hotel_per_night_usd: Dict[str, float] = Field(
        default_factory=lambda: {"budget": 20.0, "standard": 70.0, "luxury": 220.0}
    )
    daily_food_per_person_usd: Dict[str, float] = Field(
        default_factory=lambda: {"budget": 10.0, "standard": 30.0, "luxury": 90.0}
    )
    daily_transit_per_person_usd: float = Field(default=8.0, description="Local subway, bus, or e-rickshaw pass")
    airport_transfer_usd: float = Field(default=25.0, description="One-way airport / central station taxi/express")
    average_activity_ticket_usd: float = Field(default=15.0, description="Average museum, temple, or landmark ticket")


class GroundedDestination(BaseModel):
    name: str
    country: str
    region: str
    currency_code: str
    happiness_quote: str
    cost_profile: CostProfile
    best_season: str
    weather_summary: str
    local_transit_tip: str
    cultural_etiquette: str
    safety_rating: str = "High / Safe for Solo & Family Travelers"
    must_visit_attractions: List[Dict[str, Any]]
    recommended_accommodations: List[Dict[str, Any]]
    local_food_specialties: List[Dict[str, Any]]
    free_or_langar_offerings: Optional[Dict[str, Any]] = None


# Currency Exchange Rates (USD base)
EXCHANGE_RATES: Dict[str, float] = {
    "USD": 1.0,
    "EUR": 0.92,
    "GBP": 0.79,
    "INR": 83.5,
    "JPY": 155.0,
    "CAD": 1.37,
    "AUD": 1.53,
    "AED": 3.67,
    "SGD": 1.35,
    "CHF": 0.91,
    "THB": 36.5,
    "IDR": 16200.0,
}


class DestinationKnowledgeEngine:
    """
    RAG & Knowledge Grounding Engine for Global Destinations & Accurate Pricing.
    Retrieves grounded cost-of-living data, realistic hotel night rates, daily meal expenses,
    transit fees, and attraction tickets.
    """

    # Grounded Destination Knowledge Base
    DESTINATION_KB: Dict[str, GroundedDestination] = {
        "Hajipur": GroundedDestination(
            name="Hajipur",
            country="India",
            region="Bihar (Vaishali District)",
            currency_code="INR",
            happiness_quote="Experience the sacred Gandak-Ganga confluence at Kaunhara Ghat, ancient Ramchaura Mandir & world-famous Chiniya bananas.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 7.0, "standard": 18.0, "luxury": 45.0},  # ₹600 / ₹1500 / ₹3750
                daily_food_per_person_usd={"budget": 2.5, "standard": 6.0, "luxury": 15.0}, # ₹200 / ₹500 / ₹1250
                daily_transit_per_person_usd=2.0,  # ₹160 (Rapido auto / bike)
                airport_transfer_usd=5.0,  # ₹400 across JP Setu to Patna Airport
                average_activity_ticket_usd=0.0, # Most ghats & temples free
            ),
            best_season="October to March (Pleasant winter)",
            weather_summary="☀️ 24°C Pleasant river breeze",
            local_transit_tip="Rapido Bike Taxi (₹20-₹40), Rapido Auto (₹35-₹70) & E-Rickshaws (₹15) connect Kaunhara Ghat, Ramchaura & Station.",
            cultural_etiquette="Remove footwear before entering Ramchaura temple sanctum; enjoy fresh litti chokha at local markets.",
            safety_rating="Very Safe • Welcoming, hospitable community",
            must_visit_attractions=[
                {"title": "Kaunhara Ghat (Gandak & Ganga Sangam)", "cost_usd": 0.0, "time_slot": "Morning", "category": "leisure", "desc": "Sacred confluence of Gandak and Ganga rivers with morning prayers and sunrise vista"},
                {"title": "Shri Ramchaura Mandir", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Ancient temple believed to mark Lord Rama's footprints during journey with sage Vishwamitra"},
                {"title": "Vaishali World Peace Pagoda Excursion", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Vishwa Shanti Stupa and Ashokan Lion Pillar in neighboring Vaishali"},
                {"title": "Hajipur Chiniya Banana Groves & Market", "cost_usd": 0.5, "time_slot": "Evening", "category": "leisure", "desc": "Explore fragrant banana plantations and taste local sweet varieties"},
            ],
            recommended_accommodations=[
                {"name": "Hotel Vaishali Residency", "type": "Comfort AC Hotel", "price_per_night_usd": 18.0, "rating": 4.6, "desc": "Spacious AC rooms close to Hajipur Junction & Kaunhara Ghat"},
                {"name": "Hotel Royal Garden", "type": "Budget Comfort Stay", "price_per_night_usd": 9.0, "rating": 4.5, "desc": "Clean rooms with restaurant and parking"},
                {"name": "Patna Riverfront Luxury Resort", "type": "Premium Stay (15m drive)", "price_per_night_usd": 50.0, "rating": 4.8, "desc": "Overlooking JP Ganga Path across Mahatma Gandhi Setu"},
            ],
            local_food_specialties=[
                {"item": "Authentic Desi Ghee Litti Chokha & Sattu", "cost_usd": 0.6, "meal_type": "Lunch/Dinner"},
                {"item": "Hajipur Sweet Chiniya Bananas & Rasgulla", "cost_usd": 0.4, "meal_type": "Snack"},
                {"item": "Bihari Sattu Paratha & Mustard Fish Thali", "cost_usd": 1.5, "meal_type": "Dinner"},
            ],
            free_or_langar_offerings={
                "title": "Ramchaura Temple Free Mahaprasad",
                "timing": "12:00 PM – 02:30 PM Daily",
                "menu": "Khichdi Mahaprasad, Sabzi & Kheer (Free for all pilgrims)",
                "location": "Ramchaura Mandir Complex, Hajipur",
            },
        ),
        "Patna": GroundedDestination(
            name="Patna",
            country="India",
            region="Bihar",
            currency_code="INR",
            happiness_quote="Discover the ancient heritage of Pataliputra, scenic JP Ganga Path Marine Drive & sacred Takht Sri Patna Sahib.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 10.0, "standard": 28.0, "luxury": 85.0}, # ₹800 / ₹2300 / ₹7000
                daily_food_per_person_usd={"budget": 3.0, "standard": 8.0, "luxury": 22.0},
                daily_transit_per_person_usd=2.5,
                airport_transfer_usd=4.0,
                average_activity_ticket_usd=0.5,
            ),
            best_season="October to March",
            weather_summary="☀️ 23°C Clear sunny skies",
            local_transit_tip="Rapido Bike Taxi (₹25-₹50), Rapido Auto (₹40-₹90), App Cabs (₹120-₹250), or Metro/E-Rickshaw.",
            cultural_etiquette="Cover head inside Takht Sri Patna Sahib; enjoy sunset walks along JP Ganga Path Marine Drive.",
            safety_rating="Safe • Bustling administrative and cultural center",
            must_visit_attractions=[
                {"title": "JP Ganga Path (Patna Marine Drive)", "cost_usd": 0.0, "time_slot": "Sunset", "category": "leisure", "desc": "Scenic 20km expressway along river Ganga with street cafes and breeze"},
                {"title": "Takht Sri Patna Sahib Gurudwara", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Sacred birthplace of Guru Gobind Singh Ji with 24/7 Gurbani & Langar"},
                {"title": "Mahavir Mandir & Golghar", "cost_usd": 0.3, "time_slot": "Morning", "category": "attraction", "desc": "Famous temple with sacred Naivedyam prasad and historic granary dome"},
                {"title": "Bihar Museum & Buddha Smriti Park", "cost_usd": 1.2, "time_slot": "Afternoon", "category": "attraction", "desc": "World-class experiential museum showcasing 3000 years of civilization"},
            ],
            recommended_accommodations=[
                {"name": "Hotel Maurya Patna", "type": "4★ Heritage Luxury", "price_per_night_usd": 80.0, "rating": 4.8, "desc": "Central Gandhi Maidan location with pool and fine dining"},
                {"name": "The Panache Hotel", "type": "Modern Business & Family Stay", "price_per_night_usd": 38.0, "rating": 4.7, "desc": "Contemporary boutique stay with city views"},
                {"name": "Ganga Breeze Guesthouse", "type": "Budget Comfort", "price_per_night_usd": 12.0, "rating": 4.5, "desc": "Clean AC rooms near railway station and Ganga path"},
            ],
            local_food_specialties=[
                {"item": "Famous Patna Litti Chokha with Desi Ghee", "cost_usd": 0.7, "meal_type": "Lunch"},
                {"item": "Mahavir Mandir Pure Ghee Naivedyam Ladoo", "cost_usd": 0.5, "meal_type": "Prasad/Snack"},
                {"item": "Traditional Champaran Ahuna Mutton / Veg Handi", "cost_usd": 2.5, "meal_type": "Dinner"},
            ],
            free_or_langar_offerings={
                "title": "Guru Gobind Singh Ji Langar (Patna Sahib)",
                "timing": "24 Hours Daily",
                "menu": "Hot Rotis, Dal, Sabzi & Kheer (100% Free Community Feast)",
                "location": "Takht Sri Patna Sahib, Patna City",
            },
        ),
        "Varanasi": GroundedDestination(
            name="Varanasi",
            country="India",
            region="Uttar Pradesh",
            currency_code="INR",
            happiness_quote="Experience spiritual transcendence on the ancient Ganga ghats, sacred Vishwanath darshan & Annapurna Mahaprasad.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 8.0, "standard": 25.0, "luxury": 110.0},
                daily_food_per_person_usd={"budget": 4.0, "standard": 10.0, "luxury": 28.0},
                daily_transit_per_person_usd=3.0,
                airport_transfer_usd=9.0,
                average_activity_ticket_usd=1.5,
            ),
            best_season="October to March (Pleasant winter breezes)",
            weather_summary="☀️ 22°C Clear & pleasant morning mist",
            local_transit_tip="Use eco-friendly E-Rickshaws (₹20-₹40 per ride) and licensed wooden rowboats for ghat crossings.",
            cultural_etiquette="Dress modestly covering shoulders and knees when visiting temples; remove footwear outside temple corridors.",
            safety_rating="Very Safe • Highly hospitable pilgrim culture 24/7",
            must_visit_attractions=[
                {"title": "Shri Kashi Vishwanath Golden Temple", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Jyotirlinga sanctum darshan & grand Ganga corridor"},
                {"title": "Dashashwamedh Ghat Grand Maha Aarti", "cost_usd": 2.0, "time_slot": "Evening", "category": "leisure", "desc": "Grand multi-tiered brass lamp prayer ceremony on river Ganga"},
                {"title": "Sunrise Boat Ride (Assi to Manikarnika)", "cost_usd": 3.5, "time_slot": "Morning", "category": "leisure", "desc": "Peaceful dawn rowing boat witnessing ancient rituals"},
                {"title": "Sarnath Buddha Deer Park & Stupa", "cost_usd": 0.7, "time_slot": "Afternoon", "category": "attraction", "desc": "Sacred site of Lord Buddha's first sermon"},
            ],
            recommended_accommodations=[
                {"name": "Kashi Vishwanath Trust Yatri Niwas", "type": "Pilgrim Trust Stay", "price_per_night_usd": 7.0, "rating": 4.8, "desc": "Clean AC rooms 2 mins from Temple corridor"},
                {"name": "BrijRama Palace Heritage Hotel", "type": "Royal Heritage Resort", "price_per_night_usd": 120.0, "rating": 4.9, "desc": "Direct boat check-in on Darbhanga Ghat with morning flute music"},
                {"name": "Assi Ghat Ganga View Heritage Stay", "type": "Cozy Boutique", "price_per_night_usd": 18.0, "rating": 4.7, "desc": "Riverside terrace with Satvik cafe and yoga sessions"},
            ],
            local_food_specialties=[
                {"item": "Banarasi Kachori Sabzi & Jalebi", "cost_usd": 0.8, "meal_type": "Breakfast"},
                {"item": "Kashi Thandai & Malaiyo Sweet Foam", "cost_usd": 0.6, "meal_type": "Snack"},
                {"item": "Traditional Satvik Vegetarian Thali", "cost_usd": 2.0, "meal_type": "Lunch/Dinner"},
            ],
            free_or_langar_offerings={
                "title": "Shri Annapurna Mandir Free Mahaprasad (Annakshetra)",
                "timing": "11:00 AM – 03:00 PM Daily",
                "menu": "Hot Puris, Dal, Seasonal Sabzi, Rice & Sweet Kheer Prasad (100% Free)",
                "location": "Adjacent to Kashi Vishwanath Gate No. 4",
            },
        ),
        "Amritsar": GroundedDestination(
            name="Amritsar",
            country="India",
            region="Punjab",
            currency_code="INR",
            happiness_quote="Immerse in divine tranquility at the Golden Temple and experience the unconditional warmth of 24/7 Guru Ka Langar.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 6.0, "standard": 20.0, "luxury": 85.0},
                daily_food_per_person_usd={"budget": 3.0, "standard": 8.0, "luxury": 22.0},
                daily_transit_per_person_usd=2.5,
                airport_transfer_usd=6.5,
                average_activity_ticket_usd=0.0,
            ),
            best_season="October to March (Cool, invigorating weather)",
            weather_summary="☀️ 20°C Sunny & crisp northern breeze",
            local_transit_tip="Free TTD/SGPC electric shuttles connect Railway station to Golden Temple. E-rickshaws ₹30.",
            cultural_etiquette="Cover your head with a scarf and wash hands/feet at the sanctum entrance; walk clockwise around Amrit Sarovar.",
            safety_rating="Exceptionally Safe • Welcoming, community-first city",
            must_visit_attractions=[
                {"title": "Sri Harmandir Sahib (Golden Temple)", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Supreme spiritual bliss, gold sanctum darshan & sacred pool dip"},
                {"title": "Jallianwala Bagh Memorial", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Historic landscaped freedom martyr memorial"},
                {"title": "Wagah Border Beating Retreat Ceremony", "cost_usd": 0.0, "time_slot": "Sunset", "category": "leisure", "desc": "Electrifying patriotic flag-lowering parade with martial bands"},
            ],
            recommended_accommodations=[
                {"name": "Sri Guru Ramdas Niwas Sarai", "type": "Temple Trust Stay", "price_per_night_usd": 4.0, "rating": 4.9, "desc": "Authentic pilgrim stay on Golden Temple campus"},
                {"name": "Heritage Walk Boutique Stay", "type": "Comfort Boutique", "price_per_night_usd": 18.0, "rating": 4.7, "desc": "5 mins walk through illuminated heritage pedestrian avenue"},
                {"name": "Hyatt Regency Amritsar", "type": "5★ Luxury", "price_per_night_usd": 75.0, "rating": 4.8, "desc": "Heated pool, luxury spa & temple shuttle"},
            ],
            local_food_specialties=[
                {"item": "Amritsari Tandoori Kulcha & Desi Lassi", "cost_usd": 1.2, "meal_type": "Breakfast/Lunch"},
                {"item": "Guru Ka Langar Community Feast", "cost_usd": 0.0, "meal_type": "Lunch/Dinner"},
            ],
            free_or_langar_offerings={
                "title": "Guru Ka Langar (World's Largest Community Kitchen)",
                "timing": "Open 24 Hours / 7 Days a Week",
                "menu": "Fresh Rotis, Dal Makhani, Seasonal Sabzi, Rice & Halwa / Kheer (100,000+ meals daily)",
                "location": "Inside Golden Temple Complex",
            },
        ),
        "Tokyo": GroundedDestination(
            name="Tokyo",
            country="Japan",
            region="Kanto",
            currency_code="JPY",
            happiness_quote="Discover neon wonder, serene ancient shrines, Michelin street ramen, and futuristic digital art.",
            cost_profile=CostProfile(
                tier="high",
                hotel_per_night_usd={"budget": 35.0, "standard": 110.0, "luxury": 350.0},
                daily_food_per_person_usd={"budget": 20.0, "standard": 50.0, "luxury": 140.0},
                daily_transit_per_person_usd=8.0,
                airport_transfer_usd=22.0,
                average_activity_ticket_usd=20.0,
            ),
            best_season="March–May (Cherry Blossoms) & September–November (Autumn Foliage)",
            weather_summary="🌸 18°C Mild & clear skies",
            local_transit_tip="Get a 72-hour Tokyo Subway Ticket (~$10) for unlimited rides on Toei & Tokyo Metro lines.",
            cultural_etiquette="Bow slightly when greeting; avoid tipping in restaurants (it is considered unnecessary or confusing).",
            safety_rating="World #1 Safest Megacity • Extremely low crime rate",
            must_visit_attractions=[
                {"title": "Senso-ji Temple & Nakamise Street", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Tokyo's oldest Buddhist temple and traditional market stalls"},
                {"title": "Shibuya Sky & Scramble Crossing", "cost_usd": 16.0, "time_slot": "Sunset", "category": "leisure", "desc": "360° open-air rooftop observation deck overlooking Mount Fuji"},
                {"title": "teamLab Borderless Digital Art", "cost_usd": 28.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Immersive 3D light projection museum"},
                {"title": "Meiji Jingu Shrine & Harajuku", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Tranquil evergreen forest shrine & youth fashion street"},
            ],
            recommended_accommodations=[
                {"name": "Asakusa Traditional Ryokan", "type": "Japanese Onsen Ryokan", "price_per_night_usd": 85.0, "rating": 4.9, "desc": "Tatami mats, cedar hot onsen bath & matcha breakfast"},
                {"name": "Shinjuku Granbell Boutique Hotel", "type": "Modern Central Stay", "price_per_night_usd": 115.0, "rating": 4.8, "desc": "Rooftop terrace overlooking Shinjuku neon skyline"},
                {"name": "The Capitol Hotel Tokyu", "type": "5★ Luxury", "price_per_night_usd": 380.0, "rating": 4.9, "desc": "Kengo Kuma architecture with tranquil Japanese gardens"},
            ],
            local_food_specialties=[
                {"item": "Tonkotsu / Shoyu Craft Ramen", "cost_usd": 8.0, "meal_type": "Lunch"},
                {"item": "Tsukiji Outer Market Sushi Tasting", "cost_usd": 15.0, "meal_type": "Breakfast/Lunch"},
                {"item": "Yakitori & Gyoza Izakaya Dinner", "cost_usd": 18.0, "meal_type": "Dinner"},
            ],
        ),
        "Paris": GroundedDestination(
            name="Paris",
            country="France",
            region="Île-de-France",
            currency_code="EUR",
            happiness_quote="Experience timeless architectural elegance, golden sunset Seine cruises, warm boulangeries, and world-class art.",
            cost_profile=CostProfile(
                tier="high",
                hotel_per_night_usd={"budget": 45.0, "standard": 135.0, "luxury": 420.0},
                daily_food_per_person_usd={"budget": 25.0, "standard": 60.0, "luxury": 160.0},
                daily_transit_per_person_usd=9.0,
                airport_transfer_usd=15.0,
                average_activity_ticket_usd=22.0,
            ),
            best_season="April to June & September to November",
            weather_summary="☀️ 19°C Pleasant with golden sunshine",
            local_transit_tip="Use the Navigo Easy card / Metro T+ digital carnets (€1.90 per ride).",
            cultural_etiquette="Always greet shopkeepers and servers with 'Bonjour' upon entering and 'Merci, au revoir' when leaving.",
            safety_rating="Safe • Be mindful of pickpockets in crowded tourist zones",
            must_visit_attractions=[
                {"title": "The Louvre & Tuileries Garden", "cost_usd": 22.0, "time_slot": "Morning", "category": "attraction", "desc": "Mona Lisa, Venus de Milo and Renaissance royal galleries"},
                {"title": "Eiffel Tower & Seine Sunset Cruise", "cost_usd": 28.0, "time_slot": "Sunset", "category": "leisure", "desc": "Watch sparkling evening lights from a scenic glass riverboat"},
                {"title": "Montmartre & Sacré-Cœur Basilica", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Panoramic city views and bohemian street art square"},
            ],
            recommended_accommodations=[
                {"name": "Hotel Le Marais Boutique", "type": "Charming Parisian Hotel", "price_per_night_usd": 140.0, "rating": 4.8, "desc": "Balcony views, courtyard patisserie & cobblestone lanes"},
                {"name": "St. Christopher's Canal View Hostel", "type": "Social Budget Stay", "price_per_night_usd": 42.0, "rating": 4.6, "desc": "Waterfront terrace & close to metro stations"},
                {"name": "Le Meurice Palace Hotel", "type": "5★ Palace Luxury", "price_per_night_usd": 550.0, "rating": 4.9, "desc": "Opposite Tuileries Gardens with 2-Michelin-star dining"},
            ],
            local_food_specialties=[
                {"item": "Warm Butter Croissant & Cafe au Lait", "cost_usd": 4.0, "meal_type": "Breakfast"},
                {"item": "Croque Monsieur & French Onion Soup", "cost_usd": 14.0, "meal_type": "Lunch"},
                {"item": "Duck Confit & Artisan Wine Bistro Dinner", "cost_usd": 28.0, "meal_type": "Dinner"},
            ],
        ),
        "Bali": GroundedDestination(
            name="Bali",
            country="Indonesia",
            region="Southeast Asia",
            currency_code="IDR",
            happiness_quote="Relax amidst emerald rice terraces, spiritual water temples, tropical coral beaches & holistic spa retreats.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 14.0, "standard": 45.0, "luxury": 160.0},
                daily_food_per_person_usd={"budget": 8.0, "standard": 20.0, "luxury": 60.0},
                daily_transit_per_person_usd=6.0,
                airport_transfer_usd=12.0,
                average_activity_ticket_usd=6.0,
            ),
            best_season="April to October (Dry season, ideal for outdoor & beach activities)",
            weather_summary="🌴 28°C Tropical & warm ocean breeze",
            local_transit_tip="Rent a scooter for ~$5/day or use Gojek / Grab apps for low-cost private air-conditioned cars.",
            cultural_etiquette="Wear a sarong and sash when entering Balinese Hindu temples (usually provided at the entrance).",
            safety_rating="Very Safe • Friendly locals & thriving digital nomad community",
            must_visit_attractions=[
                {"title": "Tegallalang Rice Terraces & Jungle Swing", "cost_usd": 3.5, "time_slot": "Morning", "category": "leisure", "desc": "Emerald valley walks & artisan coffee tasting"},
                {"title": "Uluwatu Sunset Temple & Kecak Dance", "cost_usd": 9.0, "time_slot": "Sunset", "category": "attraction", "desc": "Dramatic clifftop amphitheater overlooking Indian Ocean"},
                {"title": "Tirta Empul Holy Spring Purification", "cost_usd": 3.0, "time_slot": "Morning", "category": "attraction", "desc": "Sacred water temple rituals amidst lush rainforest"},
            ],
            recommended_accommodations=[
                {"name": "Ubud Jungle View Villa", "type": "Infinity Pool Retreat", "price_per_night_usd": 48.0, "rating": 4.9, "desc": "Private forest balcony, complimentary yoga & floating breakfast"},
                {"name": "Canggu Coastal Eco Lodge", "type": "Budget Surf Stay", "price_per_night_usd": 18.0, "rating": 4.7, "desc": "Walkable to sunset beach cafes and surf schools"},
                {"name": "AYANA Resort & Spa Bali", "type": "5★ Clifftop Luxury", "price_per_night_usd": 220.0, "rating": 4.9, "desc": "World-famous Rock Bar and private oceanfront beach"},
            ],
            local_food_specialties=[
                {"item": "Nasi Goreng / Mie Goreng with Satay", "cost_usd": 2.5, "meal_type": "Lunch"},
                {"item": "Fresh Acai & Tropical Dragonfruit Bowl", "cost_usd": 4.0, "meal_type": "Breakfast"},
                {"item": "Jimbaran Bay Grilled Seafood Dinner", "cost_usd": 15.0, "meal_type": "Dinner"},
            ],
        ),
        "Rome": GroundedDestination(
            name="Rome",
            country="Italy",
            region="Lazio",
            currency_code="EUR",
            happiness_quote="Walk among ancient gladiators, Renaissance palazzos, coin tosses at Trevi, and authentic crispy pizza al taglio.",
            cost_profile=CostProfile(
                tier="moderate",
                hotel_per_night_usd={"budget": 35.0, "standard": 110.0, "luxury": 320.0},
                daily_food_per_person_usd={"budget": 20.0, "standard": 48.0, "luxury": 120.0},
                daily_transit_per_person_usd=7.0,
                airport_transfer_usd=16.0,
                average_activity_ticket_usd=20.0,
            ),
            best_season="April to June & September to October",
            weather_summary="☀️ 22°C Warm Mediterranean sunshine",
            local_transit_tip="Purchase the 48/72-hour Roma Pass for free museum entries and unlimited metro/bus transit.",
            cultural_etiquette="Drink cappuccino before 11 AM; order espresso after meals. Cover shoulders inside St. Peter's Basilica.",
            safety_rating="Safe • Watch for pickpockets near Termini station",
            must_visit_attractions=[
                {"title": "Colosseum & Roman Forum", "cost_usd": 22.0, "time_slot": "Morning", "category": "attraction", "desc": "Walk the arena floor and triumph arches of Ancient Rome"},
                {"title": "Trevi Fountain & Spanish Steps", "cost_usd": 0.0, "time_slot": "Evening", "category": "leisure", "desc": "Toss a lucky coin and enjoy artisan pistachio gelato"},
                {"title": "Vatican Museums & Sistine Chapel", "cost_usd": 24.0, "time_slot": "Morning", "category": "attraction", "desc": "Michelangelo's ceiling frescoes and St. Peter's Basilica"},
            ],
            recommended_accommodations=[
                {"name": "Trastevere Historic Boutique Hotel", "type": "Charming Historic", "price_per_night_usd": 110.0, "rating": 4.8, "desc": "Walkable to lively evening piazzas and pasta taverns"},
                {"name": "Roma Termini Designer Guesthouse", "type": "Budget Comfort", "price_per_night_usd": 40.0, "rating": 4.6, "desc": "Direct express train access to Fiumicino Airport"},
                {"name": "Hotel de Russie", "type": "5★ Luxury", "price_per_night_usd": 450.0, "rating": 4.9, "desc": "Secret terraced garden near Piazza del Popolo"},
            ],
            local_food_specialties=[
                {"item": "Roman Pizza al Taglio & Arancini", "cost_usd": 5.0, "meal_type": "Lunch"},
                {"item": "Handmade Cacio e Pepe / Carbonara", "cost_usd": 13.0, "meal_type": "Dinner"},
                {"item": "Artisan Pistachio Gelato", "cost_usd": 3.5, "meal_type": "Snack"},
            ],
        ),
        "Dubai": GroundedDestination(
            name="Dubai",
            country="United Arab Emirates",
            region="Middle East",
            currency_code="AED",
            happiness_quote="Witness architectural marvels, golden desert safaris, luxury marina yacht cruises & vibrant spice souks.",
            cost_profile=CostProfile(
                tier="moderate",
                hotel_per_night_usd={"budget": 30.0, "standard": 95.0, "luxury": 320.0},
                daily_food_per_person_usd={"budget": 16.0, "standard": 45.0, "luxury": 130.0},
                daily_transit_per_person_usd=8.0,
                airport_transfer_usd=18.0,
                average_activity_ticket_usd=35.0,
            ),
            best_season="November to March (Pleasant 24°C winter sunshine)",
            weather_summary="☀️ 26°C Clear & warm desert sunshine",
            local_transit_tip="Use the world's longest driverless Dubai Metro (Nol Card silver: ~$2-3 per trip).",
            cultural_etiquette="Respect local customs by dressing respectfully in malls and government buildings; alcohol served in licensed venues.",
            safety_rating="Top #1 in Middle East • Ultra safe around the clock",
            must_visit_attractions=[
                {"title": "Burj Khalifa Top Floor Observation", "cost_usd": 42.0, "time_slot": "Sunset", "category": "attraction", "desc": "Panoramic vista from the 124th floor above Dubai Fountain"},
                {"title": "Sunset Desert Safari & Dune Bashing", "cost_usd": 35.0, "time_slot": "Evening", "category": "leisure", "desc": "4x4 sand dune driving, camel rides & BBQ dinner under stars"},
                {"title": "Dubai Marina & JBR Beach Walk", "cost_usd": 0.0, "time_slot": "Morning", "category": "leisure", "desc": "Waterfront boardwalk with skyscraper views and cafes"},
            ],
            recommended_accommodations=[
                {"name": "Dubai Marina Waterfront Hotel", "type": "Modern 4★ Stay", "price_per_night_usd": 95.0, "rating": 4.8, "desc": "Overlooking yachts with direct tram connection"},
                {"name": "Al Seef Heritage Hotel", "type": "Old Dubai Boutique", "price_per_night_usd": 65.0, "rating": 4.7, "desc": "Traditional windtower architecture by Dubai Creek"},
                {"name": "Atlantis The Royal", "type": "Ultra Luxury Resort", "price_per_night_usd": 480.0, "rating": 4.9, "desc": "Iconic Palm Jumeirah luxury resort with Aquaventure waterpark"},
            ],
            local_food_specialties=[
                {"item": "Shawarma & Fresh Mint Lemonade", "cost_usd": 4.0, "meal_type": "Lunch"},
                {"item": "Traditional Arabic Mixed Grill & Hummus", "cost_usd": 16.0, "meal_type": "Dinner"},
            ],
        ),
        "Ayodhya": GroundedDestination(
            name="Ayodhya",
            country="India",
            region="Uttar Pradesh",
            currency_code="INR",
            happiness_quote="Seek blessings at Shri Ram Janmabhoomi Mandir, illuminate diyas at Sarayu Ghat & savor free Ram Rasoi prasad.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 8.0, "standard": 22.0, "luxury": 85.0},
                daily_food_per_person_usd={"budget": 3.0, "standard": 8.0, "luxury": 22.0},
                daily_transit_per_person_usd=2.5,
                airport_transfer_usd=6.0,
                average_activity_ticket_usd=0.0,
            ),
            best_season="October to March",
            weather_summary="☀️ 23°C Clear & serene",
            local_transit_tip="Battery e-rickshaws (₹10-₹30) and electric shuttles connect Ram Janmabhoomi, Hanuman Garhi, and Sarayu Ghat.",
            cultural_etiquette="Deposit mobile phones and footwear at temple lockers before Ram Lalla darshan; dress modestly.",
            safety_rating="Very Safe • Active pilgrim facilitation desks",
            must_visit_attractions=[
                {"title": "Shri Ram Janmabhoomi Mandir", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Grand pink sandstone Nagara-style temple of Ram Lalla"},
                {"title": "Hanuman Garhi Temple", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Historic 76-step fortress temple dedicated to Lord Hanuman"},
                {"title": "Kanak Bhawan Palace Shrine", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Ornate palace shrine with devotional bhajans and architecture"},
                {"title": "Ram Ki Paidi & Sarayu Aarti", "cost_usd": 0.0, "time_slot": "Evening", "category": "leisure", "desc": "Illuminated stepped riverfront and sunset Sarayu Maha Aarti"},
            ],
            recommended_accommodations=[
                {"name": "Birla Dharamshala Ayodhya", "type": "Pilgrim Trust Stay", "price_per_night_usd": 6.0, "rating": 4.6, "desc": "Clean family rooms near Ram Path and temple corridor"},
                {"name": "Ramprastha Hotel Ayodhya", "type": "Comfort Stay", "price_per_night_usd": 24.0, "rating": 4.5, "desc": "AC rooms close to Sarayu riverfront and ghats"},
                {"name": "The Ramayana Hotel", "type": "Heritage Boutique", "price_per_night_usd": 75.0, "rating": 4.8, "desc": "Spacious rooms with pure vegetarian restaurant"},
            ],
            local_food_specialties=[
                {"item": "Awadhi Pure Veg Dal-Baati & Kachori", "cost_usd": 0.9, "meal_type": "Breakfast/Lunch"},
                {"item": "Ayodhya Pedas & Malai Rabri", "cost_usd": 0.7, "meal_type": "Sweet/Prasad"},
                {"item": "Satvik Thali near Nayaghat", "cost_usd": 1.8, "meal_type": "Dinner"},
            ],
            free_or_langar_offerings={
                "title": "Shri Ram Rasoi & Amrit Mahaprasad",
                "timing": "11:00 AM – 04:00 PM Daily",
                "menu": "Hot Dal, Rice, Roti, Seasonal Sabzi & Sweet Prasad (100% Free)",
                "location": "Amawa Ram Mandir Complex near Ram Janmabhoomi",
            },
        ),
        "Tirupati": GroundedDestination(
            name="Tirupati",
            country="India",
            region="Andhra Pradesh",
            currency_code="INR",
            happiness_quote="Blessed darshan of Sri Venkateswara Swamy atop the Seven Hills with iconic Tirupati Laddu and free Annadanam.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 7.0, "standard": 22.0, "luxury": 80.0},
                daily_food_per_person_usd={"budget": 3.0, "standard": 8.0, "luxury": 20.0},
                daily_transit_per_person_usd=2.5,
                airport_transfer_usd=6.0,
                average_activity_ticket_usd=1.0,
            ),
            best_season="September to March",
            weather_summary="☀️ 25°C Mild hill breeze at Tirumala",
            local_transit_tip="APSRTC electric buses run continuously between Tirupati town and Tirumala hills (₹90 one-way).",
            cultural_etiquette="Traditional Indian attire is mandatory for Special Entry / VIP darshan at Tirumala.",
            safety_rating="Exceptionally Safe • Well-managed TTD facilities",
            must_visit_attractions=[
                {"title": "Tirumala Sri Venkateswara Swamy Temple", "cost_usd": 3.6, "time_slot": "Morning", "category": "attraction", "desc": "Sacred Seven Hills temple with iconic laddu prasadam"},
                {"title": "Sri Padmavathi Ammavari Temple", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Revered Tiruchanur shrine of Goddess Padmavathi"},
                {"title": "Silathoranam Natural Rock Arch", "cost_usd": 0.0, "time_slot": "Evening", "category": "leisure", "desc": "Prehistoric geological arch formation in Tirumala"},
                {"title": "Kapila Theertham Shiva Temple", "cost_usd": 0.0, "time_slot": "Evening", "category": "attraction", "desc": "Scenic waterfall temple at the base of the hills"},
            ],
            recommended_accommodations=[
                {"name": "TTD Srinivasam Pilgrim Complex", "type": "Temple Trust Stay", "price_per_night_usd": 5.0, "rating": 4.7, "desc": "Spotless rooms managed by Tirumala Tirupati Devasthanams"},
                {"name": "Marasa Sarovar Premiere", "type": "5★ Spiritual Luxury", "price_per_night_usd": 78.0, "rating": 4.8, "desc": "Dashavatara-themed hotel with vegetarian fine dining"},
                {"name": "Pai Viceroy Tirupati", "type": "Comfort 3-4★ Hotel", "price_per_night_usd": 28.0, "rating": 4.6, "desc": "Close to Alipiri footpath and Tirumala ghat road"},
            ],
            local_food_specialties=[
                {"item": "Tirupati Laddu Prasadam", "cost_usd": 0.6, "meal_type": "Prasad"},
                {"item": "Andhra Pesarattu & Filter Coffee", "cost_usd": 1.0, "meal_type": "Breakfast"},
                {"item": "South Indian Plantain-Leaf Meals", "cost_usd": 1.8, "meal_type": "Lunch"},
            ],
            free_or_langar_offerings={
                "title": "Tarigonda Vengamamba Nitya Annadanam",
                "timing": "09:00 AM – 11:00 PM Daily",
                "menu": "Unlimited Sambar Rice, Sweet Pongal, Rasam, Curd Rice & Chutney (Free)",
                "location": "Tirumala Hill Annadanam Complex",
            },
        ),
        "Puri": GroundedDestination(
            name="Puri",
            country="India",
            region="Odisha",
            currency_code="INR",
            happiness_quote="Sacred Shree Jagannath darshan, clay-pot 56 Bhog Mahaprasad & calming golden Bay of Bengal beaches.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 8.0, "standard": 25.0, "luxury": 95.0},
                daily_food_per_person_usd={"budget": 3.5, "standard": 9.0, "luxury": 24.0},
                daily_transit_per_person_usd=2.5,
                airport_transfer_usd=10.0,
                average_activity_ticket_usd=1.0,
            ),
            best_season="October to February",
            weather_summary="🌊 26°C Pleasant coastal breeze",
            local_transit_tip="Auto-rickshaws and e-rickshaws cover Grand Road, Jagannath Temple, and Golden Beach easily.",
            cultural_etiquette="Note that Shree Jagannath Temple main sanctum restricts entry to Hindus; cameras and phones are barred.",
            safety_rating="Very Safe • Clean Blue Flag beach zone",
            must_visit_attractions=[
                {"title": "Shree Jagannath Temple Puri", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "12th-century Char Dham Kalinga architectural marvel"},
                {"title": "Ananda Bazar Mahaprasad Market", "cost_usd": 2.5, "time_slot": "Afternoon", "category": "dining", "desc": "World's largest open-air sacred food market"},
                {"title": "Golden Beach (Blue Flag)", "cost_usd": 0.2, "time_slot": "Evening", "category": "leisure", "desc": "Clean shoreline with sunset walks and sand sculptures"},
                {"title": "Konark Sun Temple Excursion", "cost_usd": 0.6, "time_slot": "Afternoon", "category": "attraction", "desc": "UNESCO 13th-century stone chariot temple 35km away"},
            ],
            recommended_accommodations=[
                {"name": "Nilachal Bhakta Niwas", "type": "Pilgrim Trust Stay", "price_per_night_usd": 8.0, "rating": 4.6, "desc": "Clean rooms close to Grand Road and beach"},
                {"name": "Mayfair Waves Puri", "type": "Beachfront Boutique", "price_per_night_usd": 95.0, "rating": 4.8, "desc": "Oceanfront luxury retreat along Chakra Tirtha Road"},
                {"name": "Hotel Holiday Resort", "type": "Family Sea-View Hotel", "price_per_night_usd": 32.0, "rating": 4.5, "desc": "Direct private beach access and swimming pool"},
            ],
            local_food_specialties=[
                {"item": "56 Bhog Abhada Mahaprasad (Kanika & Dalma)", "cost_usd": 2.0, "meal_type": "Lunch"},
                {"item": "Crispy Khaja Sweet & Chenna Poda", "cost_usd": 0.8, "meal_type": "Dessert"},
            ],
            free_or_langar_offerings={
                "title": "Shree Jagannath Annakshetra / Trust Prasad",
                "timing": "12:00 PM – 03:00 PM Daily",
                "menu": "Traditional Dalma, Rice, Khata & Sweet Kheer",
                "location": "Puri Pilgrim Trust Kitchens near Grand Road",
            },
        ),
        "Haridwar": GroundedDestination(
            name="Haridwar",
            country="India",
            region="Uttarakhand",
            currency_code="INR",
            happiness_quote="Witness glowing diyas at Har Ki Pauri Ganga Aarti, hilltop Mansa Devi views & peaceful ashram serenity.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 7.0, "standard": 22.0, "luxury": 90.0},
                daily_food_per_person_usd={"budget": 3.0, "standard": 8.0, "luxury": 20.0},
                daily_transit_per_person_usd=2.5,
                airport_transfer_usd=10.0,
                average_activity_ticket_usd=1.5,
            ),
            best_season="September to April",
            weather_summary="☀️ 21°C Crisp Himalayan river breeze",
            local_transit_tip="Shared Vikram autos (₹15-₹30) link Har Ki Pauri, railway station, and Shantikunj.",
            cultural_etiquette="Haridwar is a strictly vegetarian and alcohol-free holy city; dress modestly on the ghats.",
            safety_rating="Very Safe • Family & solo friendly",
            must_visit_attractions=[
                {"title": "Har Ki Pauri & Evening Ganga Aarti", "cost_usd": 0.0, "time_slot": "Evening", "category": "leisure", "desc": "Iconic Brahma Kund ghat with thousands of floating lamps"},
                {"title": "Mansa Devi Temple Ropeway", "cost_usd": 2.5, "time_slot": "Morning", "category": "attraction", "desc": "Hilltop cable car ride and panoramic valley shrine"},
                {"title": "Chandi Devi Temple", "cost_usd": 2.5, "time_slot": "Afternoon", "category": "attraction", "desc": "Neel Parvat peak shrine overlooking the Ganga"},
                {"title": "Shantikunj Ashram", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "leisure", "desc": "Spiritual center offering meditation and free satvik meals"},
            ],
            recommended_accommodations=[
                {"name": "Shantikunj Ashram Guest Stay", "type": "Ashram Stay", "price_per_night_usd": 5.0, "rating": 4.7, "desc": "Peaceful spiritual campus with vegetarian dining hall"},
                {"name": "Ganga Lahari by Leisure Hotels", "type": "Riverside Heritage", "price_per_night_usd": 85.0, "rating": 4.8, "desc": "Direct ghat steps with private morning aarti views"},
                {"name": "Hotel Alpana", "type": "Comfort Stay", "price_per_night_usd": 24.0, "rating": 4.5, "desc": "Walkable to Har Ki Pauri market and ghats"},
            ],
            local_food_specialties=[
                {"item": "Mohan Ji Puri Wale Aloo-Puri", "cost_usd": 0.8, "meal_type": "Breakfast"},
                {"item": "Kulhad Milk & Hot Jalebi", "cost_usd": 0.6, "meal_type": "Evening Snack"},
            ],
            free_or_langar_offerings={
                "title": "Shantikunj Ashram Free Satvik Bhojanalaya",
                "timing": "12:00 PM – 02:00 PM & 07:00 PM – 08:30 PM",
                "menu": "Simple Satvik Dal, Roti, Seasonal Sabzi & Rice (Free)",
                "location": "Shantikunj, Gayatri Teerth, Haridwar",
            },
        ),
        "Shirdi": GroundedDestination(
            name="Shirdi",
            country="India",
            region="Maharashtra",
            currency_code="INR",
            happiness_quote="Experience peace at Shri Sai Baba Samadhi Mandir and the warmth of the world's largest solar kitchen.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 7.0, "standard": 22.0, "luxury": 75.0},
                daily_food_per_person_usd={"budget": 3.0, "standard": 7.0, "luxury": 18.0},
                daily_transit_per_person_usd=2.0,
                airport_transfer_usd=7.0,
                average_activity_ticket_usd=0.0,
            ),
            best_season="October to March",
            weather_summary="☀️ 24°C Calm & pleasant",
            local_transit_tip="Free Sansthan buses run between Bhakta Niwas, Samadhi Mandir, and Prasadalaya.",
            cultural_etiquette="Pre-book Kakad or Shej Aarti passes on the official Sai Sansthan portal during weekends.",
            safety_rating="Very Safe • 24/7 pilgrim support",
            must_visit_attractions=[
                {"title": "Shri Sai Baba Samadhi Mandir", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Sacred marble shrine and peaceful sanctum darshan"},
                {"title": "Dwarkamai & Chavadi", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Historic mosque where Baba lived with perpetual sacred Dhuni"},
                {"title": "Lendi Baug Gardens", "cost_usd": 0.0, "time_slot": "Evening", "category": "leisure", "desc": "Quiet garden with eternal oil lamp (Nanda Deep)"},
            ],
            recommended_accommodations=[
                {"name": "Sai Ashram Bhakta Niwas", "type": "Temple Trust Stay", "price_per_night_usd": 5.0, "rating": 4.7, "desc": "Modern pilgrim rooms with free bus to temple"},
                {"name": "St Laurn The Spiritual Resort", "type": "4★ Boutique", "price_per_night_usd": 55.0, "rating": 4.7, "desc": "Garden resort with meditation zone and temple shuttle"},
                {"name": "Hotel Temple Tree", "type": "Comfort Stay", "price_per_night_usd": 24.0, "rating": 4.5, "desc": "Clean family rooms near gate 1"},
            ],
            local_food_specialties=[
                {"item": "Maharashtrian Poha & Misal Pav", "cost_usd": 0.9, "meal_type": "Breakfast"},
                {"item": "Pure Veg Thali near Nagar-Manmad Road", "cost_usd": 1.8, "meal_type": "Dinner"},
            ],
            free_or_langar_offerings={
                "title": "Shri Sai Prasadalaya (Solar Community Kitchen)",
                "timing": "10:00 AM – 10:00 PM Daily",
                "menu": "Chapati, Dal, Sabzi, Rice & Sweet (Free/Token)",
                "location": "Pimpalwadi Road, Shirdi",
            },
        ),
        "Mathura": GroundedDestination(
            name="Mathura",
            country="India",
            region="Uttar Pradesh",
            currency_code="INR",
            happiness_quote="Walk the divine birthplace of Lord Krishna, colorful Vrindavan temples & glowing Prem Mandir evening lights.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 7.0, "standard": 20.0, "luxury": 70.0},
                daily_food_per_person_usd={"budget": 2.5, "standard": 7.0, "luxury": 18.0},
                daily_transit_per_person_usd=2.5,
                airport_transfer_usd=12.0,
                average_activity_ticket_usd=0.0,
            ),
            best_season="October to March",
            weather_summary="☀️ 22°C Mild & festive",
            local_transit_tip="E-rickshaws connect Mathura Junction, Janmabhoomi, and Vishram Ghat; shared autos reach Vrindavan in 25 mins.",
            cultural_etiquette="Guard spectacles and phones from playful monkeys near Banke Bihari Temple in Vrindavan.",
            safety_rating="Safe • Lively pilgrimage hub",
            must_visit_attractions=[
                {"title": "Shri Krishna Janmabhoomi", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Revered birthplace temple complex of Lord Krishna"},
                {"title": "Dwarkadhish Temple & Vishram Ghat", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Intricate Rajasthani-style shrine and Yamuna evening aarti"},
                {"title": "Prem Mandir Vrindavan", "cost_usd": 0.0, "time_slot": "Evening", "category": "leisure", "desc": "White marble temple with rainbow musical fountain light show"},
                {"title": "Banke Bihari Temple Vrindavan", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Iconic beloved Krishna shrine in the heart of Vrindavan"},
            ],
            recommended_accommodations=[
                {"name": "Anandam Clarks Inn Suites", "type": "Comfort Stay", "price_per_night_usd": 30.0, "rating": 4.6, "desc": "Modern suites halfway between Mathura and Vrindavan"},
                {"name": "Nidhivan Sarovar Portico", "type": "4★ Spiritual Stay", "price_per_night_usd": 65.0, "rating": 4.7, "desc": "Close to Banke Bihari and Prem Mandir"},
                {"name": "Birla Dharamshala Mathura", "type": "Pilgrim Trust Stay", "price_per_night_usd": 6.0, "rating": 4.5, "desc": "Simple, clean rooms close to Janmabhoomi"},
            ],
            local_food_specialties=[
                {"item": "Famous Mathura Peda & Sweet Lassi", "cost_usd": 0.8, "meal_type": "Sweet/Snack"},
                {"item": "Kachori-Jalebi & Dubki Wale Aloo", "cost_usd": 0.7, "meal_type": "Breakfast"},
            ],
            free_or_langar_offerings={
                "title": "ISKCON Vrindavan / Temple Annakshetra",
                "timing": "12:00 PM – 02:00 PM Daily",
                "menu": "Khichdi, Dal, Sabzi & Sweet Prasadam",
                "location": "Krishna Balaram Mandir & Trust Annakshetras",
            },
        ),
        "Kedarnath": GroundedDestination(
            name="Kedarnath",
            country="India",
            region="Uttarakhand",
            currency_code="INR",
            happiness_quote="Stand before the snow-crowned Himalayan Jyotirlinga at 3,584m amidst divine mountain silence.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 10.0, "standard": 28.0, "luxury": 70.0},
                daily_food_per_person_usd={"budget": 4.0, "standard": 9.0, "luxury": 20.0},
                daily_transit_per_person_usd=4.0,
                airport_transfer_usd=18.0,
                average_activity_ticket_usd=0.0,
            ),
            best_season="May to June & September to October (Closed in winter)",
            weather_summary="❄️ 8°C Crisp alpine mountain air",
            local_transit_tip="16km trek from Gaurikund (pony/palki/helicopter options available); register on Uttarakhand Tourist Care portal.",
            cultural_etiquette="Carry warm thermals, rain poncho, and sturdy trekking shoes; pace yourself for high altitude.",
            safety_rating="Safe with NDRF & medical camps along the trek",
            must_visit_attractions=[
                {"title": "Shri Kedarnath Jyotirlinga Temple", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Ancient stone Shiva temple framed by Kedarnath snow peaks"},
                {"title": "Bhairavnath Temple Trek", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "leisure", "desc": "Panoramic ridge overlook above Kedarnath valley"},
                {"title": "Adi Shankaracharya Samadhi", "cost_usd": 0.0, "time_slot": "Evening", "category": "attraction", "desc": "Peaceful memorial behind the main sanctum"},
            ],
            recommended_accommodations=[
                {"name": "GMVN Tourist Rest House", "type": "Government Camp", "price_per_night_usd": 12.0, "rating": 4.4, "desc": "Heated pilgrim rooms & tents near temple base"},
                {"name": "Punjab Sindh Awas", "type": "Pilgrim Stay", "price_per_night_usd": 18.0, "rating": 4.5, "desc": "Warm bedding and hot water close to the shrine"},
            ],
            local_food_specialties=[
                {"item": "Hot Pahadi Khichdi & Ginger Tea", "cost_usd": 1.2, "meal_type": "Meal"},
                {"item": "Garhwali Dal & Steamed Rice", "cost_usd": 1.5, "meal_type": "Dinner"},
            ],
            free_or_langar_offerings={
                "title": "Pilgrim Langar & Annakshetra Camps",
                "timing": "08:00 AM – 08:00 PM (Yatra Season)",
                "menu": "Hot Khichdi, Dal-Rice, Tea & Dry Fruits (Free)",
                "location": "Along Gaurikund–Kedarnath route & near temple",
            },
        ),
        "Rishikesh": GroundedDestination(
            name="Rishikesh",
            country="India",
            region="Uttarakhand",
            currency_code="INR",
            happiness_quote="Morning yoga by emerald Ganga waters, iconic suspension bridges, cozy cafes & soul-stirring Parmarth Aarti.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 9.0, "standard": 28.0, "luxury": 120.0},
                daily_food_per_person_usd={"budget": 4.0, "standard": 10.0, "luxury": 26.0},
                daily_transit_per_person_usd=3.0,
                airport_transfer_usd=10.0,
                average_activity_ticket_usd=2.0,
            ),
            best_season="September to April",
            weather_summary="☀️ 22°C Refreshing Himalayan breeze",
            local_transit_tip="Rent a scooter (₹400/day) or take shared Vikram autos between Tapovan, Ram Jhula, and Triveni Ghat.",
            cultural_etiquette="Rishikesh is vegetarian and alcohol-free; respect quiet hours in ashrams.",
            safety_rating="Very Safe • Popular solo & wellness destination",
            must_visit_attractions=[
                {"title": "Parmarth Niketan Evening Ganga Aarti", "cost_usd": 0.0, "time_slot": "Evening", "category": "leisure", "desc": "Serene devotional fire ceremony and chanting by the river"},
                {"title": "Ram Jhula & Laxman Jhula Area", "cost_usd": 0.0, "time_slot": "Morning", "category": "leisure", "desc": "Iconic riverside suspension bridges, temples, and cafes"},
                {"title": "Beatles Ashram (Chaurasi Kutia)", "cost_usd": 1.8, "time_slot": "Afternoon", "category": "attraction", "desc": "Forest meditation domes adorned with murals and history"},
                {"title": "Triveni Ghat", "cost_usd": 0.0, "time_slot": "Evening", "category": "attraction", "desc": "Sacred riverside bathing and prayer ghat"},
            ],
            recommended_accommodations=[
                {"name": "Parmarth Niketan Ashram", "type": "Riverside Ashram", "price_per_night_usd": 12.0, "rating": 4.8, "desc": "Yoga, meditation, and Ganga views in Swarg Ashram"},
                {"name": "Zostel Rishikesh Tapovan", "type": "Social Hostel", "price_per_night_usd": 9.0, "rating": 4.7, "desc": "Rooftop cafe and mountain views for backpackers"},
                {"name": "Aloha On The Ganges", "type": "4★ Riverside Resort", "price_per_night_usd": 115.0, "rating": 4.8, "desc": "Infinity pool overlooking emerald Himalayan waters"},
            ],
            local_food_specialties=[
                {"item": "Garhwali Thali & Organic Cafe Bowls", "cost_usd": 3.0, "meal_type": "Lunch"},
                {"item": "Chotiwala Satvik Thali & Herbal Chai", "cost_usd": 2.5, "meal_type": "Dinner"},
            ],
            free_or_langar_offerings={
                "title": "Ashram Satvik Bhojanalaya (Swarg Ashram)",
                "timing": "12:00 PM – 01:30 PM Daily",
                "menu": "Simple Dal, Sabzi, Roti & Rice",
                "location": "Swarg Ashram / Ram Jhula East Bank",
            },
        ),
        "Vaishali": GroundedDestination(
            name="Vaishali",
            country="India",
            region="Bihar",
            currency_code="INR",
            happiness_quote="Explore the world's first ancient republic, Ashokan Lion Pillar & tranquil Japanese Peace Pagoda.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 8.0, "standard": 20.0, "luxury": 48.0},
                daily_food_per_person_usd={"budget": 2.5, "standard": 6.0, "luxury": 15.0},
                daily_transit_per_person_usd=2.5,
                airport_transfer_usd=10.0,
                average_activity_ticket_usd=0.6,
            ),
            best_season="October to March",
            weather_summary="☀️ 24°C Calm countryside sunshine",
            local_transit_tip="E-rickshaws and private autos connect Ashokan Pillar, Peace Pagoda, and Buddha Relic Stupa within 15 mins.",
            cultural_etiquette="Maintain silence inside the Relic Stupa and Vishwa Shanti Stupa.",
            safety_rating="Very Safe • Peaceful historic town",
            must_visit_attractions=[
                {"title": "Ashokan Pillar Vaishali", "cost_usd": 0.4, "time_slot": "Morning", "category": "attraction", "desc": "Polished 3rd-century BCE sandstone pillar topped by a seated lion"},
                {"title": "Vishwa Shanti Stupa Vaishali", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Gleaming white Japanese peace pagoda beside Abhishek Pushkarini"},
                {"title": "Buddha Relic Stupa", "cost_usd": 0.3, "time_slot": "Afternoon", "category": "attraction", "desc": "Archaeological site believed to hold relics of Lord Buddha"},
            ],
            recommended_accommodations=[
                {"name": "Vaishali Residency (BSTDC)", "type": "Government Tourist Hotel", "price_per_night_usd": 18.0, "rating": 4.4, "desc": "Peaceful garden stay near the archaeological complex"},
                {"name": "Buddha Heritage Resort", "type": "Comfort Stay", "price_per_night_usd": 24.0, "rating": 4.5, "desc": "Clean AC rooms suited for Buddhist circuit travelers"},
            ],
            local_food_specialties=[
                {"item": "Bihari Litti Chokha & Sattu Drink", "cost_usd": 0.8, "meal_type": "Lunch"},
                {"item": "Fresh Makhana Kheer & Local Sweets", "cost_usd": 0.6, "meal_type": "Dessert"},
            ],
        ),
        "Bodh Gaya": GroundedDestination(
            name="Bodh Gaya",
            country="India",
            region="Bihar",
            currency_code="INR",
            happiness_quote="Meditate beneath the sacred Bodhi Tree at UNESCO Mahabodhi Temple and wander peaceful global monasteries.",
            cost_profile=CostProfile(
                tier="ultra_budget",
                hotel_per_night_usd={"budget": 8.0, "standard": 25.0, "luxury": 95.0},
                daily_food_per_person_usd={"budget": 3.0, "standard": 8.0, "luxury": 22.0},
                daily_transit_per_person_usd=2.5,
                airport_transfer_usd=6.0,
                average_activity_ticket_usd=0.0,
            ),
            best_season="October to March",
            weather_summary="☀️ 23°C Tranquil winter sun",
            local_transit_tip="Cycle-rickshaws and e-rickshaws connect Mahabodhi Temple, 80ft Buddha Statue, and international monasteries.",
            cultural_etiquette="Mobile phones are prohibited inside the Mahabodhi Temple compound; leave footwear at the counter.",
            safety_rating="Very Safe • Serene international pilgrimage town",
            must_visit_attractions=[
                {"title": "Mahabodhi Temple Complex", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "UNESCO sanctuary marking Lord Buddha's enlightenment"},
                {"title": "Great Buddha Statue Bodh Gaya", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Iconic 80-foot red granite & sandstone meditation statue"},
                {"title": "Wat Thai Buddhagaya", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Golden curved-roof Thai monastery surrounded by calm gardens"},
                {"title": "Royal Bhutan Monastery", "cost_usd": 0.0, "time_slot": "Evening", "category": "leisure", "desc": "Carved clay murals depicting life stories of Buddha"},
            ],
            recommended_accommodations=[
                {"name": "Marasa Sarovar Premiere Bodhgaya", "type": "5★ Spiritual Retreat", "price_per_night_usd": 88.0, "rating": 4.8, "desc": "Serene monastery-inspired architecture with pure veg dining"},
                {"name": "Hotel Tathagat International", "type": "Comfort Stay", "price_per_night_usd": 28.0, "rating": 4.5, "desc": "Walking distance to Mahabodhi Temple"},
            ],
            local_food_specialties=[
                {"item": "Tibetan Momos & Thukpa Noodle Soup", "cost_usd": 1.2, "meal_type": "Lunch"},
                {"item": "Bihari Vegetarian Thali", "cost_usd": 1.8, "meal_type": "Dinner"},
            ],
        ),
        "Agra": GroundedDestination(
            name="Agra",
            country="India",
            region="Uttar Pradesh",
            currency_code="INR",
            happiness_quote="Watch dawn blush across the marble Taj Mahal, explore Mughal Agra Fort & savor sweet Agra Petha.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 10.0, "standard": 32.0, "luxury": 140.0},
                daily_food_per_person_usd={"budget": 4.0, "standard": 12.0, "luxury": 32.0},
                daily_transit_per_person_usd=3.5,
                airport_transfer_usd=8.0,
                average_activity_ticket_usd=3.0,
            ),
            best_season="October to March",
            weather_summary="☀️ 24°C Crisp morning mist at the Taj",
            local_transit_tip="Use electric shuttles at Taj East/West gates (closed Fridays); pre-book Taj tickets online.",
            cultural_etiquette="Remember Taj Mahal is closed every Friday for prayers.",
            safety_rating="Safe • Stick to licensed guides at monuments",
            must_visit_attractions=[
                {"title": "Taj Mahal", "cost_usd": 3.0, "time_slot": "Morning", "category": "attraction", "desc": "Iconic white marble monument of love at sunrise"},
                {"title": "Agra Fort", "cost_usd": 0.6, "time_slot": "Afternoon", "category": "attraction", "desc": "UNESCO red sandstone imperial Mughal citadel"},
                {"title": "Mehtab Bagh", "cost_usd": 0.4, "time_slot": "Sunset", "category": "leisure", "desc": "Charbagh riverside garden with golden sunset Taj views"},
                {"title": "Fatehpur Sikri", "cost_usd": 0.6, "time_slot": "Afternoon", "category": "attraction", "desc": "Grand Mughal capital with towering Buland Darwaza"},
            ],
            recommended_accommodations=[
                {"name": "The Oberoi Amarvilas", "type": "5★ Ultra Luxury", "price_per_night_usd": 420.0, "rating": 4.9, "desc": "Every room offers uninterrupted views of the Taj Mahal"},
                {"name": "Crystal Sarovar Premiere", "type": "4★ Comfort", "price_per_night_usd": 48.0, "rating": 4.6, "desc": "Rooftop Taj view terrace on Fatehabad Road"},
                {"name": "Zostel Agra", "type": "Social Hostel", "price_per_night_usd": 10.0, "rating": 4.6, "desc": "Walking distance to Taj Mahal East Gate"},
            ],
            local_food_specialties=[
                {"item": "Bedai & Aloo Sabzi with Jalebi", "cost_usd": 0.9, "meal_type": "Breakfast"},
                {"item": "Original Panchhi Petha Assortment", "cost_usd": 1.2, "meal_type": "Sweet"},
            ],
        ),
        "Jaipur": GroundedDestination(
            name="Jaipur",
            country="India",
            region="Rajasthan",
            currency_code="INR",
            happiness_quote="Pink sandstone palaces, glittering Sheesh Mahal at Amber Fort, Nahargarh sunsets & royal Dal Baati Churma.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 12.0, "standard": 38.0, "luxury": 160.0},
                daily_food_per_person_usd={"budget": 5.0, "standard": 14.0, "luxury": 38.0},
                daily_transit_per_person_usd=4.0,
                airport_transfer_usd=8.0,
                average_activity_ticket_usd=3.5,
            ),
            best_season="October to March",
            weather_summary="☀️ 25°C Bright golden desert sun",
            local_transit_tip="Jaipur Metro and Uber/Ola autos are ideal; get the composite ticket for Hawa Mahal, Amber Fort, and Jantar Mantar.",
            cultural_etiquette="Negotiate politely at Johari & Bapu Bazaars; remove shoes at Govind Dev Ji Temple.",
            safety_rating="Very Safe • Vibrant heritage city",
            must_visit_attractions=[
                {"title": "Hawa Mahal", "cost_usd": 0.6, "time_slot": "Morning", "category": "attraction", "desc": "Five-story pink sandstone honeycomb Palace of Winds"},
                {"title": "Amber Fort", "cost_usd": 1.2, "time_slot": "Morning", "category": "attraction", "desc": "Hilltop Rajput citadel with mirror-inlaid Sheesh Mahal"},
                {"title": "City Palace Jaipur", "cost_usd": 3.6, "time_slot": "Afternoon", "category": "attraction", "desc": "Royal courtyards, peacock gate, and textile museum"},
                {"title": "Nahargarh Fort", "cost_usd": 0.6, "time_slot": "Sunset", "category": "leisure", "desc": "Aravalli cliffside fort with panoramic Pink City sunset"},
            ],
            recommended_accommodations=[
                {"name": "Rambagh Palace", "type": "5★ Royal Palace", "price_per_night_usd": 450.0, "rating": 4.9, "desc": "Former royal residence with lush peacock gardens"},
                {"name": "Samode Haveli", "type": "Heritage Boutique", "price_per_night_usd": 115.0, "rating": 4.8, "desc": "Hand-painted courtyard mansion inside the walled city"},
                {"name": "Moustache Jaipur", "type": "Budget Boutique Hostel", "price_per_night_usd": 12.0, "rating": 4.7, "desc": "Rooftop pool with views of Nahargarh Fort"},
            ],
            local_food_specialties=[
                {"item": "Rawat Pyaaz Kachori & Masala Chai", "cost_usd": 0.9, "meal_type": "Breakfast"},
                {"item": "Royal Rajasthani Dal Baati Churma Thali", "cost_usd": 3.5, "meal_type": "Dinner"},
            ],
        ),
        "Jaisalmer": GroundedDestination(
            name="Jaisalmer",
            country="India",
            region="Rajasthan",
            currency_code="INR",
            happiness_quote="The Golden City of Rajasthan — living sandstone Jaisalmer Fort, Thar Desert dunes, Gadisar Lake & vibrant Kalbelia folk dance.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 12.0, "standard": 38.0, "luxury": 150.0},
                daily_food_per_person_usd={"budget": 5.0, "standard": 13.0, "luxury": 35.0},
                daily_transit_per_person_usd=4.0,
                airport_transfer_usd=10.0,
                average_activity_ticket_usd=3.0,
            ),
            best_season="October to March (Pleasant desert weather)",
            weather_summary="☀️ 26°C Sunny golden desert breeze",
            local_transit_tip="Explore the Fort and havelis on foot or auto-rickshaw; book licensed camel/jeep safaris to Sam Sand Dunes or Desert National Park.",
            cultural_etiquette="Dress modestly inside Jain temples inside Jaisalmer Fort; carry sun protection and light layers for chilly desert nights.",
            safety_rating="Very Safe • Warm Rajasthani hospitality",
            must_visit_attractions=[
                {"title": "Jaisalmer Fort", "cost_usd": 0.6, "time_slot": "Morning", "category": "attraction", "desc": "UNESCO living golden sandstone fort rising above the Thar Desert"},
                {"title": "Gadisar Lake", "cost_usd": 0.0, "time_slot": "Morning", "category": "leisure", "desc": "Historic rain-fed oasis lake framed by carved yellow sandstone chhatris"},
                {"title": "Desert National Park", "cost_usd": 2.4, "time_slot": "Afternoon", "category": "leisure", "desc": "Golden Thar Desert dunes, desert wildlife, and dramatic sunset jeep safari"},
                {"title": "Bada Bagh", "cost_usd": 1.2, "time_slot": "Sunset", "category": "attraction", "desc": "Hilltop garden complex of royal golden sandstone cenotaphs facing the dunes"},
                {"title": "Kuldhara", "cost_usd": 0.6, "time_slot": "Afternoon", "category": "attraction", "desc": "Historic 13th-century abandoned village near Jaisalmer"},
                {"title": "Kalbelia", "cost_usd": 6.0, "time_slot": "Evening", "category": "leisure", "desc": "UNESCO-listed Rajasthani desert folk dance and campfire music evening"},
            ],
            recommended_accommodations=[
                {"name": "Jaisalmer Yatri Niwas & Dharamshala", "type": "Shraddhalu / Pilgrim Budget Stay", "price_per_night_usd": 7.0, "rating": 4.4, "desc": "Clean, affordable local dharamshala and guest rooms near Jaisalmer city & temples"},
                {"name": "Zostel Jaisalmer", "type": "Budget Heritage Stay", "price_per_night_usd": 12.0, "rating": 4.7, "desc": "Traditional sandstone stay with fort views and desert camp tours"},
                {"name": "Hotel Tokyo Palace Jaisalmer", "type": "Boutique Haveli Stay", "price_per_night_usd": 28.0, "rating": 4.6, "desc": "Rooftop restaurant with direct panoramic views of Jaisalmer Fort"},
                {"name": "Suryagarh Jaisalmer", "type": "5★ Desert Fortress Resort", "price_per_night_usd": 220.0, "rating": 4.9, "desc": "Iconic golden sandstone luxury fortress on the edge of the Thar Desert"},
            ],
            local_food_specialties=[
                {"item": "Rajasthani Dal Baati Churma & Ker Sangri", "cost_usd": 2.5, "meal_type": "Lunch/Dinner"},
                {"item": "Ghotua Ladoo & Makhania Lassi", "cost_usd": 1.0, "meal_type": "Sweet/Snack"},
            ],
        ),
        "Udaipur": GroundedDestination(
            name="Udaipur",
            country="India",
            region="Rajasthan",
            currency_code="INR",
            happiness_quote="Shimmering Lake Pichola sunsets, grand white marble City Palace & romantic rooftop dinners in the City of Lakes.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 12.0, "standard": 40.0, "luxury": 180.0},
                daily_food_per_person_usd={"budget": 5.0, "standard": 14.0, "luxury": 40.0},
                daily_transit_per_person_usd=3.5,
                airport_transfer_usd=10.0,
                average_activity_ticket_usd=4.0,
            ),
            best_season="September to March",
            weather_summary="☀️ 24°C Breezy lakeside sunshine",
            local_transit_tip="The old city is best explored on foot or auto-rickshaw; take the sunset boat from Rameshwar Ghat.",
            cultural_etiquette="Dress modestly at Jagdish Temple; enjoy Bagore Ki Haveli folk dance at 7 PM.",
            safety_rating="Very Safe • Peaceful lakeside vibe",
            must_visit_attractions=[
                {"title": "City Palace Udaipur", "cost_usd": 4.2, "time_slot": "Morning", "category": "attraction", "desc": "Mewar royal complex overlooking Lake Pichola"},
                {"title": "Lake Pichola Boat Ride", "cost_usd": 6.0, "time_slot": "Sunset", "category": "leisure", "desc": "Golden hour cruise past Taj Lake Palace and Jag Mandir"},
                {"title": "Jagdish Temple Udaipur", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "17th-century Indo-Aryan carved Vishnu temple"},
                {"title": "Saheliyon-ki-Bari", "cost_usd": 0.5, "time_slot": "Afternoon", "category": "leisure", "desc": "Historic marble fountain garden and lotus pools"},
            ],
            recommended_accommodations=[
                {"name": "Taj Lake Palace", "type": "5★ Iconic Lake Palace", "price_per_night_usd": 520.0, "rating": 4.9, "desc": "Floating white marble palace in the middle of Lake Pichola"},
                {"name": "Jagat Niwas Palace", "type": "Heritage Haveli", "price_per_night_usd": 58.0, "rating": 4.8, "desc": "17th-century lakefront haveli with rooftop restaurant"},
                {"name": "Zostel Udaipur", "type": "Lake-View Hostel", "price_per_night_usd": 11.0, "rating": 4.7, "desc": "Steps from Chandpole bridge with sunset terrace"},
            ],
            local_food_specialties=[
                {"item": "Mewari Dal Baati Churma", "cost_usd": 3.0, "meal_type": "Dinner"},
                {"item": "Kulhad Coffee & Rooftop Lakeside Snacks", "cost_usd": 2.0, "meal_type": "Evening"},
            ],
        ),
        "Goa": GroundedDestination(
            name="Goa",
            country="India",
            region="West India",
            currency_code="INR",
            happiness_quote="Golden Arabian Sea sunsets, heritage Portuguese lanes, spice plantations & breezy coastal seafood shacks.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 15.0, "standard": 45.0, "luxury": 170.0},
                daily_food_per_person_usd={"budget": 6.0, "standard": 16.0, "luxury": 45.0},
                daily_transit_per_person_usd=5.0,
                airport_transfer_usd=12.0,
                average_activity_ticket_usd=2.0,
            ),
            best_season="November to February",
            weather_summary="🌴 29°C Warm coastal sunshine",
            local_transit_tip="Rent a scooter (₹350–₹500/day) with license, or use GoaMiles app for transparent cab fares.",
            cultural_etiquette="Respect local village speed limits and dress appropriately when entering Old Goa churches.",
            safety_rating="Very Safe • Relaxed coastal tourism",
            must_visit_attractions=[
                {"title": "Palolem Beach", "cost_usd": 0.0, "time_slot": "Morning", "category": "leisure", "desc": "Crescent golden bay famed for calm waves and sunset views"},
                {"title": "Basilica of Bom Jesus", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "UNESCO baroque church in historic Old Goa"},
                {"title": "Fort Aguada", "cost_usd": 0.0, "time_slot": "Sunset", "category": "attraction", "desc": "17th-century Portuguese sea fort and lighthouse"},
                {"title": "Dudhsagar Falls", "cost_usd": 5.0, "time_slot": "Morning", "category": "leisure", "desc": "Four-tiered roaring jungle waterfall on the Goa border"},
            ],
            recommended_accommodations=[
                {"name": "Taj Fort Aguada Resort", "type": "5★ Beach Resort", "price_per_night_usd": 210.0, "rating": 4.8, "desc": "Cliffside cottages overlooking Sinquerim Beach"},
                {"name": "Fontainhas Heritage Stay", "type": "Boutique Latin Quarter", "price_per_night_usd": 42.0, "rating": 4.7, "desc": "Pastel-colored Portuguese villa in Panaji"},
                {"name": "The Hosteller Goa Anjuna", "type": "Social Hostel", "price_per_night_usd": 14.0, "rating": 4.6, "desc": "Poolside community stay near beach cafes"},
            ],
            local_food_specialties=[
                {"item": "Goan Fish Curry Rice & Sol Kadhi", "cost_usd": 3.5, "meal_type": "Lunch"},
                {"item": "Fresh Bebinca & Goan Poi Bread", "cost_usd": 1.8, "meal_type": "Dessert"},
            ],
        ),
        "Manali": GroundedDestination(
            name="Manali",
            country="India",
            region="Himachal Pradesh",
            currency_code="INR",
            happiness_quote="Snow-dusted Himalayan peaks, cedar-framed Hadimba Temple, Solang Valley adventures & cozy Old Manali cafes.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 12.0, "standard": 35.0, "luxury": 135.0},
                daily_food_per_person_usd={"budget": 5.0, "standard": 12.0, "luxury": 32.0},
                daily_transit_per_person_usd=5.0,
                airport_transfer_usd=18.0,
                average_activity_ticket_usd=4.0,
            ),
            best_season="March to June (Pleasant) & Dec to Feb (Snow)",
            weather_summary="⛰️ 12°C Crisp pine-scented mountain air",
            local_transit_tip="Local taxis and HRTC buses serve Solang Valley and Atal Tunnel; Old Manali is walkable.",
            cultural_etiquette="Carry warm layers year-round and avoid littering along Beas River and mountain trails.",
            safety_rating="Very Safe • Adventure hub",
            must_visit_attractions=[
                {"title": "Solang Valley", "cost_usd": 0.0, "time_slot": "Morning", "category": "leisure", "desc": "Scenic snow valley for cable cars and paragliding"},
                {"title": "Hadimba Devi Temple", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "16th-century pagoda temple set in towering deodar cedars"},
                {"title": "Old Manali", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "leisure", "desc": "Riverside wood cabins, bakeries, and acoustic music cafes"},
                {"title": "Atal Tunnel", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "World's longest high-altitude highway tunnel leading to Sissu"},
            ],
            recommended_accommodations=[
                {"name": "The Himalayan Resort & Spa", "type": "Castle Luxury", "price_per_night_usd": 145.0, "rating": 4.8, "desc": "Gothic stone resort surrounded by apple orchards"},
                {"name": "Johnson Lodge Old Manali", "type": "Boutique Chalet", "price_per_night_usd": 45.0, "rating": 4.7, "desc": "Warm wooden cabins famous for fresh Himalayan trout"},
                {"name": "Zostel Old Manali", "type": "Mountain Hostel", "price_per_night_usd": 12.0, "rating": 4.7, "desc": "Valley-view balconies and cozy fireplace lounge"},
            ],
            local_food_specialties=[
                {"item": "Himachali Siddu with Desi Ghee", "cost_usd": 1.8, "meal_type": "Snack/Lunch"},
                {"item": "Fresh Grilled River Trout", "cost_usd": 6.0, "meal_type": "Dinner"},
            ],
        ),
        "Shimla": GroundedDestination(
            name="Shimla",
            country="India",
            region="Himachal Pradesh",
            currency_code="INR",
            happiness_quote="Colonial promenade along Mall Road, panoramic views from Jakhoo Peak & charming Kalka–Shimla toy train.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 12.0, "standard": 38.0, "luxury": 145.0},
                daily_food_per_person_usd={"budget": 5.0, "standard": 12.0, "luxury": 32.0},
                daily_transit_per_person_usd=3.5,
                airport_transfer_usd=16.0,
                average_activity_ticket_usd=2.0,
            ),
            best_season="March to June & December to January",
            weather_summary="🌲 14°C Cool pine breeze",
            local_transit_tip="Mall Road and The Ridge are vehicle-free; use the Shimla Lift from Cart Road.",
            cultural_etiquette="Pre-book Kalka–Shimla UNESCO toy train tickets weeks ahead during peak season.",
            safety_rating="Very Safe • Classic family hill station",
            must_visit_attractions=[
                {"title": "The Ridge, Shimla", "cost_usd": 0.0, "time_slot": "Evening", "category": "leisure", "desc": "Iconic open mountain promenade beside Christ Church"},
                {"title": "Jakhoo Temple", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Highest peak in Shimla with ropeway and 108ft Hanuman statue"},
                {"title": "Kalka–Shimla Railway", "cost_usd": 6.0, "time_slot": "Morning", "category": "leisure", "desc": "UNESCO heritage toy train winding through 102 tunnels"},
                {"title": "Christ Church, Shimla", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Neo-Gothic 1857 hillside landmark overlooking Mall Road"},
            ],
            recommended_accommodations=[
                {"name": "Wildflower Hall (Oberoi)", "type": "5★ Alpine Resort", "price_per_night_usd": 360.0, "rating": 4.9, "desc": "Historic estate set amidst cedar forests above Shimla"},
                {"name": "Clarkes Hotel Shimla", "type": "Heritage Boutique", "price_per_night_usd": 85.0, "rating": 4.7, "desc": "Grand 1898 heritage hotel directly on Mall Road"},
                {"name": "The Hosteller Shimla", "type": "Budget Stay", "price_per_night_usd": 12.0, "rating": 4.6, "desc": "Cozy mountain-view rooms walkable to The Ridge"},
            ],
            local_food_specialties=[
                {"item": "Himachali Dham & Babru", "cost_usd": 2.2, "meal_type": "Lunch"},
                {"item": "Mall Road Bakery Softies & Momos", "cost_usd": 1.2, "meal_type": "Snack"},
            ],
        ),
        "Kyoto": GroundedDestination(
            name="Kyoto",
            country="Japan",
            region="Kansai",
            currency_code="JPY",
            happiness_quote="Walk beneath vermilion Fushimi Inari torii gates, serene Arashiyama bamboo groves & glowing Gion lantern lanes.",
            cost_profile=CostProfile(
                tier="high",
                hotel_per_night_usd={"budget": 38.0, "standard": 120.0, "luxury": 360.0},
                daily_food_per_person_usd={"budget": 18.0, "standard": 45.0, "luxury": 130.0},
                daily_transit_per_person_usd=7.0,
                airport_transfer_usd=24.0,
                average_activity_ticket_usd=10.0,
            ),
            best_season="March–May & October–November",
            weather_summary="🍁 17°C Mild & crisp temple air",
            local_transit_tip="Use an ICOCA card for Kyoto buses and subways; arrive before 7:30 AM at Fushimi Inari and Arashiyama.",
            cultural_etiquette="Avoid photographing geiko/maiko in private Gion alleys; speak softly inside temple grounds.",
            safety_rating="Exceptionally Safe",
            must_visit_attractions=[
                {"title": "Fushimi Inari-taisha", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Thousands of vermilion torii gates winding up Mount Inari"},
                {"title": "Kinkaku-ji", "cost_usd": 3.5, "time_slot": "Morning", "category": "attraction", "desc": "Iconic Golden Pavilion reflecting on Kyoko-chi pond"},
                {"title": "Arashiyama Bamboo Grove", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "leisure", "desc": "Towering emerald bamboo path beside Togetsukyo Bridge"},
                {"title": "Kiyomizu-dera", "cost_usd": 3.5, "time_slot": "Sunset", "category": "attraction", "desc": "Wooden hillside temple overlooking historic Higashiyama"},
            ],
            recommended_accommodations=[
                {"name": "Sowaka Kyoto", "type": "Luxury Machiya Ryokan", "price_per_night_usd": 340.0, "rating": 4.9, "desc": "Restored 100-year-old sukiya-style inn in Gion"},
                {"name": "The Pocket Hotel Kyoto Shijo", "type": "Smart Boutique", "price_per_night_usd": 78.0, "rating": 4.6, "desc": "Clean modern stay steps from Nishiki Market"},
            ],
            local_food_specialties=[
                {"item": "Nishiki Market Matcha & Tamagoyaki", "cost_usd": 8.0, "meal_type": "Snack"},
                {"item": "Traditional Obanzai Bento Lunch", "cost_usd": 14.0, "meal_type": "Lunch"},
            ],
        ),
        "London": GroundedDestination(
            name="London",
            country="United Kingdom",
            region="Greater London",
            currency_code="GBP",
            happiness_quote="Explore royal Westminster landmarks, world-class free museums, scenic Thames walks & lively Borough Market.",
            cost_profile=CostProfile(
                tier="high",
                hotel_per_night_usd={"budget": 48.0, "standard": 145.0, "luxury": 420.0},
                daily_food_per_person_usd={"budget": 22.0, "standard": 55.0, "luxury": 145.0},
                daily_transit_per_person_usd=11.0,
                airport_transfer_usd=22.0,
                average_activity_ticket_usd=20.0,
            ),
            best_season="May to September",
            weather_summary="⛅ 17°C Mild with occasional breeze",
            local_transit_tip="Tap any contactless card or Oyster card on the Tube and buses for automatic daily fare capping.",
            cultural_etiquette="Stand on the right side of Underground escalators; national museums are free to enter.",
            safety_rating="Safe • Well-connected urban transit",
            must_visit_attractions=[
                {"title": "Tower Bridge", "cost_usd": 0.0, "time_slot": "Morning", "category": "attraction", "desc": "Iconic Victorian bascule bridge spanning the River Thames"},
                {"title": "British Museum", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "attraction", "desc": "World history treasures including the Rosetta Stone (Free)"},
                {"title": "Big Ben & Palace of Westminster", "cost_usd": 0.0, "time_slot": "Sunset", "category": "attraction", "desc": "Iconic Gothic Parliament skyline on the Thames"},
                {"title": "Borough Market", "cost_usd": 12.0, "time_slot": "Afternoon", "category": "dining", "desc": "Historic artisan food market near London Bridge"},
            ],
            recommended_accommodations=[
                {"name": "The Savoy London", "type": "5★ Historic Luxury", "price_per_night_usd": 520.0, "rating": 4.9, "desc": "Iconic Thames-side hotel steps from Covent Garden"},
                {"name": "citizenM Tower of London", "type": "Modern Boutique", "price_per_night_usd": 148.0, "rating": 4.7, "desc": "Rooftop bar overlooking the Tower of London"},
            ],
            local_food_specialties=[
                {"item": "Classic Fish & Chips", "cost_usd": 15.0, "meal_type": "Lunch"},
                {"item": "Borough Market Artisan Pastries", "cost_usd": 8.0, "meal_type": "Snack"},
            ],
        ),
        "Bangkok": GroundedDestination(
            name="Bangkok",
            country="Thailand",
            region="Central Thailand",
            currency_code="THB",
            happiness_quote="Glittering golden spires of Wat Phra Kaew, twilight Chao Phraya river boats & world-famous street food.",
            cost_profile=CostProfile(
                tier="budget",
                hotel_per_night_usd={"budget": 14.0, "standard": 45.0, "luxury": 165.0},
                daily_food_per_person_usd={"budget": 7.0, "standard": 18.0, "luxury": 55.0},
                daily_transit_per_person_usd=4.0,
                airport_transfer_usd=12.0,
                average_activity_ticket_usd=12.0,
            ),
            best_season="November to February",
            weather_summary="🌴 30°C Warm tropical sunshine",
            local_transit_tip="Beat traffic using BTS Skytrain, MRT, and Chao Phraya Express boats (~16 THB).",
            cultural_etiquette="Cover shoulders and knees when entering the Grand Palace and Buddhist temples.",
            safety_rating="Safe • Lively day and night",
            must_visit_attractions=[
                {"title": "Grand Palace, Bangkok", "cost_usd": 14.0, "time_slot": "Morning", "category": "attraction", "desc": "Opulent royal complex housing the Emerald Buddha"},
                {"title": "Wat Arun", "cost_usd": 6.0, "time_slot": "Sunset", "category": "attraction", "desc": "Riverside Temple of Dawn sparkling at twilight"},
                {"title": "Chatuchak Weekend Market", "cost_usd": 0.0, "time_slot": "Afternoon", "category": "leisure", "desc": "Sprawling maze of crafts, vintage fashion, and street eats"},
                {"title": "Wat Pho", "cost_usd": 8.0, "time_slot": "Morning", "category": "attraction", "desc": "Home of the giant 46m reclining golden Buddha"},
            ],
            recommended_accommodations=[
                {"name": "Mandarin Oriental Bangkok", "type": "5★ Riverside Legend", "price_per_night_usd": 420.0, "rating": 4.9, "desc": "Historic sanctuary directly on the Chao Phraya River"},
                {"name": "Sala Rattanakosin", "type": "Boutique River View", "price_per_night_usd": 110.0, "rating": 4.8, "desc": "Unbeatable sunset views facing Wat Arun"},
            ],
            local_food_specialties=[
                {"item": "Pad Thai & Mango Sticky Rice", "cost_usd": 3.0, "meal_type": "Street Food"},
                {"item": "Tom Yum Goong Soup", "cost_usd": 4.5, "meal_type": "Dinner"},
            ],
        ),
        "Zurich": GroundedDestination(
            name="Zurich",
            country="Switzerland",
            region="Canton of Zurich",
            currency_code="CHF",
            happiness_quote="Crystal alpine waters of Lake Zurich, medieval Altstadt lanes & Swiss chocolate overlooking the Alps.",
            cost_profile=CostProfile(
                tier="high",
                hotel_per_night_usd={"budget": 75.0, "standard": 195.0, "luxury": 490.0},
                daily_food_per_person_usd={"budget": 28.0, "standard": 68.0, "luxury": 160.0},
                daily_transit_per_person_usd=12.0,
                airport_transfer_usd=10.0,
                average_activity_ticket_usd=18.0,
            ),
            best_season="May to September & December",
            weather_summary="⛰️ 16°C Crisp alpine lake air",
            local_transit_tip="Zürich Card covers trams, lake boats, and Uetliberg train plus free museum entries.",
            cultural_etiquette="Public fountain water across Zurich is pure alpine drinking water.",
            safety_rating="One of the world's safest cities",
            must_visit_attractions=[
                {"title": "Lake Zurich", "cost_usd": 5.0, "time_slot": "Morning", "category": "leisure", "desc": "Scenic promenade and boat cruise facing snow-capped Alps"},
                {"title": "Grossmünster", "cost_usd": 6.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Twin-towered Romanesque cathedral overlooking the Limmat"},
                {"title": "Uetliberg", "cost_usd": 10.0, "time_slot": "Sunset", "category": "leisure", "desc": "Local mountain peak with panoramic city and Alps vista"},
                {"title": "Lindt Home of Chocolate", "cost_usd": 18.0, "time_slot": "Afternoon", "category": "attraction", "desc": "Interactive chocolate museum with giant fountain"},
            ],
            recommended_accommodations=[
                {"name": "Baur au Lac", "type": "5★ Lakefront Palace", "price_per_night_usd": 590.0, "rating": 4.9, "desc": "Private lakeside park in the heart of Zurich"},
                {"name": "25hours Hotel Langstrasse", "type": "Boutique Design", "price_per_night_usd": 185.0, "rating": 4.7, "desc": "Playful central hotel close to Zurich HB station"},
            ],
            local_food_specialties=[
                {"item": "Zürcher Geschnetzeltes & Rösti", "cost_usd": 32.0, "meal_type": "Dinner"},
                {"item": "Swiss Artisan Chocolate & Luxemburgerli", "cost_usd": 9.0, "meal_type": "Snack"},
            ],
        ),
    }

    @classmethod
    def get_grounded_or_inferred(cls, destination: str) -> GroundedDestination:
        """
        Retrieves grounded data for indexed cities or dynamically synthesizes
        an accurate economic cost profile for ANY world location.
        """
        dest_clean = destination.strip().title()
        
        # Check direct match
        for k, v in cls.DESTINATION_KB.items():
            if k.lower() == dest_clean.lower():
                return v

        # Check partial word boundary match
        for k, v in cls.DESTINATION_KB.items():
            if re.search(rf"\b{re.escape(k.lower())}\b", dest_clean.lower()):
                return v

        # Dynamic Regional Cost Inference for any other city
        return cls._synthesize_destination_profile(dest_clean)

    @classmethod
    def _synthesize_destination_profile(cls, dest: str) -> GroundedDestination:
        """
        Synthesizes an intelligent, location-calibrated cost profile for unindexed cities.
        """
        dl = dest.lower()

        # High cost regions (Switzerland, Scandinavia, UK, USA, Japan, Australia, Singapore)
        if any(w in dl for w in ["switzerland", "zurich", "geneva", "norway", "oslo", "iceland", "reykjavik", "london", "new york", "nyc", "san francisco", "los angeles", "sydney", "singapore", "boston", "seattle"]):
            tier = "high"
            curr = "USD"
            h_budget, h_std, h_lux = 40.0, 130.0, 380.0
            f_budget, f_std, f_lux = 25.0, 55.0, 140.0
            transit = 9.0
            transfer = 25.0
            ticket = 22.0
            best_season = "May to September"

        # Ultra Budget / Pilgrimage regions (India, Nepal, Sri Lanka, Southeast Asia budget, Egypt)
        elif any(w in dl for w in ["india", "nepal", "delhi", "mumbai", "jaipur", "udaipur", "goa", "kerala", "ayodhya", "tirupati", "puri", "haridwar", "shirdi", "mathura", "kedarnath", "kathmandu", "cairo", "vietnam", "hanoi", "bangkok", "phuket", "patna", "lucknow", "shimla", "manali"]):
            tier = "ultra_budget"
            curr = "INR" if any(w in dl for w in ["india", "delhi", "mumbai", "jaipur", "udaipur", "goa", "kerala", "ayodhya", "tirupati", "puri", "haridwar", "shirdi", "mathura", "kedarnath", "patna", "lucknow", "shimla", "manali"]) else "USD"
            h_budget, h_std, h_lux = 10.0, 30.0, 110.0
            f_budget, f_std, f_lux = 5.0, 12.0, 35.0
            transit = 3.5
            transfer = 10.0
            ticket = 3.0
            best_season = "October to March"

        # Value / Mid-tier European & Latin American destinations (Spain, Portugal, Czech, Poland, Mexico, Brazil)
        elif any(w in dl for w in ["lisbon", "porto", "barcelona", "madrid", "berlin", "prague", "vienna", "budapest", "athens", "istanbul", "mexico", "cancun", "rio", "brazil", "buenos aires", "bali"]):
            tier = "moderate"
            curr = "EUR" if any(w in dl for w in ["lisbon", "porto", "barcelona", "madrid", "berlin", "prague", "vienna", "athens"]) else "USD"
            h_budget, h_std, h_lux = 25.0, 75.0, 220.0
            f_budget, f_std, f_lux = 15.0, 35.0, 90.0
            transit = 6.0
            transfer = 18.0
            ticket = 12.0
            best_season = "April to October"

        else:
            # Default Global Standard Profile
            tier = "moderate"
            curr = "USD"
            h_budget, h_std, h_lux = 25.0, 80.0, 240.0
            f_budget, f_std, f_lux = 16.0, 38.0, 95.0
            transit = 6.5
            transfer = 20.0
            ticket = 14.0
            best_season = "Spring and Autumn"

        cost_profile = CostProfile(
            tier=tier,
            hotel_per_night_usd={"budget": h_budget, "standard": h_std, "luxury": h_lux},
            daily_food_per_person_usd={"budget": f_budget, "standard": f_std, "luxury": f_lux},
            daily_transit_per_person_usd=transit,
            airport_transfer_usd=transfer,
            average_activity_ticket_usd=ticket,
        )

        return GroundedDestination(
            name=dest,
            country="Global",
            region="International",
            currency_code=curr,
            happiness_quote=f"Explore the vibrant sights, cultural highlights, authentic dining, and cozy accommodations in {dest}.",
            cost_profile=cost_profile,
            best_season=best_season,
            weather_summary="☀️ 22°C Pleasant & clear conditions",
            local_transit_tip=f"Utilize official city transit passes or licensed ride-hailing apps in {dest}.",
            cultural_etiquette=f"Respect local customs and check opening hours for historic attractions in {dest}.",
            must_visit_attractions=[
                {"title": f"Historic Central Landmark of {dest}", "cost_usd": ticket, "time_slot": "Morning", "category": "attraction", "desc": f"Iconic heritage sight and orientation walk in central {dest}"},
                {"title": f"{dest} Culinary Food Hall & Market", "cost_usd": round(f_std * 0.4, 2), "time_slot": "Afternoon", "category": "dining", "desc": f"Taste authentic local recipes and artisan specialties"},
                {"title": f"Scenic Panoramic Sunset Viewpoint", "cost_usd": 0.0, "time_slot": "Evening", "category": "leisure", "desc": f"Golden hour viewpoint overlooking {dest}"},
            ],
            recommended_accommodations=[
                {"name": f"Boutique Central Stay in {dest}", "type": "Comfort 3-4★ Hotel", "price_per_night_usd": h_std, "rating": 4.8, "desc": f"Modern amenities with walkable access to top landmarks"},
                {"name": f"Cozy Traveler Guesthouse / Hostel", "type": "Budget Friendly", "price_per_night_usd": h_budget, "rating": 4.6, "desc": f"Clean rooms with transit access"},
                {"name": f"The Grand {dest} Luxury Resort", "type": "5★ Luxury", "price_per_night_usd": h_lux, "rating": 4.9, "desc": f"Premium spa, dining, and scenic views"},
            ],
            local_food_specialties=[
                {"item": f"Traditional {dest} Morning Breakfast Special", "cost_usd": round(f_std * 0.25, 2), "meal_type": "Breakfast"},
                {"item": f"Regional Specialty Lunch", "cost_usd": round(f_std * 0.45, 2), "meal_type": "Lunch"},
            ],
        )

    @classmethod
    def calculate_grounded_pricing(
        cls,
        destination: str,
        duration_days: int = 3,
        traveler_count: int = 1,
        target_currency: str = "USD",
        travel_style: str = "balanced",
    ) -> Dict[str, Any]:
        """
        Calculates exact grounded pricing broken down into Stay, Traveling Fee, Food, Activities.
        """
        grounded = cls.get_grounded_or_inferred(destination)
        cp = grounded.cost_profile

        # Select style multiplier
        style_key = "budget" if travel_style in ["budget", "relaxed"] else "luxury" if travel_style in ["luxury", "fast_paced"] else "standard"

        hotel_night_usd = cp.hotel_per_night_usd.get(style_key, cp.hotel_per_night_usd["standard"])
        daily_food_usd = cp.daily_food_per_person_usd.get(style_key, cp.daily_food_per_person_usd["standard"])
        daily_transit_usd = cp.daily_transit_per_person_usd
        airport_transfer_usd = cp.airport_transfer_usd
        activity_daily_usd = cp.average_activity_ticket_usd * 1.5

        # Raw USD calculations
        total_nights = max(1, duration_days - 1) if duration_days > 1 else 1
        rooms_needed = max(1, (traveler_count + 1) // 2)

        accommodation_total_usd = hotel_night_usd * total_nights * rooms_needed
        traveling_fee_usd = (daily_transit_usd * duration_days * traveler_count) + (airport_transfer_usd * 2)
        food_total_usd = daily_food_usd * duration_days * traveler_count
        activities_total_usd = activity_daily_usd * duration_days * traveler_count
        emergency_buffer_usd = round((accommodation_total_usd + traveling_fee_usd + food_total_usd + activities_total_usd) * 0.05, 2)

        total_trip_usd = round(accommodation_total_usd + traveling_fee_usd + food_total_usd + activities_total_usd + emergency_buffer_usd, 2)

        # Convert to target currency
        rate = EXCHANGE_RATES.get(target_currency.upper(), 1.0)

        def to_curr(val_usd: float) -> float:
            return round(val_usd * rate, 2)

        def _tier_total_usd(tier_key: str) -> float:
            h_usd = cp.hotel_per_night_usd.get(tier_key, cp.hotel_per_night_usd["standard"]) * total_nights * rooms_needed
            t_usd = (daily_transit_usd * duration_days * traveler_count) + (airport_transfer_usd * 2)
            f_usd = cp.daily_food_per_person_usd.get(tier_key, cp.daily_food_per_person_usd["standard"]) * duration_days * traveler_count
            a_usd = activity_daily_usd * duration_days * traveler_count
            subtotal = h_usd + t_usd + f_usd + a_usd
            return round(subtotal * 1.05, 2)

        return {
            "destination": grounded.name,
            "tier": cp.tier,
            "currency": target_currency.upper(),
            "exchange_rate_from_usd": rate,
            "travel_style": travel_style,
            "duration_days": duration_days,
            "traveler_count": traveler_count,
            "breakdown": {
                "accommodation": to_curr(accommodation_total_usd),
                "flights_and_transit": to_curr(traveling_fee_usd),
                "dining_and_food": to_curr(food_total_usd),
                "activities_and_tickets": to_curr(activities_total_usd),
                "emergency_buffer": to_curr(emergency_buffer_usd),
                "total": to_curr(total_trip_usd),
            },
            "daily_per_person": {
                "hotel_night": to_curr(hotel_night_usd),
                "food_daily": to_curr(daily_food_usd),
                "transit_daily": to_curr(daily_transit_usd),
            },
            "rapido_transit_rates": {
                "rapido_bike_per_trip": to_curr(0.35),   # approx ₹25 - ₹35
                "rapido_auto_per_trip": to_curr(0.70),   # approx ₹50 - ₹65
                "rapido_cab_per_trip": to_curr(2.20),    # approx ₹160 - ₹200
                "shared_e_rickshaw": to_curr(0.20),      # approx ₹15 - ₹20
            },
            "tiers_overview": {
                "budget_total": to_curr(_tier_total_usd("budget")),
                "standard_total": to_curr(_tier_total_usd("standard")),
                "luxury_total": to_curr(_tier_total_usd("luxury")),
            },
            "grounded_intel": {
                "best_season": grounded.best_season,
                "weather_summary": grounded.weather_summary,
                "local_transit_tip": grounded.local_transit_tip,
                "cultural_etiquette": grounded.cultural_etiquette,
                "safety_rating": grounded.safety_rating,
                "happiness_quote": grounded.happiness_quote,
            },
        }

    @classmethod
    def rag_search(cls, query: str, currency: str = "USD") -> Dict[str, Any]:
        """
        RAG Knowledge Retrieval query method.
        Matches keywords, extracts destination entities, and returns structured grounded context.
        """
        grounded = cls.get_grounded_or_inferred(query)
        pricing = cls.calculate_grounded_pricing(
            destination=grounded.name,
            duration_days=3,
            traveler_count=1,
            target_currency=currency,
        )

        return {
            "query": query,
            "destination": grounded.name,
            "country": grounded.country,
            "region": grounded.region,
            "cost_tier": grounded.cost_profile.tier,
            "pricing_summary": pricing,
            "attractions": grounded.must_visit_attractions,
            "hotels": grounded.recommended_accommodations,
            "food_specialties": grounded.local_food_specialties,
            "free_or_langar": grounded.free_or_langar_offerings,
            "best_season": grounded.best_season,
            "transit_guide": grounded.local_transit_tip,
            "cultural_etiquette": grounded.cultural_etiquette,
        }
