// Authentic destination imagery and information repository
export interface DestinationInfo {
  image: string;
  tag: string;
  joyQuote: string;
  category: "temple" | "mountain" | "beach" | "heritage" | "city" | "nature";
}

export const REAL_DESTINATION_PHOTOS: Record<string, DestinationInfo> = {
  // --- SACRED TEMPLE CITIES & PILGRIMAGES ---
  Varanasi: {
    image: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=1200&auto=format&fit=crop&q=80",
    tag: "Holy City of Light & Kashi Vishwanath 🛕",
    joyQuote: "Ganga Aarti, temple bells, sacred Vishwanath darshan & blissful Annapurna Langar.",
    category: "temple",
  },
  Kashi: {
    image: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=1200&auto=format&fit=crop&q=80",
    tag: "Holy City of Light & Kashi Vishwanath 🛕",
    joyQuote: "Ganga Aarti, temple bells, sacred Vishwanath darshan & blissful Annapurna Langar.",
    category: "temple",
  },
  Amritsar: {
    image: "https://images.unsplash.com/photo-1514222134-b57cbb8ce073?w=1200&auto=format&fit=crop&q=80",
    tag: "Sacred Golden Temple & 24/7 Langar 🛕",
    joyQuote: "Divine Gurbani kirtan, shimmering Amrit Sarovar & world's largest community kitchen.",
    category: "temple",
  },
  Ayodhya: {
    image: "https://images.unsplash.com/photo-1667849357658-16bfa701851d?w=1200&auto=format&fit=crop&q=80",
    tag: "Shri Ram Janmabhoomi & Sacred Sarayu 🛕",
    joyQuote: "Ram Lalla darshan in pink stone temple, floating Sarayu diyas & holy Ram Rasoi.",
    category: "temple",
  },
  Tirupati: {
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1200&auto=format&fit=crop&q=80",
    tag: "Lord Venkateswara on Seven Hills 🛕",
    joyQuote: "Soul-stirring Balaji darshan, sweet laddu prasadam & Tarigonda Annadanam feast.",
    category: "temple",
  },
  Puri: {
    image: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1200&auto=format&fit=crop&q=80",
    tag: "Shri Jagannath Temple & 56 Bhog 🛕",
    joyQuote: "12th-century Kalinga sanctuary, earthen pot Mahaprasad & golden coastal breeze.",
    category: "temple",
  },
  Haridwar: {
    image: "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=1200&auto=format&fit=crop&q=80",
    tag: "Gateway to the Gods & Ganga Snan 🛕",
    joyQuote: "Brahma Kund holy dip, glowing Har Ki Pauri evening aarti & peaceful ashrams.",
    category: "temple",
  },
  Rishikesh: {
    image: "https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=1200&auto=format&fit=crop&q=80",
    tag: "Yoga Capital & Parmarth Niketan 🧘",
    joyQuote: "Himalayan river breeze, soothing meditation ashrams, suspension bridges & chanting.",
    category: "temple",
  },
  Shirdi: {
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1200&auto=format&fit=crop&q=80",
    tag: "Shri Sai Baba Samadhi & Faith 🛕",
    joyQuote: "Kakad aarti devotion, holy Dwarkamai sacred fire & world's largest solar kitchen.",
    category: "temple",
  },
  Mathura: {
    image: "https://images.unsplash.com/photo-1667849357658-16bfa701851d?w=1200&auto=format&fit=crop&q=80",
    tag: "Lord Krishna Birthplace & Prem Mandir 🛕",
    joyQuote: "Banke Bihari devotion, rainbow marble temple illuminations & sweet Mathura pedas.",
    category: "temple",
  },
  Vrindavan: {
    image: "https://images.unsplash.com/photo-1667849357658-16bfa701851d?w=1200&auto=format&fit=crop&q=80",
    tag: "Divine Vrindavan & Banke Bihari 🛕",
    joyQuote: "Evening Prem Mandir musical fountain, ISKCON aarti, and Radha Rani devotion.",
    category: "temple",
  },
  Kedarnath: {
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1200&auto=format&fit=crop&q=80",
    tag: "Supreme Himalayan Jyotirlinga 🏔️",
    joyQuote: "Snow-peaked Himalayan mountain shrine, alpine serenity & divine spiritual energy.",
    category: "temple",
  },
  Badrinath: {
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1200&auto=format&fit=crop&q=80",
    tag: "Sacred Nilkantha Peak & Char Dham 🛕",
    joyQuote: "Hot sulfur Tapt Kund bath, colorful temple facade & holy Alaknanda river views.",
    category: "temple",
  },
  Ujjain: {
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1200&auto=format&fit=crop&q=80",
    tag: "Mahakaleshwar Jyotirlinga & Bhasma Aarti 🛕",
    joyQuote: "Early morning sacred Bhasma Aarti, Shipra river ghats, and Mahakal Lok corridor.",
    category: "temple",
  },
  Madurai: {
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1200&auto=format&fit=crop&q=80",
    tag: "Meenakshi Amman Dravidian Splendor 🛕",
    joyQuote: "Towering colorful gopurams, Thousand Pillar Hall & aromatic jasmine flower markets.",
    category: "temple",
  },
  Rameswaram: {
    image: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1200&auto=format&fit=crop&q=80",
    tag: "Holy Island of Ramanathaswamy 🌊",
    joyQuote: "22 sacred theertham wells, world's longest carved temple corridor & Dhanushkodi beach.",
    category: "temple",
  },
  Somnath: {
    image: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1200&auto=format&fit=crop&q=80",
    tag: "First Jyotirlinga on Arabian Sea 🌊",
    joyQuote: "Oceanfront sandstone temple, evening laser sound-and-light show & holy Triveni Sangam.",
    category: "temple",
  },
  Dwarka: {
    image: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1200&auto=format&fit=crop&q=80",
    tag: "Lord Krishna Kingdom & Dwarkadhish 🛕",
    joyQuote: "Jagat Mandir 52-yard fluttering flag, holy Gomti Ghat snan & Bet Dwarka island boat ride.",
    category: "temple",
  },
  "Vaishno Devi": {
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1200&auto=format&fit=crop&q=80",
    tag: "Holy Trikuta Mountain Shrine 🏔️",
    joyQuote: "Jai Mata Di chants along the scenic hill trek, Ardhkuwari cave & divine Pindi darshan.",
    category: "temple",
  },
  "Bodh Gaya": {
    image: "https://images.unsplash.com/photo-1599824647306-03714dfbf62c?w=1200&auto=format&fit=crop&q=80",
    tag: "Sacred Bodhi Tree & Enlightenment 🛕",
    joyQuote: "Mahabodhi Temple UNESCO complex, giant Buddha statue, and tranquil international monasteries.",
    category: "temple",
  },

  // --- MAJOR INDIAN CITIES, FORTS & HERITAGE ---
  Lucknow: {
    image: "https://images.unsplash.com/photo-1627894006066-b45784157152?w=1200&auto=format&fit=crop&q=80",
    tag: "City of Nawabs, Rumi Darwaza & Kebabs 🏰",
    joyQuote: "Grand Bara Imambara labyrinth, intricate Chikankari embroidery & legendary Galouti kebabs.",
    category: "heritage",
  },
  Jaipur: {
    image: "https://images.unsplash.com/photo-1603288967912-32a22285e683?w=1200&auto=format&fit=crop&q=80",
    tag: "The Pink City & Regal Forts 🏰",
    joyQuote: "Intricate Hawa Mahal facade, sunset at Nahargarh Fort & royal Rajasthani thali feasts.",
    category: "heritage",
  },
  Udaipur: {
    image: "https://images.unsplash.com/photo-1615836245337-f5b9b2303f10?w=1200&auto=format&fit=crop&q=80",
    tag: "City of Lakes & White Marble Palaces 🏰",
    joyQuote: "Romantic Lake Pichola boat cruises, Jag Mandir views & royal courtyards of City Palace.",
    category: "heritage",
  },
  Agra: {
    image: "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=1200&auto=format&fit=crop&q=80",
    tag: "Home of the Monument of Love 🏛️",
    joyQuote: "Sunrise over the gleaming white marble Taj Mahal, red sandstone Agra Fort & sweet petha.",
    category: "heritage",
  },
  Delhi: {
    image: "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=1200&auto=format&fit=crop&q=80",
    tag: "Historic Capital & Culinary Melting Pot 🏛️",
    joyQuote: "Majestic India Gate lawn walks, Chandni Chowk street food adventures & Qutub Minar.",
    category: "heritage",
  },
  "New Delhi": {
    image: "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=1200&auto=format&fit=crop&q=80",
    tag: "Historic Capital & Culinary Melting Pot 🏛️",
    joyQuote: "Majestic India Gate lawn walks, Chandni Chowk street food adventures & Qutub Minar.",
    category: "heritage",
  },
  Mumbai: {
    image: "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=1200&auto=format&fit=crop&q=80",
    tag: "City of Dreams & Marine Drive 🏙️",
    joyQuote: "Sunset breeze at Marine Drive Queen's Necklace, Gateway of India & street food stalls.",
    category: "city",
  },
  Kolkata: {
    image: "https://images.unsplash.com/photo-1558431382-27e303142255?w=1200&auto=format&fit=crop&q=80",
    tag: "City of Joy, Culture & Sweet Treats 🎨",
    joyQuote: "Iconic Howrah Bridge over Hooghly river, Victoria Memorial gardens & soft warm rasgullas.",
    category: "heritage",
  },
  Bangalore: {
    image: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=1200&auto=format&fit=crop&q=80",
    tag: "Garden City & Tech Innovation 🌳",
    joyQuote: "Lush Lalbagh Botanical Gardens, Tudor-style Bangalore Palace & cozy craft cafes.",
    category: "city",
  },
  Bengaluru: {
    image: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=1200&auto=format&fit=crop&q=80",
    tag: "Garden City & Tech Innovation 🌳",
    joyQuote: "Lush Lalbagh Botanical Gardens, Tudor-style Bangalore Palace & cozy craft cafes.",
    category: "city",
  },
  Hyderabad: {
    image: "https://images.unsplash.com/photo-1605007493699-ce65834f8a00?w=1200&auto=format&fit=crop&q=80",
    tag: "City of Pearls & Royal Biryani 🏰",
    joyQuote: "Historic Charminar minarets, majestic Golconda Fort echoes & aromatic Dum Biryani.",
    category: "heritage",
  },
  Chennai: {
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1200&auto=format&fit=crop&q=80",
    tag: "Gateway of South India & Marina Beach 🌊",
    joyQuote: "Breezy walks along Marina Beach, classical Carnatic music & piping hot filter coffee.",
    category: "heritage",
  },
  Patna: {
    image: "https://images.unsplash.com/photo-1627894006066-b45784157152?w=1200&auto=format&fit=crop&q=80",
    tag: "Ancient Pataliputra & Ganga Riverfront 🏛️",
    joyQuote: "Historic beehive Golghar dome, holy Takht Sri Patna Sahib & evening Ganga aarti at NIT Ghat.",
    category: "heritage",
  },
  Jodhpur: {
    image: "https://images.unsplash.com/photo-1599824647306-03714dfbf62c?w=1200&auto=format&fit=crop&q=80",
    tag: "The Sun City & Blue Houses 🏰",
    joyQuote: "Towering Mehrangarh Fort ramparts, cobalt blue alleyways & crispy spicy pyaaz kachoris.",
    category: "heritage",
  },
  Jaisalmer: {
    image: "https://images.unsplash.com/photo-1609137144813-7d9921338f24?w=1200&auto=format&fit=crop&q=80",
    tag: "The Golden Fortress & Desert Dunes 🏜️",
    joyQuote: "Living yellow sandstone Sonar Qila, camel safaris on Sam Sand Dunes & starlit folk dances.",
    category: "heritage",
  },

  // --- MOUNTAINS & HILL STATIONS ---
  Shimla: {
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1200&auto=format&fit=crop&q=80",
    tag: "Queen of the Hills & Colonial Ridge ⛰️",
    joyQuote: "Strolls on The Ridge, Christ Church views, snow-capped Himalayan peaks & Kalka toy train.",
    category: "mountain",
  },
  Manali: {
    image: "https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=1200&auto=format&fit=crop&q=80",
    tag: "Valley of the Gods & Snow Adventures 🏔️",
    joyQuote: "Solang Valley paragliding, hot sulfur springs at Vashisht & cozy pine wood log cabins.",
    category: "mountain",
  },
  Kashmir: {
    image: "https://images.unsplash.com/photo-1598091383021-15ddea10925d?w=1200&auto=format&fit=crop&q=80",
    tag: "Paradise on Earth & Dal Lake 🛶",
    joyQuote: "Serene shikara boat glides, floating flower markets, snow in Gulmarg & warm Kahwa tea.",
    category: "mountain",
  },
  Srinagar: {
    image: "https://images.unsplash.com/photo-1598091383021-15ddea10925d?w=1200&auto=format&fit=crop&q=80",
    tag: "Paradise on Earth & Dal Lake 🛶",
    joyQuote: "Serene shikara boat glides, floating flower markets, snow in Gulmarg & warm Kahwa tea.",
    category: "mountain",
  },
  Ladakh: {
    image: "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?w=1200&auto=format&fit=crop&q=80",
    tag: "Land of High Passes & Pangong Lake 🏔️",
    joyQuote: "Color-changing azure Pangong Tso waters, ancient hilltop gompas & pristine high mountain air.",
    category: "mountain",
  },
  Leh: {
    image: "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?w=1200&auto=format&fit=crop&q=80",
    tag: "Land of High Passes & Pangong Lake 🏔️",
    joyQuote: "Color-changing azure Pangong Tso waters, ancient hilltop gompas & pristine high mountain air.",
    category: "mountain",
  },
  Munnar: {
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=1200&auto=format&fit=crop&q=80",
    tag: "Rolling Emerald Tea Hills & Mist 🍃",
    joyQuote: "Fragrant tea plantation treks, misty valley sunrise viewpoints & fresh cardamom spice air.",
    category: "mountain",
  },
  Ooty: {
    image: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=1200&auto=format&fit=crop&q=80",
    tag: "Nilgiri Mountain Jewel & Toy Train 🚂",
    joyQuote: "Historic Nilgiri Mountain Railway ride, Botanical Gardens blooming & cool lake boating.",
    category: "mountain",
  },
  Darjeeling: {
    image: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=1200&auto=format&fit=crop&q=80",
    tag: "Queen of Hills & Kanchenjunga Sunrise ⛰️",
    joyQuote: "Golden sunrise over Mount Kanchenjunga from Tiger Hill & world-famous muscatel black tea.",
    category: "mountain",
  },

  // --- BEACHES & ISLANDS ---
  Goa: {
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=1200&auto=format&fit=crop&q=80",
    tag: "Tropical Coastal Bliss 🌴",
    joyQuote: "Golden beach sunsets, Portuguese villas, ocean waves & fresh seafood feasts.",
    category: "beach",
  },
  Kerala: {
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=1200&auto=format&fit=crop&q=80",
    tag: "God's Own Country & Backwaters 🌴",
    joyQuote: "Alleppey houseboat cruises on tranquil palm-fringed canals & Ayurvedic rejuvenation.",
    category: "nature",
  },
  Andaman: {
    image: "https://images.unsplash.com/photo-1589553416260-f586c8f1514f?w=1200&auto=format&fit=crop&q=80",
    tag: "Turquoise Radhanagar Beach & Coral Reefs 🏖️",
    joyQuote: "Powder-soft white sands, vibrant coral scuba diving & sunset over Havelock Island.",
    category: "beach",
  },

  // --- WORLD FAMOUS DESTINATIONS ---
  Paris: {
    image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&auto=format&fit=crop&q=80",
    tag: "City of Light & Romance 🥐",
    joyQuote: "Timeless elegance, warm croissants, sparkling Eiffel nights & Seine breezes.",
    category: "city",
  },
  Tokyo: {
    image: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=1200&auto=format&fit=crop&q=80",
    tag: "Futuristic Wonder & Edo Tradition 🌸",
    joyQuote: "Vibrant neon, ancient peaceful shrines, sizzling street eats & ramen alleys.",
    category: "city",
  },
  Rome: {
    image: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=1200&auto=format&fit=crop&q=80",
    tag: "The Eternal City 🏛️",
    joyQuote: "Sunlit piazzas, ancient gladiators, handmade pasta & artisan gelato.",
    category: "city",
  },
  Bali: {
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&auto=format&fit=crop&q=80",
    tag: "Island of the Gods 🏖️",
    joyQuote: "Misty jungle waterfalls, sacred temples, soothing massages & surf beaches.",
    category: "beach",
  },
  Dubai: {
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&auto=format&fit=crop&q=80",
    tag: "City of Golden Dreams 🏙️",
    joyQuote: "Towering Burj Khalifa, golden desert safaris, luxury marinas & souk treasures.",
    category: "city",
  },
  London: {
    image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1200&auto=format&fit=crop&q=80",
    tag: "Royal Heritage & Culture 🌉",
    joyQuote: "Big Ben chime, royal palaces, world-class theatre, and cozy riverside pubs.",
    category: "city",
  },
  Lisbon: {
    image: "https://images.unsplash.com/photo-1509840841025-9088ba78a826?w=1200&auto=format&fit=crop&q=80",
    tag: "Sun-Drenched Coastal Jewel 🌊",
    joyQuote: "Charming yellow Tram 28, sweet Pastéis de Belém & hilltop panoramic miradouros.",
    category: "city",
  },
  "New York": {
    image: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1200&auto=format&fit=crop&q=80",
    tag: "The Empire Metropolis 🗽",
    joyQuote: "Broadway energy, strolls in Central Park, rooftop sunsets & world gastronomy.",
    category: "city",
  },
  Singapore: {
    image: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=1200&auto=format&fit=crop&q=80",
    tag: "Lion City & Gardens by the Bay 🌺",
    joyQuote: "Illuminated Supertree Grove, Marina Bay Sands skyline & hawker center satay.",
    category: "city",
  },
  Bangkok: {
    image: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=1200&auto=format&fit=crop&q=80",
    tag: "City of Golden Temples & Night Markets 🛕",
    joyQuote: "Wat Arun on Chao Phraya river, Grand Palace jade Buddha & Pad Thai street carts.",
    category: "city",
  },
  Maldives: {
    image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1200&auto=format&fit=crop&q=80",
    tag: "Tropical Overwater Lagoon Paradise 🏝️",
    joyQuote: "Turquoise coral lagoons, private wooden overwater villas & glowing sunsets.",
    category: "beach",
  },
  Switzerland: {
    image: "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=1200&auto=format&fit=crop&q=80",
    tag: "Alpine Peaks & Crystal Lakes 🏔️",
    joyQuote: "Matterhorn mountain views, emerald alpine lakes, Swiss chocolate & fondue dinners.",
    category: "mountain",
  },
};

