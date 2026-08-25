import React, { useState } from "react";
import { Sparkles, Hotel, Plane, MapPin, Heart, Compass, Star, DollarSign, Utensils, Smile, Check, ShieldCheck } from "lucide-react";
import { Badge } from "../common/Badge";

interface DestinationHighlightsWidgetProps {
  destination: string;
  currency: string;
  totalDays: number;
  totalBudget: number;
}

const DESTINATION_DATA: Record<string, {
  happinessQuote: string;
  langarDetails?: { title: string; timing: string; menu: string; cost: string; location: string };
  mustVisitPlaces: { name: string; tag: string; joyReason: string; cost: number; time: string; image?: string }[];
  hotels: { name: string; type: string; rating: number; pricePerNight: number; highlights: string }[];
  travelOptions: { mode: string; detail: string; estCost: number }[];
}> = {
  Varanasi: {
    happinessQuote: "Feel divine peace with Ganga Aarti, sacred darshan at Kashi Vishwanath, and holy Annapurna Langar.",
    langarDetails: {
      title: "Shri Annapurna Mandir Free Mahaprasad (Annakshetra)",
      timing: "11:00 AM – 03:00 PM Daily",
      menu: "Puri/Roti, Dal, Seasonal Sabzi, Kheer & Prasad (100% Free for all devotees)",
      cost: "Free / Voluntary Donation (Seva)",
      location: "Next to Kashi Vishwanath Corridor, Varanasi",
    },
    mustVisitPlaces: [
      { name: "Shri Kashi Vishwanath Golden Temple", tag: "Sacred Jyotirlinga", joyReason: "Spiritual bliss, golden spire darshan & newly built grand Ganga corridor", cost: 0, time: "Morning" },
      { name: "Dashashwamedh Ghat Grand Ganga Aarti", tag: "Divine Light Show", joyReason: "Mesmerizing multi-tiered brass lamp chants on holy river Ganga", cost: 100, time: "Sunset" },
      { name: "Subah-e-Banaras Sunrise Boat Ride", tag: "Serene & Peaceful", joyReason: "Peaceful morning rowing boat witness to holy temple bells and morning sun", cost: 200, time: "Morning" },
      { name: "Sarnath Dhamek Stupa & Buddha Deer Park", tag: "Ancient Heritage", joyReason: "Sacred tranquil grounds where Lord Buddha gave first sermon", cost: 50, time: "Afternoon" },
      { name: "Assi Ghat Evening Classical Music & Yoga", tag: "Soulful Vibe", joyReason: "Soul-soothing sitar concerts, earthen chai cups and riverside breezes", cost: 0, time: "Evening" },
    ],
    hotels: [
      { name: "Kashi Vishwanath Trust Dharamshala", type: "Pilgrim Trust Stay", rating: 4.8, pricePerNight: 500, highlights: "Clean, air-conditioned rooms 2 mins from Temple corridor" },
      { name: "BrijRama Palace Heritage Hotel", type: "Royal Heritage", rating: 4.9, pricePerNight: 9500, highlights: "Direct boat check-in on Darbhanga Ghat with live morning flute" },
      { name: "Assi Ghat Ganga View Ashram Stay", type: "Spiritual & Affordable", rating: 4.7, pricePerNight: 800, highlights: "Riverside yoga terrace, satvik meals & quiet atmosphere" },
    ],
    travelOptions: [
      { mode: "Varanasi E-Rickshaw Day Pass", detail: "Eco-friendly easy ride across Godowlia, Ghats & Chowk", estCost: 300 },
      { mode: "Varanasi Cantt. / Airport AC Taxi", detail: "Direct 35-min transfer from Lal Bahadur Shastri Airport", estCost: 700 },
    ],
  },
  Amritsar: {
    happinessQuote: "Immerse in divine tranquility at the Golden Temple and experience the unconditional love of 24/7 Guru Ka Langar.",
    langarDetails: {
      title: "Guru Ka Langar - Sri Harmandir Sahib",
      timing: "Open 24 Hours / 7 Days a Week",
      menu: "Fresh hot Rotis, rich Dal, Kheer/Halwa, Rice & Sabzi (World's largest free community kitchen, 100,000+ meals daily)",
      cost: "100% Free for Everyone without distinction",
      location: "Inside Golden Temple Complex, Amritsar",
    },
    mustVisitPlaces: [
      { name: "Sri Harmandir Sahib (Golden Temple)", tag: "Supreme Peace", joyReason: "Divine Gurbani kirtan, shimmering gold reflections in holy Amrit Sarovar", cost: 0, time: "Morning & Night" },
      { name: "Guru Ka Langar Seva Hall", tag: "Selfless Love", joyReason: "Experience heartfelt community cooking, rolling rotis & serving together", cost: 0, time: "Afternoon" },
      { name: "Jallianwala Bagh Memorial", tag: "Historic Tribute", joyReason: "Solemn homage to India's freedom martyrs in landscaped memorial park", cost: 0, time: "Morning" },
      { name: "Wagah Border Beating Retreat Ceremony", tag: "Patriotic Energy", joyReason: "Electrifying parade, marching bands and thunderous patriotic cheers", cost: 0, time: "Sunset" },
      { name: "Durgiana Temple (Silver Temple)", tag: "Sacred Temple", joyReason: "Beautiful temple set in the middle of sacred holy lake with silver doors", cost: 0, time: "Afternoon" },
    ],
    hotels: [
      { name: "Sri Guru Ramdas Niwas (Sarai)", type: "Temple Trust Stay", rating: 4.9, pricePerNight: 300, highlights: "Authentic pilgrim sarai inside Golden Temple campus" },
      { name: "Hyatt Regency Amritsar", type: "Luxury Comfort", rating: 4.8, pricePerNight: 4500, highlights: "Spa, swimming pool & free shuttle to Golden Temple" },
      { name: "Heritage Walk Boutique Hotel", type: "Central & Walkable", rating: 4.7, pricePerNight: 1200, highlights: "Direct walking access to Golden Temple pedestrian street" },
    ],
    travelOptions: [
      { mode: "Hop-On Hop-Off Amritsar Tour Bus", detail: "AC double-decker bus covering Golden Temple, Durgiana & Wagah", estCost: 350 },
      { mode: "Sri Guru Ram Dass Jee Airport Cab", detail: "Direct 20-min transfer to Golden Temple heritage walk", estCost: 500 },
    ],
  },
  Ayodhya: {
    happinessQuote: "Seek divine blessings of Shri Ram Lalla at Ram Janmabhoomi, witness Sarayu Aarti and relish blessed Ram Rasoi.",
    langarDetails: {
      title: "Shri Ram Rasoi & Amrit Mahaprasad",
      timing: "11:30 AM – 03:30 PM Daily",
      menu: "Traditional North Indian satvik thali: Roti, Dal, Seasonal Sabzi, Rice & Sweet Kheer",
      cost: "Free of cost for visiting devotees",
      location: "Near Ram Janmabhoomi Mandir Gate, Ayodhya",
    },
    mustVisitPlaces: [
      { name: "Grand Shri Ram Janmabhoomi Mandir", tag: "Sacred Darshan", joyReason: "Magnificent Nagara-style pink stone temple and darshan of Ram Lalla", cost: 0, time: "Morning" },
      { name: "Hanuman Garhi Temple Fortress", tag: "Protector Deity", joyReason: "Climb 76 holy steps for blessings of Lord Hanuman overlooking the city", cost: 0, time: "Morning" },
      { name: "Sarayu River Ghat Sunset Aarti", tag: "Divine River", joyReason: "Evening prayer with thousands of glowing diyas on Ram Ki Paidi", cost: 0, time: "Sunset" },
      { name: "Kanak Bhawan Golden Palace", tag: "Royal Splendor", joyReason: "Ornate palace gifted to Sita Ji with soothing afternoon bhajans", cost: 0, time: "Afternoon" },
      { name: "Guptar Ghat & Surya Kund Light Show", tag: "Heritage Park", joyReason: "Illuminated laser fountain show depicting Ramayana lore", cost: 0, time: "Evening" },
    ],
    hotels: [
      { name: "Ayodhya Teerth Kshetra Dharamshala", type: "Pilgrim Stay", rating: 4.8, pricePerNight: 600, highlights: "Modern pilgrim complex managed by temple trust" },
      { name: "The Ramayana Heritage Hotel", type: "Luxury Pilgrim", rating: 4.8, pricePerNight: 4200, highlights: "Traditional courtyard architecture with pure satvik dining" },
      { name: "Sarayu Riverside Cottage", type: "Scenic River Stay", rating: 4.6, pricePerNight: 1100, highlights: "Morning sunrise views of holy Sarayu river" },
    ],
    travelOptions: [
      { mode: "Ayodhya E-Cart / Rickshaw Pass", detail: "Convenient zero-emission transfer between all major temples", estCost: 200 },
      { mode: "Ayodhya Dham Railway / Airport Taxi", detail: "Direct 15-min transfer to temple gates", estCost: 400 },
    ],
  },
  Tirupati: {
    happinessQuote: "Feel ultimate grace atop the Seven Hills with Lord Balaji darshan, holy laddu prasad, and Tarigonda Annadanam.",
    langarDetails: {
      title: "Tarigonda Vengamamba Nitya Annadanam",
      timing: "09:00 AM – 11:00 PM Continuously",
      menu: "Unlimited hot Sambar Rice, Sweet Pongal, Rasam, Buttermilk & Curry on plantain leaf (100,000+ meals daily)",
      cost: "100% Free for all devotees (TTD Trust)",
      location: "Near Venkateswara Temple, Tirumala",
    },
    mustVisitPlaces: [
      { name: "Sri Venkateswara Swamy (Balaji) Temple", tag: "Holy Tirumala", joyReason: "Soul-stirring darshan of Lord of Seven Hills and collecting Tirupati Laddu", cost: 300, time: "Morning" },
      { name: "Sri Padmavathi Ammavari Temple", tag: "Goddess of Wealth", joyReason: "Divine darshan of Goddess Padmavathi in pure silk and gold alankaram", cost: 50, time: "Afternoon" },
      { name: "Kapila Theertham Mountain Waterfall", tag: "Shiva Waterfall", joyReason: "Scenic ancient Shiva temple built at the foot of mountain spring cascades", cost: 0, time: "Evening" },
      { name: "Silathoranam Natural Stone Arch", tag: "Geological Wonder", joyReason: "Pre-historic 2.5-billion-year-old natural stone arch in tranquil gardens", cost: 0, time: "Morning" },
    ],
    hotels: [
      { name: "TTD Srinivasam / Madhavam Complex", type: "TTD Trust Stay", rating: 4.9, pricePerNight: 400, highlights: "Spacious AC rooms directly managed by Tirumala Tirupati Devasthanams" },
      { name: "Fortune Select Grand Ridge", type: "Luxury Stay", rating: 4.8, pricePerNight: 3800, highlights: "Panoramic view of Tirumala hills & pure vegetarian restaurant" },
      { name: "Bhimas Deluxe Heritage Hotel", type: "Traditional Stay", rating: 4.7, pricePerNight: 1200, highlights: "Famous for authentic South Indian filter coffee & thalis" },
    ],
    travelOptions: [
      { mode: "TTD Free Electric Bus & Ghat Road Bus", detail: "Scenic 45-min ride up the Seven Hills with hairpin views", estCost: 90 },
      { mode: "Tirupati Airport / Station Taxi", detail: "Direct 25-min transfer from Renigunta", estCost: 500 },
    ],
  },
  Puri: {
    happinessQuote: "Receive eternal blessings of Lord Jagannath, enjoy 56 Bhog Mahaprasad at Ananda Bazar, and relax on golden shores.",
    langarDetails: {
      title: "Ananda Bazar - 56 Bhog Mahaprasad",
      timing: "12:30 PM – 04:00 PM Daily",
      menu: "Sacred earthen pot cooked food: Kanika (Sweet Rice), Dalma (Lentil Veg), Saaga, Kheeri & Khaja",
      cost: "Sacred Prasad at nominal cost (~₹80-₹150)",
      location: "Inside Jagannath Temple Complex, Puri",
    },
    mustVisitPlaces: [
      { name: "Shree Jagannath Temple & Patitapavana", tag: "Chardham Shrine", joyReason: "12th-century Kalinga marvel, mysterious non-directional flag & sacred darshan", cost: 0, time: "Morning" },
      { name: "Ananda Bazar Sacred Food Court", tag: "World's Largest Food Market", joyReason: "Partaking in blessed 56 Bhog Mahaprasad cooked in stacked clay pots", cost: 100, time: "Afternoon" },
      { name: "Puri Golden Beach (Blue Flag Certified)", tag: "Coastal Peace", joyReason: "Clean golden sands, morning surf & famous sand art by Sudarsan Pattnaik", cost: 20, time: "Sunset" },
      { name: "Gundicha Temple Garden Sanctuary", tag: "Garden Temple", joyReason: "Lush holy temple where Lord Jagannath stays during Rath Yatra", cost: 0, time: "Evening" },
    ],
    hotels: [
      { name: "Nilachal Bhakt Nivas (Temple Trust)", type: "Pilgrim Rest Stay", rating: 4.8, pricePerNight: 600, highlights: "Clean AC rooms managed by Shree Jagannath Temple Administration" },
      { name: "Mayfair Waves Beach Resort", type: "Luxury Sea View", rating: 4.9, pricePerNight: 6500, highlights: "Private beach access, spa & sea-facing balconies" },
      { name: "Puri Sea View Pilgrim Hotel", type: "Affordable Stay", rating: 4.6, pricePerNight: 900, highlights: "5 mins from Temple and 2 mins from beach" },
    ],
    travelOptions: [
      { mode: "Puri Auto-Rickshaw Day Tour", detail: "Covers Jagannath Temple, Gundicha, Lokanath & Beach", estCost: 400 },
      { mode: "Bhubaneswar Airport to Puri AC Cab", detail: "Scenic 60-min highway drive via Pipili applique village", estCost: 1200 },
    ],
  },
  Tokyo: {
    happinessQuote: "Feel pure wonder under neon skylines, historic serene shrines, and unforgettable ramen alleys.",
    mustVisitPlaces: [
      { name: "Senso-ji Temple & Nakamise Street", tag: "Serene & Historic", joyReason: "Incense rituals, ancient architecture & warm melonpan sweets", cost: 10, time: "Morning" },
      { name: "Shibuya Sky & Scramble Crossing", tag: "Panoramic Wow-Factor", joyReason: "360° open-air skyline view over Tokyo & Mount Fuji", cost: 20, time: "Sunset" },
      { name: "teamLab Borderless Digital Forest", tag: "Magical Light Art", joyReason: "Immersive sensory projection room & floating tea house", cost: 35, time: "Afternoon" },
      { name: "Omoide Yokocho Food Alley", tag: "Joyful Night Market", joyReason: "Sizzling yakitori skewers, lantern-lit cozy dining & craft drinks", cost: 25, time: "Evening" },
    ],
    hotels: [
      { name: "Shinjuku Granbell Boutique Hotel", type: "Central & Lively", rating: 4.8, pricePerNight: 120, highlights: "Rooftop terrace bar & walkable to Shibuya/Shinjuku" },
      { name: "Asakusa Traditional Ryokan Retreat", type: "Authentic & Peaceful", rating: 4.9, pricePerNight: 95, highlights: "Tatami mats, hot onsen bath & matcha tea morning" },
    ],
    travelOptions: [
      { mode: "Tokyo Subway 72h Metro Pass", detail: "Unlimited high-speed transit across all 13 subway lines", estCost: 15 },
    ],
  },
  Paris: {
    happinessQuote: "Experience timeless elegance, warm fresh patisseries, Seine river breezes, and world-class art.",
    mustVisitPlaces: [
      { name: "The Louvre & Tuileries Garden", tag: "World Heritage Art", joyReason: "Mona Lisa, Winged Victory & strolling through palace gardens", cost: 22, time: "Morning" },
      { name: "Eiffel Tower & Seine Sunset Cruise", tag: "Iconic & Magical", joyReason: "Watch the sparkling lights of Eiffel Tower from an evening river boat", cost: 25, time: "Sunset" },
      { name: "Montmartre & Sacré-Cœur Basilica", tag: "Bohemian Joy", joyReason: "Panoramic hill views, street painters & cute outdoor cafes", cost: 0, time: "Afternoon" },
    ],
    hotels: [
      { name: "Hotel Le Marais Boutique", type: "Charming & Central", rating: 4.8, pricePerNight: 140, highlights: "Balcony views, courtyard breakfast & cobblestone street" },
      { name: "Eiffel View Heritage Hotel", type: "Romantic View", rating: 4.9, pricePerNight: 180, highlights: "Private balcony with direct view of Eiffel Tower" },
    ],
    travelOptions: [
      { mode: "Paris Visite Metro & RER Pass", detail: "Unlimited travel across Paris zones 1-3 including funicular", estCost: 22 },
    ],
  },
  Lucknow: {
    happinessQuote: "Immerse in Nawabi culture, grand Imambara architecture, bustling food streets & sacred riverfronts.",
    langarDetails: {
      title: "Gurudwara Yahiyaganj 24/7 Guru Ka Langar & Bada Mangal Prasad",
      timing: "Open 24 Hours Daily",
      menu: "Fresh tandoori rotis, wholesome dal tadka, sabzi, kheer, and Tuesday Hanuman Prasad for all",
      cost: "100% Free / Community Seva",
      location: "Yahiyaganj & Aliganj Hanuman Mandir, Lucknow",
    },
    mustVisitPlaces: [
      { name: "Bara Imambara & Bhool Bhulaiya", tag: "Historic Wonder", joyReason: "Grand central hall built without pillars, historic labyrinth & Asfi Mosque", cost: 50, time: "Morning" },
      { name: "Rumi Darwaza & Clock Tower", tag: "Nawabi Heritage", joyReason: "60-foot towering Turkish-style gateway & Victorian Hussainabad clock tower", cost: 0, time: "Afternoon" },
      { name: "Aminabad & Hazratganj Food Walk", tag: "Culinary Legend", joyReason: "Legendary Galouti kebabs, crispy Prakash kulfi, and authentic Royal cafe basket chaat", cost: 200, time: "Evening" },
      { name: "Gomti Riverfront Park", tag: "Sunset Leisure", joyReason: "Illuminated walking promenade, musical fountains, and evening river breeze", cost: 10, time: "Sunset" },
    ],
    hotels: [
      { name: "Hazratganj Heritage Guest House", type: "Colonial Charm", rating: 4.8, pricePerNight: 1200, highlights: "Walkable to top food streets, serene garden & royal ambiance" },
      { name: "Clarks Avadh Riverfront Hotel", type: "Luxury & Comfort", rating: 4.9, pricePerNight: 3800, highlights: "Panoramic Gomti river view, rooftop dining & spa" },
      { name: "Charbagh Traveler Dharamshala / Stay", type: "Budget Friendly", rating: 4.6, pricePerNight: 600, highlights: "Close to railway station with pure satvik dining" },
    ],
    travelOptions: [
      { mode: "Lucknow Metro & E-Rickshaws", detail: "Fast AC metro between Charbagh and Hazratganj with cheap e-rickshaws", estCost: 100 },
      { mode: "Full-day City Cab Tour", detail: "Comfortable AC cab for monuments, markets & airport transfer", estCost: 900 },
    ],
  },
  Jaipur: {
    happinessQuote: "Marvel at grand pink sandstone forts, royal courtyards, vibrant bazaars & spicy Rajasthani feasts.",
    langarDetails: {
      title: "Govind Dev Ji Mandir Nitya Prasad & Akshay Patra Seva",
      timing: "11:00 AM – 02:00 PM Daily",
      menu: "Traditional khichdi, poori sabzi, sweet halwa prasad blessed by Lord Krishna",
      cost: "100% Free / Voluntary Seva",
      location: "City Palace Complex, Jaipur",
    },
    mustVisitPlaces: [
      { name: "Hawa Mahal (Palace of Winds)", tag: "Iconic Heritage", joyReason: "953 intricately carved pink honeycomb windows overlooking old city", cost: 50, time: "Morning" },
      { name: "Amber Fort & Sheesh Mahal", tag: "Royal Fortress", joyReason: "Hilltop fortress with glittering Hall of Mirrors and Maota Lake views", cost: 100, time: "Morning" },
      { name: "Sunset at Nahargarh Fort", tag: "Panoramic Vista", joyReason: "Sweeping sunset view over the entire Pink City skyline from the ridge", cost: 50, time: "Sunset" },
      { name: "Johari Bazaar & Rawat Kachori", tag: "Bazaars & Treats", joyReason: "Gemstone shopping, colorful turbans, and hot golden Pyaaz Kachoris", cost: 150, time: "Evening" },
    ],
    hotels: [
      { name: "Jaipur Heritage Haveli Stay", type: "Regal Boutique", rating: 4.9, pricePerNight: 2200, highlights: "Hand-painted frescoes, rooftop folk dance & royal hospitality" },
      { name: "Govind Dev Ji Pilgrim Guest House", type: "Clean & Peaceful", rating: 4.7, pricePerNight: 700, highlights: "Adjacent to royal temple grounds with satvik meals" },
    ],
    travelOptions: [
      { mode: "Jaipur Tuk-Tuk Day Pass", detail: "Custom private auto tour through pink gates and fort bases", estCost: 400 },
    ],
  },
  Shimla: {
    happinessQuote: "Breathe in crisp pine mountain air, snow peaks, colonial ridge vistas & tranquil Himalayan valleys.",
    langarDetails: {
      title: "Gurudwara Singh Sabha / Jakhoo Temple Community Langar",
      timing: "12:00 PM – 04:00 PM Daily",
      menu: "Hot piping dal, seasonal pahadi vegetables, rotis, and sweet halwa prasad",
      cost: "100% Free / Community Kitchen",
      location: "The Mall & Jakhoo Hill, Shimla",
    },
    mustVisitPlaces: [
      { name: "The Ridge & Christ Church", tag: "Himalayan Vistas", joyReason: "Wide open promenade with neo-gothic church and distant snow mountain panorama", cost: 0, time: "Morning" },
      { name: "Jakhoo Hill & 108ft Hanuman Statue", tag: "Sacred Peak", joyReason: "Highest peak in Shimla, ropeway ride & serene pine forest temple", cost: 500, time: "Afternoon" },
      { name: "Mall Road Stroll & Lakkar Bazaar", tag: "Alpine Leisure", joyReason: "Handmade wooden crafts, hot chocolate, and cozy mountain bakeries", cost: 100, time: "Evening" },
    ],
    hotels: [
      { name: "Pine Wood Valley Resort", type: "Mountain Retreat", rating: 4.8, pricePerNight: 2800, highlights: "Snow peak facing balcony, bonfire evenings & indoor heaters" },
      { name: "Ridge View Alpine Guest Stay", type: "Budget Comfort", rating: 4.6, pricePerNight: 1100, highlights: "Walking distance to Mall Road with home-style warm food" },
    ],
    travelOptions: [
      { mode: "Jakhoo Ropeway Cable Car", detail: "Scenic 6-minute aerial ride above pine treetops to the summit", estCost: 550 },
    ],
  },
  Manali: {
    happinessQuote: "Snow adventure valleys, hot sulfur springs, sacred ancient cedar temples & roaring Beas river.",
    langarDetails: {
      title: "Gurudwara Manikaran Sahib / Hadimba Temple Langar",
      timing: "Open 24 Hours Daily",
      menu: "Nutritious dal, chawal, rotis, and prasad cooked in natural thermal hot springs",
      cost: "100% Free / Blessed Prasad",
      location: "Old Manali & Manikaran Valley",
    },
    mustVisitPlaces: [
      { name: "Hadimba Temple in Cedar Woods", tag: "Ancient Sacred", joyReason: "16th-century four-tier wooden pagoda temple nestled inside towering deodars", cost: 20, time: "Morning" },
      { name: "Solang Valley & Rohtang Pass", tag: "Snow Adventures", joyReason: "Snow tube sliding, paragliding over alpine meadows & glaciers", cost: 500, time: "Day Trip" },
      { name: "Vashisht Hot Water Springs & Temple", tag: "Natural Thermal Bath", joyReason: "Rejuvenating natural sulfur mineral hot spring dip with mountain views", cost: 0, time: "Afternoon" },
    ],
    hotels: [
      { name: "Beas Riverfront Alpine Resort", type: "Riverside Luxury", rating: 4.9, pricePerNight: 3200, highlights: "Direct river sound, pine balcony, bonfire & apple orchards" },
      { name: "Old Manali Backpacker Lodge", type: "Cozy Budget", rating: 4.7, pricePerNight: 800, highlights: "Lively acoustic cafes, wooden interiors & mountain views" },
    ],
    travelOptions: [
      { mode: "Rohtang / Solang 4x4 Mountain Cab", detail: "All-weather SUV for high-altitude passes and snow points", estCost: 1500 },
    ],
  },
  Kashmir: {
    happinessQuote: "Glide through glassy Dal Lake waters, snow-capped Pir Panjal peaks, saffron valleys & lush Mughal gardens.",
    langarDetails: {
      title: "Hazratbal Shrine & Gurudwara Chatti Padshahi Langar",
      timing: "11:30 AM – 03:30 PM Daily",
      menu: "Wholesome vegetarian langar, sweet rice halwa, and hot Kashmiri Kahwa tea",
      cost: "100% Free / Seva",
      location: "Dal Lake & Rainawari, Srinagar",
    },
    mustVisitPlaces: [
      { name: "Dal Lake Shikara Cruise & Floating Market", tag: "Soulful Glides", joyReason: "Traditional wooden shikara ride, floating flower sellers & lotus gardens", cost: 400, time: "Morning" },
      { name: "Shankaracharya Hill Temple", tag: "Ancient Sacred", joyReason: "9th-century Shiva temple on hilltop with 360-degree panorama of Srinagar", cost: 0, time: "Morning" },
      { name: "Mughal Gardens (Shalimar & Nishat Bagh)", tag: "Royal Terraces", joyReason: "Cascading water fountains, centuries-old Chinar trees & colorful roses", cost: 50, time: "Afternoon" },
      { name: "Gulmarg Gondola & Snow Meadows", tag: "High Alpine", joyReason: "World's second-highest cable car taking you to 13,780 feet of snow", cost: 1400, time: "Day Trip" },
    ],
    hotels: [
      { name: "Luxury Carved Wooden Houseboat", type: "Iconic Experience", rating: 4.9, pricePerNight: 3500, highlights: "Floating on quiet Dal Lake waters with private shikara transfers" },
      { name: "Srinagar Pine View Hotel", type: "Comfort Stay", rating: 4.7, pricePerNight: 1600, highlights: "Heated rooms, Kashmiri wazwan and garden terrace" },
    ],
    travelOptions: [
      { mode: "Private Shikara Taxi", detail: "Scenic water transit connecting all ghats and houseboats", estCost: 500 },
    ],
  },
  Patna: {
    happinessQuote: "Relive ancient Pataliputra heritage, holy Ganga aartis, historic Takht Sri Patna Sahib & cultural harmony.",
    langarDetails: {
      title: "Takht Sri Patna Sahib 24/7 Guru Ka Langar & Mahavir Mandir Naivedyam",
      timing: "Open 24 Hours Daily",
      menu: "Steaming hot rotis, dal tadka, kheer, and famous pure ghee Besan Naivedyam laddu",
      cost: "100% Free / Sacred Prasad",
      location: "Patna City & Patna Junction Mahavir Mandir",
    },
    mustVisitPlaces: [
      { name: "Takht Sri Patna Sahib (Birthplace of Guru Gobind Singh)", tag: "Sacred Takht", joyReason: "Golden marble shrine, sacred relics museum & spiritual tranquility", cost: 0, time: "Morning" },
      { name: "Mahavir Mandir & Naivedyam", tag: "Holy Darshan", joyReason: "One of North India's most visited Hanuman temples with world-famous Naivedyam laddus", cost: 0, time: "Morning" },
      { name: "Historic Golghar & Eco Park", tag: "Panoramic Vista", joyReason: "Spiral staircase climb atop 1786 granary dome overlooking city and Ganga river", cost: 20, time: "Afternoon" },
      { name: "NIT Ghat Evening Maha Ganga Aarti", tag: "Divine Lights", joyReason: "Vibrant priests chanting mantras with multi-tiered brass oil lamps by the river", cost: 0, time: "Sunset" },
    ],
    hotels: [
      { name: "Hotel Maurya / Patliputra Heritage", type: "Comfort & Luxury", rating: 4.8, pricePerNight: 2800, highlights: "Central location, multi-cuisine dining & pool" },
      { name: "Patna Sahib Pilgrim Dharamshala / Yatri Niwas", type: "Clean & Affordable", rating: 4.7, pricePerNight: 500, highlights: "Adjacent to Gurudwara gates with 24/7 langar access" },
    ],
    travelOptions: [
      { mode: "Patna Ganga River Ferry & E-Rickshaws", detail: "Fast river breeze crossing and easy road connections", estCost: 150 },
    ],
  },
  Goa: {
    happinessQuote: "Bask under golden sunsets, ocean waves, coastal seafood shacks, and tropical palm tree breeze.",
    mustVisitPlaces: [
      { name: "Baga & Calangute Golden Beach", tag: "Ocean Joy", joyReason: "Sunbathing, parasailing & fresh tender coconut water", cost: 5, time: "Morning" },
      { name: "Sunset at Fort Aguada", tag: "Scenic Heritage", joyReason: "17th-century Portuguese fortress overlooking endless Arabian Sea", cost: 10, time: "Sunset" },
      { name: "Old Goa UNESCO Cathedrals", tag: "Historic Heritage", joyReason: "Basilica of Bom Jesus & Se Cathedral colonial architecture", cost: 0, time: "Afternoon" },
    ],
    hotels: [
      { name: "Candolim Beachfront Eco Resort", type: "Relaxed Beach", rating: 4.8, pricePerNight: 70, highlights: "Direct beach access, sea-facing balcony & pool" },
      { name: "Old Goa Heritage Portuguese Villa", type: "Historic Boutique", rating: 4.9, pricePerNight: 85, highlights: "Colonial courtyard, lush tropical garden & Goan brunch" },
    ],
    travelOptions: [
      { mode: "Scooter / Bike Rental", detail: "Fun and easy way to explore coastal roads and hidden beaches", estCost: 6 },
    ],
  },
};

