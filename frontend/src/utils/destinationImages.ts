// Authentic destination & landmark imagery repository with comprehensive coverage & diverse category pools

export interface DestinationInfo {
  image: string;
  tag: string;
  joyQuote: string;
  category: "temple" | "mountain" | "beach" | "heritage" | "city" | "nature";
  topLandmarks?: Array<{ name: string; image: string; tag: string }>;
}

// Curated distinct photo pools per category so offline/unmatched cards never collapse to a single photo
const CATEGORY_PHOTO_POOLS: Record<string, string[]> = {
  temple: [
    "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1667849357658-16bfa701851d?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1514222134-b57cbb8ce073?w=800&auto=format&fit=crop&q=80",
  ],
  heritage: [
    "https://images.unsplash.com/photo-1603288967912-32a22285e683?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1548013146-72479768bada?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=800&auto=format&fit=crop&q=80",
  ],
  mountain: [
    "https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&auto=format&fit=crop&q=80",
  ],
  beach: [
    "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800&auto=format&fit=crop&q=80",
  ],
  dining: [
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&auto=format&fit=crop&q=80",
  ],
  cafe: [
    "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800&auto=format&fit=crop&q=80",
  ],
  leisure: [
    "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80",
  ],
  shopping: [
    "https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=800&auto=format&fit=crop&q=80",
  ],
  city: [
    "https://images.unsplash.com/photo-1477959858617-67f30bc75b82?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&auto=format&fit=crop&q=80",
  ],
};

function stableHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function pickFromPool(poolKey: string, seed: string): string {
  const pool = CATEGORY_PHOTO_POOLS[poolKey] || CATEGORY_PHOTO_POOLS.city;
  return pool[stableHash(seed) % pool.length];
}

