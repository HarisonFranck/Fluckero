export type AvatarCategory =
  | 'tech'
  | 'botanique'
  | 'geometrie'
  | 'constellation'
  | 'architecture'
  | 'silhouette';

export interface PresetAvatar {
  id: string;
  index: number;
  src: string;
  category: AvatarCategory;
  nameFr: string;
  nameEn: string;
  accentHex: string;
}

export const AVATAR_CATEGORIES: Array<{
  id: 'all' | AvatarCategory;
  labelFr: string;
  labelEn: string;
}> = [
  { id: 'all', labelFr: 'Tous (70)', labelEn: 'All (70)' },
  { id: 'tech', labelFr: 'Tech & IA', labelEn: 'Tech & AI' },
  { id: 'botanique', labelFr: 'Botanique', labelEn: 'Botanical' },
  { id: 'geometrie', labelFr: 'Géométrie', labelEn: 'Geometry' },
  { id: 'constellation', labelFr: 'Astres', labelEn: 'Celestial' },
  { id: 'architecture', labelFr: 'Architecture', labelEn: 'Architecture' },
  { id: 'silhouette', labelFr: 'Silhouettes', labelEn: 'Silhouettes' },
];

export const PRESET_AVATARS: PresetAvatar[] = [
  // 1-10: Botanique
  { id: 'avatar-01', index: 1, src: '/avatars/avatar-01.svg', category: 'botanique', nameFr: 'Feuille Émeraude', nameEn: 'Emerald Leaf', accentHex: '#133D2A' },
  { id: 'avatar-02', index: 2, src: '/avatars/avatar-02.svg', category: 'botanique', nameFr: 'Brise de Menthe', nameEn: 'Mint Breeze', accentHex: '#2E6F54' },
  { id: 'avatar-03', index: 3, src: '/avatars/avatar-03.svg', category: 'botanique', nameFr: 'Herbier Sauge', nameEn: 'Sage Herbarium', accentHex: '#4A7C59' },
  { id: 'avatar-04', index: 4, src: '/avatars/avatar-04.svg', category: 'botanique', nameFr: 'Bourgeon Doré', nameEn: 'Golden Bud', accentHex: '#B68938' },
  { id: 'avatar-05', index: 5, src: '/avatars/avatar-05.svg', category: 'botanique', nameFr: 'Canopée Sereine', nameEn: 'Serene Canopy', accentHex: '#1F513B' },
  { id: 'avatar-06', index: 6, src: '/avatars/avatar-06.svg', category: 'botanique', nameFr: 'Ginkgo Minimal', nameEn: 'Minimal Ginkgo', accentHex: '#3A6B5C' },
  { id: 'avatar-07', index: 7, src: '/avatars/avatar-07.svg', category: 'botanique', nameFr: 'Fougère d’Ombre', nameEn: 'Shadow Fern', accentHex: '#254441' },
  { id: 'avatar-08', index: 8, src: '/avatars/avatar-08.svg', category: 'botanique', nameFr: 'Nymphéa Clair', nameEn: 'Clear Waterlily', accentHex: '#4E8078' },
  { id: 'avatar-09', index: 9, src: '/avatars/avatar-09.svg', category: 'botanique', nameFr: 'Rameau Terracotta', nameEn: 'Terracotta Branch', accentHex: '#A6543E' },
  { id: 'avatar-10', index: 10, src: '/avatars/avatar-10.svg', category: 'botanique', nameFr: 'Lichen Nordique', nameEn: 'Nordic Lichen', accentHex: '#517664' },

  // 11-20: Géométrie
  { id: 'avatar-11', index: 11, src: '/avatars/avatar-11.svg', category: 'geometrie', nameFr: 'Prisme Alpin', nameEn: 'Alpine Prism', accentHex: '#1D4E3B' },
  { id: 'avatar-12', index: 12, src: '/avatars/avatar-12.svg', category: 'geometrie', nameFr: 'Arc Bauhaus', nameEn: 'Bauhaus Arch', accentHex: '#B65A3A' },
  { id: 'avatar-13', index: 13, src: '/avatars/avatar-13.svg', category: 'geometrie', nameFr: 'Tangram Sable', nameEn: 'Sand Tangram', accentHex: '#8C6D46' },
  { id: 'avatar-14', index: 14, src: '/avatars/avatar-14.svg', category: 'geometrie', nameFr: 'Cadran Solaire', nameEn: 'Sundial Arc', accentHex: '#C2842E' },
  { id: 'avatar-15', index: 15, src: '/avatars/avatar-15.svg', category: 'geometrie', nameFr: 'Mosaïque Ardoise', nameEn: 'Slate Mosaic', accentHex: '#2F4858' },
  { id: 'avatar-16', index: 16, src: '/avatars/avatar-16.svg', category: 'geometrie', nameFr: 'Diagonale Cobalt', nameEn: 'Cobalt Diagonal', accentHex: '#2D4B73' },
  { id: 'avatar-17', index: 17, src: '/avatars/avatar-17.svg', category: 'geometrie', nameFr: 'Ellipses Croisées', nameEn: 'Crossed Ellipses', accentHex: '#356859' },
  { id: 'avatar-18', index: 18, src: '/avatars/avatar-18.svg', category: 'geometrie', nameFr: 'Losange Cuivre', nameEn: 'Copper Diamond', accentHex: '#9A5B3E' },
  { id: 'avatar-19', index: 19, src: '/avatars/avatar-19.svg', category: 'geometrie', nameFr: 'Trame Équilibre', nameEn: 'Balance Grid', accentHex: '#3B5249' },
  { id: 'avatar-20', index: 20, src: '/avatars/avatar-20.svg', category: 'geometrie', nameFr: 'Sphère Scindée', nameEn: 'Split Sphere', accentHex: '#4F5D75' },

  // 21-30: Constellation / Astres
  { id: 'avatar-21', index: 21, src: '/avatars/avatar-21.svg', category: 'constellation', nameFr: 'Éclipse Verte', nameEn: 'Green Eclipse', accentHex: '#133D2A' },
  { id: 'avatar-22', index: 22, src: '/avatars/avatar-22.svg', category: 'constellation', nameFr: 'Orbite Polaire', nameEn: 'Polar Orbit', accentHex: '#294C60' },
  { id: 'avatar-23', index: 23, src: '/avatars/avatar-23.svg', category: 'constellation', nameFr: 'Boussole Nord', nameEn: 'North Compass', accentHex: '#2A5C4A' },
  { id: 'avatar-24', index: 24, src: '/avatars/avatar-24.svg', category: 'constellation', nameFr: 'Croissant d’Aube', nameEn: 'Dawn Crescent', accentHex: '#B87D3B' },
  { id: 'avatar-25', index: 25, src: '/avatars/avatar-25.svg', category: 'constellation', nameFr: 'Nébuleuse Indigo', nameEn: 'Indigo Nebula', accentHex: '#33426B' },
  { id: 'avatar-26', index: 26, src: '/avatars/avatar-26.svg', category: 'constellation', nameFr: 'Anneaux de Saturne', nameEn: 'Saturn Rings', accentHex: '#526B5E' },
  { id: 'avatar-27', index: 27, src: '/avatars/avatar-27.svg', category: 'constellation', nameFr: 'Solstice Calme', nameEn: 'Calm Solstice', accentHex: '#A85F42' },
  { id: 'avatar-28', index: 28, src: '/avatars/avatar-28.svg', category: 'constellation', nameFr: 'Zénith Astral', nameEn: 'Astral Zenith', accentHex: '#1F4052' },
  { id: 'avatar-29', index: 29, src: '/avatars/avatar-29.svg', category: 'constellation', nameFr: 'Onde Gravitation', nameEn: 'Gravity Wave', accentHex: '#3E6B5C' },
  { id: 'avatar-30', index: 30, src: '/avatars/avatar-30.svg', category: 'constellation', nameFr: 'Astrolabe Doré', nameEn: 'Golden Astrolabe', accentHex: '#7A6332' },

  // 31-40: Architecture
  { id: 'avatar-31', index: 31, src: '/avatars/avatar-31.svg', category: 'architecture', nameFr: 'Portail Minimal', nameEn: 'Minimal Portal', accentHex: '#1D4433' },
  { id: 'avatar-32', index: 32, src: '/avatars/avatar-32.svg', category: 'architecture', nameFr: 'Colonnade Claire', nameEn: 'Bright Colonnade', accentHex: '#5B7065' },
  { id: 'avatar-33', index: 33, src: '/avatars/avatar-33.svg', category: 'architecture', nameFr: 'Pont Suspendu', nameEn: 'Bridge Span', accentHex: '#355070' },
  { id: 'avatar-34', index: 34, src: '/avatars/avatar-34.svg', category: 'architecture', nameFr: 'Monolithe Cube', nameEn: 'Cube Monolith', accentHex: '#2B4C3F' },
  { id: 'avatar-35', index: 35, src: '/avatars/avatar-35.svg', category: 'architecture', nameFr: 'Voûte Terracotta', nameEn: 'Terracotta Vault', accentHex: '#9E533B' },
  { id: 'avatar-36', index: 36, src: '/avatars/avatar-36.svg', category: 'architecture', nameFr: 'Atrium Lumière', nameEn: 'Light Atrium', accentHex: '#416A59' },
  { id: 'avatar-37', index: 37, src: '/avatars/avatar-37.svg', category: 'architecture', nameFr: 'Escalier Horizon', nameEn: 'Horizon Steps', accentHex: '#465769' },
  { id: 'avatar-38', index: 38, src: '/avatars/avatar-38.svg', category: 'architecture', nameFr: 'Pavillon Origami', nameEn: 'Origami Pavilion', accentHex: '#7C6A46' },
  { id: 'avatar-39', index: 39, src: '/avatars/avatar-39.svg', category: 'architecture', nameFr: 'Tour Vérité', nameEn: 'Veritas Tower', accentHex: '#284B63' },
  { id: 'avatar-40', index: 40, src: '/avatars/avatar-40.svg', category: 'architecture', nameFr: 'Cloître Vert', nameEn: 'Green Cloister', accentHex: '#184A36' },

  // 41-50: Silhouettes abstraites
  { id: 'avatar-41', index: 41, src: '/avatars/avatar-41.svg', category: 'silhouette', nameFr: 'Profil Émeraude', nameEn: 'Emerald Profile', accentHex: '#133D2A' },
  { id: 'avatar-42', index: 42, src: '/avatars/avatar-42.svg', category: 'silhouette', nameFr: 'Buste Serein', nameEn: 'Serene Bust', accentHex: '#355E4B' },
  { id: 'avatar-43', index: 43, src: '/avatars/avatar-43.svg', category: 'silhouette', nameFr: 'Double Facette', nameEn: 'Dual Facet', accentHex: '#324B68' },
  { id: 'avatar-44', index: 44, src: '/avatars/avatar-44.svg', category: 'silhouette', nameFr: 'Totem Ambre', nameEn: 'Amber Totem', accentHex: '#B07634' },
  { id: 'avatar-45', index: 45, src: '/avatars/avatar-45.svg', category: 'silhouette', nameFr: 'Masque Lin', nameEn: 'Linen Mask', accentHex: '#5E6D61' },
  { id: 'avatar-46', index: 46, src: '/avatars/avatar-46.svg', category: 'silhouette', nameFr: 'Penseur Calme', nameEn: 'Calm Thinker', accentHex: '#2A4D41' },
  { id: 'avatar-47', index: 47, src: '/avatars/avatar-47.svg', category: 'silhouette', nameFr: 'Esprit Ocre', nameEn: 'Ochre Mind', accentHex: '#9E5A40' },
  { id: 'avatar-48', index: 48, src: '/avatars/avatar-48.svg', category: 'silhouette', nameFr: 'Voile Ardoise', nameEn: 'Slate Veil', accentHex: '#3D5266' },
  { id: 'avatar-49', index: 49, src: '/avatars/avatar-49.svg', category: 'silhouette', nameFr: 'Écho Pastel', nameEn: 'Pastel Echo', accentHex: '#487A68' },
  { id: 'avatar-50', index: 50, src: '/avatars/avatar-50.svg', category: 'silhouette', nameFr: 'Emblème Anonyme', nameEn: 'Anonymous Emblem', accentHex: '#1B3B2E' },

  // 51-70: Tech & IA
  { id: 'avatar-51', index: 51, src: '/avatars/avatar-51.svg', category: 'tech', nameFr: 'Balise Code', nameEn: 'Code Brackets', accentHex: '#112229' },
  { id: 'avatar-52', index: 52, src: '/avatars/avatar-52.svg', category: 'tech', nameFr: 'Réseau Neuronal', nameEn: 'Neural Network', accentHex: '#15263B' },
  { id: 'avatar-53', index: 53, src: '/avatars/avatar-53.svg', category: 'tech', nameFr: 'Invite Terminal', nameEn: 'Terminal Prompt', accentHex: '#132920' },
  { id: 'avatar-54', index: 54, src: '/avatars/avatar-54.svg', category: 'tech', nameFr: 'Circuit Imprimé', nameEn: 'PCB Circuit', accentHex: '#1F2933' },
  { id: 'avatar-55', index: 55, src: '/avatars/avatar-55.svg', category: 'tech', nameFr: 'Noeud Cloud', nameEn: 'Cloud Stack', accentHex: '#1B435E' },
  { id: 'avatar-56', index: 56, src: '/avatars/avatar-56.svg', category: 'tech', nameFr: 'Base de Données', nameEn: 'Data Ledger', accentHex: '#133D2A' },
  { id: 'avatar-57', index: 57, src: '/avatars/avatar-57.svg', category: 'tech', nameFr: 'Processeur Silicium', nameEn: 'Silicon Core', accentHex: '#182334' },
  { id: 'avatar-58', index: 58, src: '/avatars/avatar-58.svg', category: 'tech', nameFr: 'Bouclier Cyber', nameEn: 'Cyber Shield', accentHex: '#123426' },
  { id: 'avatar-59', index: 59, src: '/avatars/avatar-59.svg', category: 'tech', nameFr: 'Matrice Binaire', nameEn: 'Binary Matrix', accentHex: '#1E2235' },
  { id: 'avatar-60', index: 60, src: '/avatars/avatar-60.svg', category: 'tech', nameFr: 'Maillage API', nameEn: 'API Mesh', accentHex: '#1E4C52' },
  { id: 'avatar-61', index: 61, src: '/avatars/avatar-61.svg', category: 'tech', nameFr: 'Branche Git', nameEn: 'Git Branch', accentHex: '#184632' },
  { id: 'avatar-62', index: 62, src: '/avatars/avatar-62.svg', category: 'tech', nameFr: 'Qubit Quantique', nameEn: 'Quantum Qubit', accentHex: '#1A2538' },
  { id: 'avatar-63', index: 63, src: '/avatars/avatar-63.svg', category: 'tech', nameFr: 'Cluster Serveur', nameEn: 'Server Cluster', accentHex: '#232931' },
  { id: 'avatar-64', index: 64, src: '/avatars/avatar-64.svg', category: 'tech', nameFr: 'Radar Télémétrie', nameEn: 'Telemetry Radar', accentHex: '#132E2A' },
  { id: 'avatar-65', index: 65, src: '/avatars/avatar-65.svg', category: 'tech', nameFr: 'Cube Vectoriel', nameEn: 'Vector Wireframe', accentHex: '#243D5C' },
  { id: 'avatar-66', index: 66, src: '/avatars/avatar-66.svg', category: 'tech', nameFr: 'Verrou Zero-Knowledge', nameEn: 'Zero-Knowledge Lock', accentHex: '#24202C' },
  { id: 'avatar-67', index: 67, src: '/avatars/avatar-67.svg', category: 'tech', nameFr: 'Spectre Signal', nameEn: 'Signal Spectrum', accentHex: '#162C38' },
  { id: 'avatar-68', index: 68, src: '/avatars/avatar-68.svg', category: 'tech', nameFr: 'Porte Logique', nameEn: 'Logic Gate', accentHex: '#1C4735' },
  { id: 'avatar-69', index: 69, src: '/avatars/avatar-69.svg', category: 'tech', nameFr: 'Lien Edge Satellite', nameEn: 'Edge Satellite', accentHex: '#1C2938' },
  { id: 'avatar-70', index: 70, src: '/avatars/avatar-70.svg', category: 'tech', nameFr: 'Noyau DeepTech', nameEn: 'DeepTech Core', accentHex: '#113325' },
];

export function filterPresetAvatars(
  category: 'all' | AvatarCategory,
  query = ''
): PresetAvatar[] {
  const cleanQuery = query.trim().toLowerCase();
  return PRESET_AVATARS.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!cleanQuery) return true;
    return (
      item.nameFr.toLowerCase().includes(cleanQuery) ||
      item.nameEn.toLowerCase().includes(cleanQuery) ||
      item.category.toLowerCase().includes(cleanQuery)
    );
  });
}

export function pickRandomPresetAvatar(
  excludeSrc?: string | null,
  category: 'all' | AvatarCategory = 'all'
): PresetAvatar {
  const pool = category === 'all' ? PRESET_AVATARS : PRESET_AVATARS.filter((a) => a.category === category);
  const candidates = excludeSrc ? pool.filter((a) => a.src !== excludeSrc) : pool;
  const activePool = candidates.length > 0 ? candidates : PRESET_AVATARS;
  const idx = Math.floor(Math.random() * activePool.length);
  return activePool[idx];
}

export function getPresetAvatarBySrc(src?: string | null): PresetAvatar | undefined {
  if (!src) return undefined;
  return PRESET_AVATARS.find((item) => item.src === src);
}
