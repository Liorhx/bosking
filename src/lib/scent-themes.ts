export interface ScentTheme {
  accentHex: string;
  lightHex: string;
  badgeBg: string;
  borderHex: string;
  glowBg: string;
  heroBg: string;
  moodLabel: string;
  auraTag: string;
  auraLine: string;
  editorialImage: string;
}

export const SCENT_THEMES: Record<string, ScentTheme> = {
  "boskin-sniper": {
    accentHex: "#C8A46B",
    lightHex: "#EAD09A",
    badgeBg: "rgba(200, 164, 107, 0.14)",
    borderHex: "rgba(200, 164, 107, 0.55)",
    glowBg: "rgba(200, 164, 107, 0.22)",
    heroBg:
      "radial-gradient(circle at 65% 35%, rgba(62, 44, 21, 0.85) 0%, #0b0a09 68%)",
    moodLabel: "Smoked Oud · Tactical Amber",
    auraTag: "Silent Dominance",
    auraLine: "Walk in silent. Own the entire room.",
    editorialImage: "/blends/sniper/blend-smoked-oud.jpg",
  },
  "boskin-phantom": {
    accentHex: "#8EB4D8",
    lightHex: "#DCEAF7",
    badgeBg: "rgba(142, 180, 216, 0.14)",
    borderHex: "rgba(142, 180, 216, 0.55)",
    glowBg: "rgba(142, 180, 216, 0.22)",
    heroBg:
      "radial-gradient(circle at 65% 35%, rgba(22, 42, 62, 0.9) 0%, #090b0e 68%)",
    moodLabel: "Moonlit Silver · Crisp Iris",
    auraTag: "Cold Mystery",
    auraLine: "Cool presence. Impossible to ignore.",
    editorialImage: "/blends/phantom/blend-scale.jpg",
  },
  "boskin-venom": {
    accentHex: "#34D399",
    lightHex: "#A7F3D0",
    badgeBg: "rgba(52, 211, 153, 0.14)",
    borderHex: "rgba(52, 211, 153, 0.55)",
    glowBg: "rgba(52, 211, 153, 0.2)",
    heroBg:
      "radial-gradient(circle at 65% 35%, rgba(14, 54, 40, 0.9) 0%, #070b09 68%)",
    moodLabel: "Emerald Noir · Spiced Leather",
    auraTag: "Fearless Edge",
    auraLine: "Dark spice that leaves a mark.",
    editorialImage: "/blends/venom/long-lasting-splash.jpg",
  },
  "boskin-royal": {
    accentHex: "#FB7185",
    lightHex: "#FDE68A",
    badgeBg: "rgba(251, 113, 133, 0.15)",
    borderHex: "rgba(251, 113, 133, 0.55)",
    glowBg: "rgba(251, 113, 133, 0.22)",
    heroBg:
      "radial-gradient(circle at 65% 35%, rgba(68, 17, 30, 0.9) 0%, #0b0708 68%)",
    moodLabel: "Imperial Rose · Molten Oud",
    auraTag: "Crown Energy",
    auraLine: "Command respect without saying a word.",
    editorialImage: "/blends/royal/blend-two-bottle.jpg",
  },
  "boskin-syndicate": {
    accentHex: "#EA580C",
    lightHex: "#FED7AA",
    badgeBg: "rgba(234, 88, 12, 0.16)",
    borderHex: "rgba(234, 88, 12, 0.55)",
    glowBg: "rgba(234, 88, 12, 0.22)",
    heroBg:
      "radial-gradient(circle at 65% 35%, rgba(66, 23, 10, 0.9) 0%, #0b0807 68%)",
    moodLabel: "Crimson Amber · Aged Agarwood",
    auraTag: "Underworld Boss",
    auraLine: "Power in silence. Dominance in the air.",
    editorialImage: "/blends/sniper/blend-smoked-oud.jpg",
  },
  "boskin-mirage": {
    accentHex: "#A855F7",
    lightHex: "#E9D5FF",
    badgeBg: "rgba(168, 85, 247, 0.15)",
    borderHex: "rgba(168, 85, 247, 0.55)",
    glowBg: "rgba(168, 85, 247, 0.22)",
    heroBg:
      "radial-gradient(circle at 65% 35%, rgba(44, 20, 74, 0.9) 0%, #09070e 68%)",
    moodLabel: "Spiced Cinnamon · Velvet Dates",
    auraTag: "Desert Illusion",
    auraLine: "Warm temptation wrapped in twilight mystery.",
    editorialImage: "/blends/royal/blend-ingredients.jpg",
  },
  "boskin-trio-collection": {
    accentHex: "#C8A46B",
    lightHex: "#EAD09A",
    badgeBg: "rgba(200, 164, 107, 0.15)",
    borderHex: "rgba(200, 164, 107, 0.6)",
    glowBg: "rgba(200, 164, 107, 0.24)",
    heroBg:
      "radial-gradient(circle at 65% 35%, rgba(62, 44, 21, 0.85) 0%, #0b0a09 68%)",
    moodLabel: "Pick Any 3 of 4 · Signature Trio",
    auraTag: "Signature Trio",
    auraLine: "Three distinct moods. Unmatched presence.",
    editorialImage: "/editorial/ingredients-flatlay.jpg",
  },
};

const VARIANT_IMAGES: Record<string, Record<string, string>> = {
  "boskin-royal": {
    "30ml": "/perfumes/boskin-royal-30ml.webp",
    "50ml": "/perfumes/boskin-royal.webp",
  },
  "boskin-phantom": {
    "30ml": "/perfumes/boskin-phantom-30ml.webp",
    "50ml": "/perfumes/boskin-phantom.webp",
  },
  "boskin-sniper": {
    "30ml": "/perfumes/boskin-sniper-30ml.webp",
    "50ml": "/perfumes/boskin-sniper.webp",
  },
  "boskin-venom": {
    "30ml": "/perfumes/boskin-venom-30ml.webp",
    "50ml": "/perfumes/boskin-venom.webp",
  },
};

export function resolveVariantImageUrl(
  slug: string,
  sizeMl: string | undefined,
  fallbackUrl: string,
  variantImageUrl?: string | null
): string {
  if (variantImageUrl) return variantImageUrl;
  const key = (sizeMl || "").trim().toLowerCase();
  return VARIANT_IMAGES[slug]?.[key] || fallbackUrl;
}

export function getScentTheme(slug: string): ScentTheme {
  return SCENT_THEMES[slug] || SCENT_THEMES["boskin-sniper"];
}