export const REAL_DESTINATION_PHOTOS: Record<string, DestinationInfo> = {
  // --- BIHAR & HERITAGE CIRCUITS ---
  Hajipur: {
    image: "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=1200&auto=format&fit=crop&q=80",
    tag: "Kaunhara Ghat & Ancient Ramchaura Mandir 🛕",
    joyQuote: "Sacred confluence of rivers Gandak & Ganga at Kaunhara Ghat, ancient Ramchaura temple & sweet Hajipur Chiniya bananas.",
    category: "temple",
    topLandmarks: [
      { name: "Kaunhara Ghat Hajipur", image: "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=600&auto=format&fit=crop&q=80", tag: "Gandak-Ganga Confluence" },
      { name: "Ramchaura Mandir Hajipur", image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=80", tag: "Lord Rama Footprints" },
      { name: "Vishwa Shanti Stupa Vaishali", image: "https://images.unsplash.com/photo-1599824647306-03714dfbf62c?w=600&auto=format&fit=crop&q=80", tag: "World Peace Stupa" },
      { name: "Nepali Temple Hajipur", image: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=600&auto=format&fit=crop&q=80", tag: "Pagoda Wood Architecture" },
    ],
  },
  Patna: {
    image: "https://images.unsplash.com/photo-1571536802807-30451e3955d8?w=1200&auto=format&fit=crop&q=80",
    tag: "Historic Pataliputra & JP Ganga Path 🌉",
    joyQuote: "Bustling Ganga Marine Drive, sacred Takht Sri Patna Sahib, historic Golghar & famous Patna Litti Chokha.",
    category: "city",
    topLandmarks: [
      { name: "JP Ganga Path Patna", image: "https://images.unsplash.com/photo-1571536802807-30451e3955d8?w=600&auto=format&fit=crop&q=80", tag: "Riverside Promenade" },
      { name: "Takht Sri Patna Sahib", image: "https://images.unsplash.com/photo-1514222134-b57cbb8ce073?w=600&auto=format&fit=crop&q=80", tag: "Guru Gobind Singh Birthplace" },
      { name: "Golghar Patna", image: "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&auto=format&fit=crop&q=80", tag: "Historic Granary Dome" },
      { name: "Mahavir Mandir Patna", image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=80", tag: "Sacred Naivedyam Prasad" },
    ],
  },
  Vaishali: {
    image: "https://images.unsplash.com/photo-1599824647306-03714dfbf62c?w=1200&auto=format&fit=crop&q=80",
    tag: "World's First Republic & Peace Pagoda 🕊️",
    joyQuote: "Ancient Ashoka Pillar, sacred Buddha Relic Stupa, Lord Mahavira's birthplace & serene lotus ponds.",
    category: "heritage",
    topLandmarks: [
      { name: "Ashokan Pillar Vaishali", image: "https://images.unsplash.com/photo-1599824647306-03714dfbf62c?w=600&auto=format&fit=crop&q=80", tag: "3rd Century BCE Monolith" },
      { name: "Vishwa Shanti Stupa Vaishali", image: "https://images.unsplash.com/photo-1548013146-72479768bada?w=600&auto=format&fit=crop&q=80", tag: "Japanese Peace Pagoda" },
      { name: "Buddha Relic Stupa", image: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=600&auto=format&fit=crop&q=80", tag: "Sacred Relics Sanctuary" },
    ],
  },
  "Bodh Gaya": {
    image: "https://images.unsplash.com/photo-1599824647306-03714dfbf62c?w=1200&auto=format&fit=crop&q=80",
    tag: "Mahabodhi Temple & The Sacred Bodhi Tree ☸️",
    joyQuote: "Enlightenment sanctum of Lord Buddha, giant 80ft Buddha statue & peaceful international monasteries.",
    category: "temple",
    topLandmarks: [
      { name: "Mahabodhi Temple", image: "https://images.unsplash.com/photo-1599824647306-03714dfbf62c?w=600&auto=format&fit=crop&q=80", tag: "UNESCO Bodhi Sanctuary" },
      { name: "Great Buddha Statue Bodh Gaya", image: "https://images.unsplash.com/photo-1548013146-72479768bada?w=600&auto=format&fit=crop&q=80", tag: "Giant Meditation Monolith" },
      { name: "Wat Thai Buddhagaya", image: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=600&auto=format&fit=crop&q=80", tag: "International Monastery" },
    ],
  },

  // --- PILGRIMAGE & SACRED HUBS ---
  Varanasi: {
    image: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=1200&auto=format&fit=crop&q=80",
    tag: "Holy City of Light & Kashi Vishwanath 🛕",
    joyQuote: "Ganga Aarti, temple bells, sacred Vishwanath darshan & blissful Annapurna Langar.",
    category: "temple",
    topLandmarks: [
      { name: "Kashi Vishwanath Temple", image: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=600&auto=format&fit=crop&q=80", tag: "Golden Jyotirlinga" },
      { name: "Dashashwamedh Ghat", image: "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=600&auto=format&fit=crop&q=80", tag: "Ganga Maha Aarti" },
      { name: "Assi Ghat", image: "https://images.unsplash.com/photo-1571536802807-30451e3955d8?w=600&auto=format&fit=crop&q=80", tag: "Subah-e-Banaras" },
      { name: "Dhamek Stupa Sarnath", image: "https://images.unsplash.com/photo-1599824647306-03714dfbf62c?w=600&auto=format&fit=crop&q=80", tag: "Buddha Deer Park" },
    ],
  },
  Amritsar: {
    image: "https://images.unsplash.com/photo-1514222134-b57cbb8ce073?w=1200&auto=format&fit=crop&q=80",
    tag: "Sacred Golden Temple & 24/7 Langar 🛕",
    joyQuote: "Divine Gurbani kirtan, shimmering Amrit Sarovar & world's largest community kitchen.",
    category: "temple",
    topLandmarks: [
      { name: "Golden Temple Amritsar", image: "https://images.unsplash.com/photo-1514222134-b57cbb8ce073?w=600&auto=format&fit=crop&q=80", tag: "Golden Sanctum" },
      { name: "Guru Ka Langar Amritsar", image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&auto=format&fit=crop&q=80", tag: "24/7 Community Kitchen" },
      { name: "Wagah Border", image: "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&auto=format&fit=crop&q=80", tag: "Beating Retreat" },
      { name: "Jallianwala Bagh", image: "https://images.unsplash.com/photo-1548013146-72479768bada?w=600&auto=format&fit=crop&q=80", tag: "Historic Memorial" },
    ],
  },
  Ayodhya: {
    image: "https://images.unsplash.com/photo-1667849357658-16bfa701851d?w=1200&auto=format&fit=crop&q=80",
    tag: "Shri Ram Janmabhoomi & Sacred Sarayu 🛕",
    joyQuote: "Ram Lalla darshan in pink stone temple, floating Sarayu diyas & holy Ram Rasoi.",
    category: "temple",
    topLandmarks: [
      { name: "Ram Mandir Ayodhya", image: "https://images.unsplash.com/photo-1667849357658-16bfa701851d?w=600&auto=format&fit=crop&q=80", tag: "Grand Nagara Temple" },
      { name: "Hanuman Garhi Ayodhya", image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=80", tag: "Temple Fortress" },
      { name: "Kanak Bhawan Ayodhya", image: "https://images.unsplash.com/photo-1603288967912-32a22285e683?w=600&auto=format&fit=crop&q=80", tag: "Golden Palace Shrine" },
      { name: "Ram Ki Paidi", image: "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=600&auto=format&fit=crop&q=80", tag: "Sarayu Riverfront" },
    ],
  },
  Tirupati: {
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1200&auto=format&fit=crop&q=80",
    tag: "Seven Hills Balaji & Free Annadanam 🛕",
    joyQuote: "Blessed Tirumala Venkateswara darshan, iconic laddu prasadam & sacred mountain streams.",
    category: "temple",
    topLandmarks: [
      { name: "Venkateswara Temple Tirumala", image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=80", tag: "Seven Hills Shrine" },
      { name: "Padmavathi Temple Tiruchanur", image: "https://images.unsplash.com/photo-1667849357658-16bfa701851d?w=600&auto=format&fit=crop&q=80", tag: "Sacred Shrine" },
      { name: "Silathoranam", image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&auto=format&fit=crop&q=80", tag: "Natural Stone Arch" },
      { name: "Kapila Theertham", image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80", tag: "Waterfall Temple" },
    ],
  },
  Puri: {
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1200&auto=format&fit=crop&q=80",
    tag: "Jagannath Char Dham & Golden Beach 🛕",
    joyQuote: "12th-century Kalinga temple glory, clay-pot 56 Bhog Mahaprasad & calming ocean breeze.",
    category: "temple",
    topLandmarks: [
      { name: "Jagannath Temple Puri", image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=80", tag: "Char Dham Sanctum" },
      { name: "Konark Sun Temple", image: "https://images.unsplash.com/photo-1548013146-72479768bada?w=600&auto=format&fit=crop&q=80", tag: "UNESCO Stone Chariot" },
      { name: "Puri Beach", image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80", tag: "Golden Shoreline" },
    ],
  },
  Haridwar: {
    image: "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=1200&auto=format&fit=crop&q=80",
    tag: "Har Ki Pauri & Ganga Maha Aarti 🛕",
    joyQuote: "Glowing diyas drifting down crystal Himalayan Ganga waters and serene ashram chants.",
    category: "temple",
    topLandmarks: [
      { name: "Har Ki Pauri", image: "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=600&auto=format&fit=crop&q=80", tag: "Evening Ganga Aarti" },
      { name: "Mansa Devi Temple Haridwar", image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=600&auto=format&fit=crop&q=80", tag: "Hilltop Ropeway" },
      { name: "Shantikunj Haridwar", image: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=600&auto=format&fit=crop&q=80", tag: "Spiritual Ashram" },
    ],
  },
  Rishikesh: {
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1200&auto=format&fit=crop&q=80",
    tag: "Yoga Capital & Himalayan Ganga 🧘",
    joyQuote: "Emerald river breeze, iconic suspension bridges, hillside cafes & Parmarth Ganga Aarti.",
    category: "mountain",
    topLandmarks: [
      { name: "Lakshman Jhula", image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=600&auto=format&fit=crop&q=80", tag: "Iconic Bridge" },
      { name: "Parmarth Niketan", image: "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=600&auto=format&fit=crop&q=80", tag: "Riverside Aarti" },
      { name: "Triveni Ghat Rishikesh", image: "https://images.unsplash.com/photo-1571536802807-30451e3955d8?w=600&auto=format&fit=crop&q=80", tag: "Sacred Ghat" },
    ],
  },
  Shirdi: {
    image: "https://images.unsplash.com/photo-1667849357658-16bfa701851d?w=1200&auto=format&fit=crop&q=80",
    tag: "Sai Baba Samadhi & Solar Prasadalaya 🛕",
    joyQuote: "Tranquil marble samadhi darshan, perpetual sacred Dhuni & heartwarming community meals.",
    category: "temple",
  },
  Mathura: {
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1200&auto=format&fit=crop&q=80",
    tag: "Krishna Janmabhoomi & Vrindavan 🛕",
    joyQuote: "Sacred Yamuna ghats, Banke Bihari devotion & illuminated white marble Prem Mandir.",
    category: "temple",
    topLandmarks: [
      { name: "Prem Mandir Vrindavan", image: "https://images.unsplash.com/photo-1667849357658-16bfa701851d?w=600&auto=format&fit=crop&q=80", tag: "Illuminated Marble Temple" },
      { name: "Krishna Janmabhoomi Mathura", image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=80", tag: "Sacred Birthplace" },
      { name: "Vishram Ghat Mathura", image: "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=600&auto=format&fit=crop&q=80", tag: "Yamuna Aarti" },
    ],
  },
  Kedarnath: {
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1200&auto=format&fit=crop&q=80",
    tag: "Himalayan Jyotirlinga at 3,584m ⛰️",
    joyQuote: "Snow-crowned Garhwal peaks framing one of India's most revered ancient stone shrines.",
    category: "mountain",
  },

  // --- HERITAGE, BEACH, MOUNTAINS & GLOBAL ---
  Agra: {
    image: "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=1200&auto=format&fit=crop&q=80",
    tag: "The Eternal Taj Mahal & Mughal Splendor 🏰",
    joyQuote: "Sunrise over white marble Taj Mahal, red sandstone Agra Fort & famous sweet Agra petha.",
    category: "heritage",
    topLandmarks: [
      { name: "Taj Mahal", image: "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=600&auto=format&fit=crop&q=80", tag: "Wonder of the World" },
      { name: "Agra Fort", image: "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&auto=format&fit=crop&q=80", tag: "Imperial Mughal Citadel" },
      { name: "Mehtab Bagh", image: "https://images.unsplash.com/photo-1548013146-72479768bada?w=600&auto=format&fit=crop&q=80", tag: "Yamuna Viewpoint" },
      { name: "Fatehpur Sikri", image: "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=600&auto=format&fit=crop&q=80", tag: "Mughal Capital" },
    ],
  },
  Jaipur: {
    image: "https://images.unsplash.com/photo-1603288967912-32a22285e683?w=1200&auto=format&fit=crop&q=80",
    tag: "The Pink City & Regal Forts 🏰",
    joyQuote: "Intricate Hawa Mahal facade, sunset at Nahargarh Fort & royal Rajasthani thali feasts.",
    category: "heritage",
    topLandmarks: [
      { name: "Hawa Mahal", image: "https://images.unsplash.com/photo-1603288967912-32a22285e683?w=600&auto=format&fit=crop&q=80", tag: "Palace of Winds" },
      { name: "Amber Fort", image: "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=600&auto=format&fit=crop&q=80", tag: "Hilltop Rajput Fort" },
      { name: "Nahargarh Fort", image: "https://images.unsplash.com/photo-1548013146-72479768bada?w=600&auto=format&fit=crop&q=80", tag: "Aravalli Sunset Fort" },
      { name: "City Palace Jaipur", image: "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&auto=format&fit=crop&q=80", tag: "Royal Courtyards" },
    ],
  },
  Udaipur: {
    image: "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=1200&auto=format&fit=crop&q=80",
    tag: "City of Lakes & Marble Palaces 👑",
    joyQuote: "Golden boat rides on Lake Pichola, Mewar royal halls & romantic rooftop sunsets.",
    category: "heritage",
    topLandmarks: [
      { name: "City Palace Udaipur", image: "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=600&auto=format&fit=crop&q=80", tag: "Mewar Royal Palace" },
      { name: "Lake Pichola", image: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&auto=format&fit=crop&q=80", tag: "Sunset Boat Cruise" },
      { name: "Jagdish Temple Udaipur", image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=80", tag: "Carved Shrine" },
    ],
  },
  Goa: {
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=1200&auto=format&fit=crop&q=80",
    tag: "Tropical Coastal Bliss 🌴",
    joyQuote: "Golden beach sunsets, Portuguese villas, ocean waves & fresh seafood feasts.",
    category: "beach",
    topLandmarks: [
      { name: "Palolem Beach", image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600&auto=format&fit=crop&q=80", tag: "Sunset Crescent Bay" },
      { name: "Basilica of Bom Jesus", image: "https://images.unsplash.com/photo-1548013146-72479768bada?w=600&auto=format&fit=crop&q=80", tag: "UNESCO Old Goa Church" },
      { name: "Fort Aguada", image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80", tag: "Coastal Lighthouse Fort" },
      { name: "Dudhsagar Falls", image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80", tag: "Four-Tiered Falls" },
    ],
  },
  Manali: {
    image: "https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=1200&auto=format&fit=crop&q=80",
    tag: "Valley of the Gods & Snow Adventures 🏔️",
    joyQuote: "Solang Valley paragliding, cedar Hadimba shrine & cozy pine wood log cabins.",
    category: "mountain",
    topLandmarks: [
      { name: "Solang Valley", image: "https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=600&auto=format&fit=crop&q=80", tag: "Snow Sports & Ropeway" },
      { name: "Hidimba Devi Temple", image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=600&auto=format&fit=crop&q=80", tag: "Cedar Forest Shrine" },
      { name: "Old Manali", image: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=600&auto=format&fit=crop&q=80", tag: "Riverside Cafes" },
      { name: "Atal Tunnel", image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&auto=format&fit=crop&q=80", tag: "High-Altitude Highway" },
    ],
  },
  Shimla: {
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&auto=format&fit=crop&q=80",
    tag: "Queen of the Hills & Toy Train 🌲",
    joyQuote: "Pine-scented strolls on The Ridge, heritage toy train tunnels & crisp mountain views.",
    category: "mountain",
    topLandmarks: [
      { name: "The Ridge, Shimla", image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&auto=format&fit=crop&q=80", tag: "Mountain Promenade" },
      { name: "Christ Church, Shimla", image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&auto=format&fit=crop&q=80", tag: "Neo-Gothic Landmark" },
      { name: "Jakhoo Temple", image: "https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=600&auto=format&fit=crop&q=80", tag: "Highest Peak Vista" },
    ],
  },
  Tokyo: {
    image: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=1200&auto=format&fit=crop&q=80",
    tag: "Futuristic Wonder & Edo Tradition 🌸",
    joyQuote: "Vibrant neon, ancient peaceful shrines, sizzling street eats & ramen alleys.",
    category: "city",
    topLandmarks: [
      { name: "Senso-ji", image: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&auto=format&fit=crop&q=80", tag: "Historic Asakusa" },
      { name: "Shibuya Crossing", image: "https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=600&auto=format&fit=crop&q=80", tag: "Iconic Skyline" },
      { name: "Meiji Shrine", image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80", tag: "Forest Sanctuary" },
      { name: "Tokyo Tower", image: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=600&auto=format&fit=crop&q=80", tag: "Night Panorama" },
    ],
  },
  Kyoto: {
    image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&auto=format&fit=crop&q=80",
    tag: "Torii Gates & Bamboo Serenity ⛩️",
    joyQuote: "Golden temples, vermilion Fushimi Inari paths & timeless Gion tea houses.",
    category: "heritage",
    topLandmarks: [
      { name: "Fushimi Inari-taisha", image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=600&auto=format&fit=crop&q=80", tag: "1,000 Torii Gates" },
      { name: "Kinkaku-ji", image: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=600&auto=format&fit=crop&q=80", tag: "Golden Pavilion" },
      { name: "Arashiyama Bamboo Grove", image: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&auto=format&fit=crop&q=80", tag: "Bamboo Forest" },
      { name: "Kiyomizu-dera", image: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&auto=format&fit=crop&q=80", tag: "Hillside Wooden Temple" },
    ],
  },
  Paris: {
    image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&auto=format&fit=crop&q=80",
    tag: "City of Light & Romance 🗼",
    joyQuote: "Timeless elegance, warm croissants, sparkling Eiffel nights & Seine breezes.",
    category: "city",
    topLandmarks: [
      { name: "Louvre Museum", image: "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=600&auto=format&fit=crop&q=80", tag: "Mona Lisa & Pyramid" },
      { name: "Eiffel Tower", image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&auto=format&fit=crop&q=80", tag: "Iconic Landmark" },
      { name: "Sacré-Cœur, Paris", image: "https://images.unsplash.com/photo-1522093007474-d86e9bf7ba6f?w=600&auto=format&fit=crop&q=80", tag: "Montmartre Hilltop" },
      { name: "Arc de Triomphe", image: "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600&auto=format&fit=crop&q=80", tag: "Champs-Élysées" },
    ],
  },
  Rome: {
    image: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=1200&auto=format&fit=crop&q=80",
    tag: "The Eternal City & Ancient Forums 🏛️",
    joyQuote: "Gladiator amphitheaters, Trevi wishes, Sistine frescoes & crisp Roman pizza.",
    category: "heritage",
    topLandmarks: [
      { name: "Colosseum", image: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=600&auto=format&fit=crop&q=80", tag: "Ancient Amphitheater" },
      { name: "Trevi Fountain", image: "https://images.unsplash.com/photo-1525874684015-58379d421a52?w=600&auto=format&fit=crop&q=80", tag: "Baroque Landmark" },
      { name: "St. Peter's Basilica", image: "https://images.unsplash.com/photo-1531572753322-ad063cecc140?w=600&auto=format&fit=crop&q=80", tag: "Vatican City" },
    ],
  },
  London: {
    image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1200&auto=format&fit=crop&q=80",
    tag: "Royal Westminster & Thames Views 🌉",
    joyQuote: "Tower Bridge walks, world-class free museums, cozy pubs & Borough Market flavors.",
    category: "city",
    topLandmarks: [
      { name: "Tower Bridge", image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&auto=format&fit=crop&q=80", tag: "Victorian Bridge" },
      { name: "Big Ben", image: "https://images.unsplash.com/photo-1529655683826-aba9b3e77383?w=600&auto=format&fit=crop&q=80", tag: "Westminster Skyline" },
      { name: "British Museum", image: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=600&auto=format&fit=crop&q=80", tag: "Free World History" },
    ],
  },
  Dubai: {
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&auto=format&fit=crop&q=80",
    tag: "Futuristic Skylines & Desert Dunes 🏙️",
    joyQuote: "Burj Khalifa sunsets, golden desert safaris, marina cruises & fragrant spice souks.",
    category: "city",
    topLandmarks: [
      { name: "Burj Khalifa", image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600&auto=format&fit=crop&q=80", tag: "World's Tallest Tower" },
      { name: "Dubai Marina", image: "https://images.unsplash.com/photo-1518684079-3c830dcef090?w=600&auto=format&fit=crop&q=80", tag: "Waterfront Skyline" },
      { name: "Palm Jumeirah", image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80", tag: "Coastal Archipelago" },
    ],
  },
  Bali: {
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&auto=format&fit=crop&q=80",
    tag: "Emerald Terraces & Clifftop Temples 🏖️",
    joyQuote: "Lush Ubud jungles, Uluwatu ocean sunsets & serene Balinese water temples.",
    category: "beach",
    topLandmarks: [
      { name: "Uluwatu Temple", image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=600&auto=format&fit=crop&q=80", tag: "Ocean Cliff Shrine" },
      { name: "Tegallalang Rice Terrace", image: "https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=600&auto=format&fit=crop&q=80", tag: "Ubud Terraces" },
      { name: "Tanah Lot", image: "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=600&auto=format&fit=crop&q=80", tag: "Sea Temple" },
    ],
  },
  Bangkok: {
    image: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=1200&auto=format&fit=crop&q=80",
    tag: "Golden Temples & Street Food Haven 🏯",
    joyQuote: "Grand Palace spires, twilight Wat Arun reflections & bustling night markets.",
    category: "city",
    topLandmarks: [
      { name: "Wat Arun", image: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=600&auto=format&fit=crop&q=80", tag: "Temple of Dawn" },
      { name: "Grand Palace, Bangkok", image: "https://images.unsplash.com/photo-1563492065599-3520f775eeed?w=600&auto=format&fit=crop&q=80", tag: "Royal Sanctuary" },
      { name: "Wat Pho", image: "https://images.unsplash.com/photo-1528181304800-259b08848526?w=600&auto=format&fit=crop&q=80", tag: "Reclining Buddha" },
    ],
  },
  Zurich: {
    image: "https://images.unsplash.com/photo-1515488764276-beab7607c1e6?w=1200&auto=format&fit=crop&q=80",
    tag: "Alpine Lake & Medieval Altstadt 🇨🇭",
    joyQuote: "Mirror-clear Lake Zurich waters, twin Grossmünster towers & Swiss Alps panoramas.",
    category: "mountain",
    topLandmarks: [
      { name: "Lake Zurich", image: "https://images.unsplash.com/photo-1515488764276-beab7607c1e6?w=600&auto=format&fit=crop&q=80", tag: "Alpine Waterfront" },
      { name: "Grossmünster", image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&auto=format&fit=crop&q=80", tag: "Old Town Cathedral" },
      { name: "Uetliberg", image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&auto=format&fit=crop&q=80", tag: "Panoramic Peak" },
    ],
  },
};

/**
 * Resolves authentic, high-resolution destination photography for ANY search query
 */
export function getDestinationPhotoInfo(destination: string): DestinationInfo {
  if (!destination) {
    return {
      image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&auto=format&fit=crop&q=80",
      tag: "Dream Journey & Joy ✈️",
      joyQuote: "Explore signature landmarks, authentic flavors, and create unforgettable joyful memories.",
      category: "city",
    };
  }

  // Exact case-sensitive lookup
  if (REAL_DESTINATION_PHOTOS[destination]) {
    return REAL_DESTINATION_PHOTOS[destination];
  }

  // Case-insensitive / partial match lookup
  const clean = destination.trim().toLowerCase();
  for (const [name, info] of Object.entries(REAL_DESTINATION_PHOTOS)) {
    if (clean === name.toLowerCase() || clean.includes(name.toLowerCase()) || name.toLowerCase().includes(clean)) {
      return info;
    }
  }

  if (clean.includes("temple") || clean.includes("mandir") || clean.includes("ghat") || clean.includes("dham")) {
    return {
      image: pickFromPool("temple", clean),
      tag: `Sacred ${destination} Darshan 🛕`,
      joyQuote: `Spiritual blessings, sacred temple bells, and divine serenity in ${destination}.`,
      category: "temple",
    };
  }

  if (clean.includes("hill") || clean.includes("mountain") || clean.includes("darjeeling") || clean.includes("snow") || clean.includes("alps") || clean.includes("kashmir") || clean.includes("ladakh")) {
    return {
      image: pickFromPool("mountain", clean),
      tag: `Scenic ${destination} Mountain Escape ⛰️`,
      joyQuote: `Crisp alpine breeze, panoramic mountain lookouts, and scenic trails in ${destination}.`,
      category: "mountain",
    };
  }

  if (clean.includes("beach") || clean.includes("island") || clean.includes("sea") || clean.includes("maldives") || clean.includes("phuket") || clean.includes("kerala")) {
    return {
      image: pickFromPool("beach", clean),
      tag: `Sunny ${destination} Coastal Escape 🌴`,
      joyQuote: `Golden sunsets, calming ocean breezes, and warm sandy strolls in ${destination}.`,
      category: "beach",
    };
  }

  return {
    image: pickFromPool("city", clean),
    tag: `Explore ${destination} ✨`,
    joyQuote: `Discover top landmarks, authentic local food markets, and joyful memories in ${destination}.`,
    category: "city",
  };
}

/**
 * Intelligent activity & landmark image matcher with diverse category pools so cards never repeat one generic image.
 */
export function getActivityPhotoInfo(
  title: string,
  destination: string = "",
  category: string = ""
): string {
  const t = (title || "").toLowerCase();
  const c = (category || "").toLowerCase();
  const d = (destination || "").toLowerCase();
  const seed = `${t}::${d}::${c}`;

  // Exact curated landmark match inside the current destination
  const destKey = Object.keys(REAL_DESTINATION_PHOTOS).find(
    (k) => k.toLowerCase() === d.trim()
  );
  if (destKey) {
    const entry = REAL_DESTINATION_PHOTOS[destKey];
    if (!t || t === d.trim()) {
      return entry.image;
    }
    if (entry.topLandmarks) {
      for (const lm of entry.topLandmarks) {
        const lmLower = lm.name.toLowerCase();
        if (t.includes(lmLower) || lmLower.includes(t)) {
          return lm.image;
        }
      }
    }
  }

  // Specific iconic landmarks
  if (t.includes("taj mahal")) return "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&auto=format&fit=crop&q=80";
  if (t.includes("hawa mahal")) return "https://images.unsplash.com/photo-1603288967912-32a22285e683?w=800&auto=format&fit=crop&q=80";
  if (t.includes("amber fort")) return "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&auto=format&fit=crop&q=80";
  if (t.includes("vishwanath")) return "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=800&auto=format&fit=crop&q=80";
  if (t.includes("golden temple") || t.includes("harmandir") || t.includes("patna sahib")) return "https://images.unsplash.com/photo-1514222134-b57cbb8ce073?w=800&auto=format&fit=crop&q=80";
  if (t.includes("ram mandir") || t.includes("janmabhoomi")) return "https://images.unsplash.com/photo-1667849357658-16bfa701851d?w=800&auto=format&fit=crop&q=80";
  if (t.includes("eiffel")) return "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&auto=format&fit=crop&q=80";
  if (t.includes("louvre")) return "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=800&auto=format&fit=crop&q=80";
  if (t.includes("colosseum")) return "https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=800&auto=format&fit=crop&q=80";
  if (t.includes("trevi")) return "https://images.unsplash.com/photo-1525874684015-58379d421a52?w=800&auto=format&fit=crop&q=80";
  if (t.includes("tower bridge")) return "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=800&auto=format&fit=crop&q=80";
  if (t.includes("big ben") || t.includes("westminster")) return "https://images.unsplash.com/photo-1529655683826-aba9b3e77383?w=800&auto=format&fit=crop&q=80";
  if (t.includes("burj khalifa")) return "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&auto=format&fit=crop&q=80";
  if (t.includes("fushimi inari")) return "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80";
  if (t.includes("kinkaku")) return "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=800&auto=format&fit=crop&q=80";
  if (t.includes("wat arun")) return "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=800&auto=format&fit=crop&q=80";
  if (t.includes("senso-ji") || t.includes("shibuya")) return "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80";
  if (t.includes("stupa") || t.includes("mahabodhi") || t.includes("vaishali") || t.includes("ashoka")) return "https://images.unsplash.com/photo-1599824647306-03714dfbf62c?w=800&auto=format&fit=crop&q=80";
  if (t.includes("basilica") || t.includes("church")) return "https://images.unsplash.com/photo-1548013146-72479768bada?w=800&auto=format&fit=crop&q=80";
  if (t.includes("ghat") || t.includes("aarti") || t.includes("ganga path") || t.includes("boat")) return "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=800&auto=format&fit=crop&q=80";

  // Category & keyword-based diverse pool selection
  if (c.includes("cafe") || t.includes("coffee") || t.includes("breakfast") || t.includes("bakery") || t.includes("matcha")) {
    return pickFromPool("cafe", seed);
  }
  if (c.includes("dining") || c.includes("food") || t.includes("lunch") || t.includes("dinner") || t.includes("thali") || t.includes("langar") || t.includes("prasad") || t.includes("market") || t.includes("ramen") || t.includes("pizza") || t.includes("litti")) {
    return pickFromPool("dining", seed);
  }
  if (c.includes("shopping") || t.includes("bazaar") || t.includes("mall") || t.includes("ginza")) {
    return pickFromPool("shopping", seed);
  }
  if (t.includes("temple") || t.includes("mandir") || t.includes("shrine") || t.includes("darshan")) {
    return pickFromPool("temple", seed);
  }
  if (t.includes("fort") || t.includes("palace") || t.includes("museum") || t.includes("memorial") || t.includes("historic")) {
    return pickFromPool("heritage", seed);
  }
  if (t.includes("beach") || t.includes("island") || t.includes("bay") || t.includes("ocean")) {
    return pickFromPool("beach", seed);
  }
  if (t.includes("mountain") || t.includes("valley") || t.includes("peak") || t.includes("trek") || t.includes("tunnel") || t.includes("snow")) {
    return pickFromPool("mountain", seed);
  }
  if (c.includes("leisure") || t.includes("sunset") || t.includes("walk") || t.includes("garden") || t.includes("lake") || t.includes("cruise")) {
    return pickFromPool("leisure", seed);
  }

  // Use destination's category pool instead of one global road photo
  const destInfo = getDestinationPhotoInfo(destination);
  return pickFromPool(destInfo.category || "city", seed);
}