export const DestinationHighlightsWidget: React.FC<DestinationHighlightsWidgetProps> = ({
  destination,
  currency,
  totalDays,
  totalBudget,
}) => {
  const [activeTab, setActiveTab] = useState<"places" | "langar" | "hotels" | "travel">("places");

  const data = DESTINATION_DATA[destination] || {
    happinessQuote: `Discover the best temples, joyful scenic spots, delicious local culinary treasures, and cozy stays in ${destination}.`,
    langarDetails: {
      title: `${destination} Community Annakshetra / Temple Prasad`,
      timing: "11:30 AM – 03:30 PM Daily",
      menu: "Traditional fresh satvik thali, lentils, vegetables & sacred prasad for all visiting devotees",
      cost: "Free / Voluntary Seva",
      location: `Central Temple Complex, ${destination}`,
    },
    mustVisitPlaces: [
      { name: `${destination} Historic Heritage Temple & Landmark`, tag: "Sacred & Historic", joyReason: `Holy darshan, positive spiritual energy & iconic architecture of ${destination}`, cost: 0, time: "Morning" },
      { name: `${destination} Traditional Annakshetra & Food Street`, tag: "Blessed Food", joyReason: `Wholesome traditional meals and famous local delicacies of ${destination}`, cost: 100, time: "Afternoon" },
      { name: `${destination} Evening Aarti & Riverfront Promenade`, tag: "Divine Lights", joyReason: `Illuminated evening prayer and scenic sunset vista in ${destination}`, cost: 0, time: "Sunset" },
      { name: `${destination} Cultural Heritage Walk & Crafts`, tag: "Local Culture", joyReason: `Explore traditional artisan bazaars and authentic souvenirs in ${destination}`, cost: 50, time: "Afternoon" },
    ],
    hotels: [
      { name: `${destination} Pilgrim Trust Guest House / Dharamshala`, type: "Clean & Affordable", rating: 4.8, pricePerNight: Math.round(totalBudget * 0.05) || 500, highlights: `Walkable to central temple gates in ${destination} with pure satvik food` },
      { name: `${destination} Heritage Hotel & Resort`, type: "Comfort & Luxury", rating: 4.9, pricePerNight: Math.round(totalBudget * 0.15) || 3500, highlights: `Modern amenities and serene ambiance in central ${destination}` },
      { name: `${destination} Cozy Traveler Guest Stay`, type: "Budget Friendly", rating: 4.6, pricePerNight: Math.round(totalBudget * 0.08) || 1200, highlights: `Convenient transit and comfortable rooms in ${destination}` },
    ],
    travelOptions: [
      { mode: `${destination} Local Auto / E-Rickshaw Day Pass`, detail: `Quick and convenient ride between landmarks in ${destination}`, estCost: 250 },
      { mode: `${destination} Railway Station / Airport Taxi`, detail: "Comfortable direct transfer", estCost: 450 },
    ],
  };

  return (
    <div className="bg-bg-surface border border-border-subtle rounded-2xl p-4 md:p-5 shadow-lg space-y-4">
      {/* Header with Happiness Score */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border-subtle">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center">
            <Heart className="w-4 h-4 fill-current" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary font-display flex items-center gap-2">
              <span>{destination}: Sacred Temples & Sights</span>
              <Badge variant="gold">
                <Smile className="w-3 h-3 inline mr-1 text-amber-300" />
                99% Devotion & Joy
              </Badge>
            </h3>
            <p className="text-[11px] text-text-muted italic line-clamp-1">
              "{data.happinessQuote}"
            </p>
          </div>
        </div>

        {/* Tab switchers */}
        <div className="flex items-center gap-1 bg-bg-elevated p-1 rounded-xl self-start sm:self-auto border border-border-subtle overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("places")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap ${
              activeTab === "places" ? "bg-amber-500 text-bg-primary shadow-sm" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Compass className="w-3 h-3" />
            <span>🛕 Temples & Sights</span>
          </button>

          {data.langarDetails && (
            <button
              type="button"
              onClick={() => setActiveTab("langar")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap ${
                activeTab === "langar" ? "bg-emerald-500 text-bg-primary shadow-sm" : "text-emerald-400 hover:text-emerald-300"
              }`}
            >
              <Utensils className="w-3 h-3" />
              <span>🍲 Free Langar / Food</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("hotels")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap ${
              activeTab === "hotels" ? "bg-amber-500 text-bg-primary shadow-sm" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Hotel className="w-3 h-3" />
            <span>Ashrams & Hotels</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("travel")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap ${
              activeTab === "travel" ? "bg-amber-500 text-bg-primary shadow-sm" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Plane className="w-3 h-3" />
            <span>Transit</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Must-Visit Temples & Joyful Places */}
      {activeTab === "places" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {data.mustVisitPlaces.map((place, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-bg-elevated/50 hover:bg-bg-elevated border border-border-subtle transition-all duration-150 flex flex-col justify-between gap-1.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-bold text-text-primary font-display flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{place.name}</span>
                  </h4>
                  <span className="text-[10px] font-mono text-emerald-400 font-semibold bg-emerald-950/40 px-1.5 py-0.5 rounded">
                    {place.cost > 0 ? `${currency} ${place.cost}` : "Free Darshan"}
                  </span>
                </div>
                <p className="text-[11px] text-text-secondary mt-1 leading-snug">
                  {place.joyReason}
                </p>
              </div>

              <div className="flex items-center justify-between text-[10px] text-text-muted pt-1 border-t border-border-subtle/40">
                <span className="bg-bg-surface px-1.5 py-0.5 rounded text-amber-300 font-medium">
                  {place.tag}
                </span>
                <span className="font-mono">{place.time} Slot</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Langar & Free Food Details */}
      {activeTab === "langar" && data.langarDetails && (
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-bg-elevated to-bg-surface border border-emerald-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                <Utensils className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-emerald-300 font-display">
                  {data.langarDetails.title}
                </h4>
                <p className="text-xs text-text-muted">{data.langarDetails.location}</p>
              </div>
            </div>
            <Badge variant="success">
              <ShieldCheck className="w-3 h-3 inline mr-1" />
              {data.langarDetails.cost}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-500/20 text-xs">
            <div className="bg-bg-surface/80 p-3 rounded-xl border border-border-subtle">
              <span className="text-[10px] text-text-muted uppercase font-mono block">Serving Timings</span>
              <span className="font-semibold text-text-primary mt-0.5 block">{data.langarDetails.timing}</span>
            </div>
            <div className="bg-bg-surface/80 p-3 rounded-xl border border-border-subtle">
              <span className="text-[10px] text-text-muted uppercase font-mono block">Blessed Mahaprasad Menu</span>
              <span className="font-semibold text-text-primary mt-0.5 block">{data.langarDetails.menu}</span>
            </div>
          </div>
          <p className="text-[11px] text-emerald-400/90 italic">
            💡 Devotees of all faiths, castes, and backgrounds are welcomed with warm unconditional love. Seva (voluntary service) is warmly encouraged.
          </p>
        </div>
      )}

      {/* Tab 3: Ashrams, Dharamshalas & Hotels */}
      {activeTab === "hotels" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {data.hotels.map((hotel, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-bg-elevated/50 border border-border-subtle hover:border-amber-400/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-1 mb-1">
                  <span className="text-[10px] font-semibold text-amber-300 uppercase tracking-wider">
                    {hotel.type}
                  </span>
                  <Badge variant="gold">
                    <Star className="w-2.5 h-2.5 fill-current inline mr-0.5" />
                    {hotel.rating}
                  </Badge>
                </div>
                <h4 className="text-xs font-bold text-text-primary font-display">
                  {hotel.name}
                </h4>
                <p className="text-[11px] text-text-muted mt-1 leading-snug">
                  {hotel.highlights}
                </p>
              </div>

              <div className="mt-3 pt-2 border-t border-border-subtle/50 flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-accent-coral">
                    {currency} {hotel.pricePerNight}
                  </span>
                  <span className="text-[10px] text-text-muted"> / night</span>
                </div>
                <span className="text-[10px] font-mono text-text-muted">
                  ~{currency} {(hotel.pricePerNight * totalDays).toLocaleString()} ({totalDays}n)
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Travel & Transit Options */}
      {activeTab === "travel" && (
        <div className="space-y-2">
          {data.travelOptions.map((opt, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-bg-elevated/50 border border-border-subtle flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                  <Plane className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-text-primary">{opt.mode}</h4>
                  <p className="text-[11px] text-text-muted">{opt.detail}</p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-accent-cyan shrink-0">
                {currency} {opt.estCost}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
