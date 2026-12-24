export const asset = (name: string) => `/sites/bovant/${name}`;

export const products = [
  { name: "NIKE SB Low Jarritos", slug: "nike-sb-low-jarritos", image: "jarritos", old: "1,000.00", price: "599.00" },
  { name: "NIKE SB white", slug: "nike-sb-dunk", image: "white", old: "1,000.00", price: "599.00" },
  { name: "Nike SB PANDA", slug: "nike-sb-panda", image: "panda", old: "1,000.00", price: "599.00" },
  { name: "NIKE SB DUNK GREY", slug: "nike-sb-dunk-grey", image: "grey", old: "1,000.00", price: "599.00" },
  { name: "NIKE AIRFORCE PREMIUM 1", slug: "nike-airforce-premium-2", image: "airforce", old: "", price: "799.00" },
  { name: "Adidas Campus Black ( with box )", slug: "adidas-campus", image: "campus", old: "1,200.00", price: "999.00" },
];

export const collections = [
  { name: "New Arrival", slug: "new-arrival", image: "new-arrival.jpg" },
  { name: "Shoes Mirror Original", slug: "shoes-mirror-original", image: "mirror.jpg" },
  { name: "New Balance", slug: "new-balance", image: "new-balance.jpg" },
  { name: "AirForce", slug: "airforce", image: "airforce-collection.jpg" },
];

export const socials = [
  { name: "Facebook", icon: "facebook", href: "https://www.facebook.com/profile.php?id=100087893277430" },
  { name: "Instagram", icon: "instagram", href: "https://www.instagram.com/bovant1?igsh=MTYzYjNpdzFoeGVjcQ==" },
  { name: "TikTok", icon: "tiktok", href: "https://www.tiktok.com/@shopbovantt" },
] as const;