/**
 * Intelligent helper to resolve authentic destination photos, tags, and joy quotes
 * with intelligent fallback for any place in the world.
 */
export function getDestinationPhotoInfo(destination: string): DestinationInfo {
  if (!destination) {
    return {
      image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&auto=format&fit=crop&q=80",
      tag: "Dream Journey & Happiness ✈️",
      joyQuote: "Explore signature landmarks, authentic flavors, and create unforgettable joyful memories.",
      category: "city",
    };
  }

  // 1. Direct exact lookup
  if (REAL_DESTINATION_PHOTOS[destination]) {
    return REAL_DESTINATION_PHOTOS[destination];
  }

  // 2. Case-insensitive / partial match lookup
  const cleanDest = destination.trim().toLowerCase();
  for (const [name, info] of Object.entries(REAL_DESTINATION_PHOTOS)) {
    if (cleanDest.includes(name.toLowerCase()) || name.toLowerCase().includes(cleanDest)) {
      return info;
    }
  }

  // 3. Keyword / Category heuristic inference for any unlisted city
  if (
    cleanDest.includes("temple") ||
    cleanDest.includes("mandir") ||
    cleanDest.includes("dham") ||
    cleanDest.includes("ghat") ||
    cleanDest.includes("ashram") ||
    cleanDest.includes("jyotirlinga")
  ) {
    return {
      image: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=1200&auto=format&fit=crop&q=80",
      tag: `Sacred ${destination} Darshan & Peace 🛕`,
      joyQuote: `Spiritual blessings, sacred temple bells, peaceful prayer moments, and divine serenity in ${destination}.`,
      category: "temple",
    };
  }

  if (
    cleanDest.includes("hill") ||
    cleanDest.includes("mountain") ||
    cleanDest.includes("peak") ||
    cleanDest.includes("valley") ||
    cleanDest.includes("snow")
  ) {
    return {
      image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1200&auto=format&fit=crop&q=80",
      tag: `Scenic ${destination} Mountain Escape ⛰️`,
      joyQuote: `Crisp alpine breeze, panoramic mountain lookouts, scenic hiking trails, and peaceful valleys in ${destination}.`,
      category: "mountain",
    };
  }

  if (
    cleanDest.includes("beach") ||
    cleanDest.includes("island") ||
    cleanDest.includes("coast") ||
    cleanDest.includes("sea")
  ) {
    return {
      image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=1200&auto=format&fit=crop&q=80",
      tag: `Sunny ${destination} Coastal Getaway 🌴`,
      joyQuote: `Golden sunsets, calming ocean breezes, fresh seafood delicacies, and warm sandy strolls in ${destination}.`,
      category: "beach",
    };
  }

  if (
    cleanDest.includes("fort") ||
    cleanDest.includes("palace") ||
    cleanDest.includes("mahal") ||
    cleanDest.includes("heritage")
  ) {
    return {
      image: "https://images.unsplash.com/photo-1603288967912-32a22285e683?w=1200&auto=format&fit=crop&q=80",
      tag: `Royal ${destination} Heritage & Architecture 🏰`,
      joyQuote: `Centuries of majestic history, royal courtyards, vibrant artisanal markets, and timeless wonder in ${destination}.`,
      category: "heritage",
    };
  }

  // 4. Default high-aesthetic authentic city landscape for any world city
  return {
    image: "https://images.unsplash.com/photo-1477959858617-67f30bc75b82?w=1200&auto=format&fit=crop&q=80",
    tag: `Explore ${destination} ✨`,
    joyQuote: `Discover top landmarks, authentic local food markets, charming viewpoints, and joyful memories in ${destination}.`,
    category: "city",
  };
}
