import { SkillType } from '../types';

export interface DomainCatalogItem {
  id: number;
  fr: string;
  en: string;
}

export interface SkillCategoryCatalogItem {
  id: number;
  key: 'all' | 'tech' | 'produit' | 'rh';
  fr: string;
  en: string;
}

export interface SkillCatalogItem {
  id: number;
  categoryId: number;
  category: 'tech' | 'produit' | 'rh';
  fr: string;
  en: string;
  skillType: SkillType;
}

export interface SectorCatalogItem {
  id: number;
  fr: string;
  en: string;
}

export interface IntentionCatalogItem {
  id: number;
  fr: string;
  en: string;
}

/** Maps to public.professional_domains */
export const DOMAIN_CATALOG: DomainCatalogItem[] = [
  { id: 1, fr: 'Développement & Ingénierie Logicielle', en: 'Software Engineering & Development' },
  { id: 2, fr: 'Intelligence Artificielle, ML & Data', en: 'Artificial Intelligence, ML & Data' },
  { id: 3, fr: 'Architecture Cloud, DevOps & MLOps', en: 'Cloud Architecture, DevOps & MLOps' },
  { id: 4, fr: 'Design Produit & Expérience Utilisateur', en: 'Product Design & UX' },
  { id: 5, fr: 'Product Management & Opérations', en: 'Product Management & Operations' },
  { id: 6, fr: 'Ressources Humaines & Leadership (RH / DRH)', en: 'Human Resources & Leadership (HR / CHRO)' },
  { id: 7, fr: 'Stratégie, R&D & Direction Générale', en: 'Strategy, R&D & Executive Leadership' },
  { id: 8, fr: 'Cybersécurité & Gouvernance', en: 'Cybersecurity & Governance' },
];

/** Maps to public.skill_categories */
export const SKILL_CATEGORIES: SkillCategoryCatalogItem[] = [
  { id: 0, key: 'all', fr: 'Toutes', en: 'All' },
  { id: 1, key: 'tech', fr: 'Tech, Data & IA', en: 'Tech, Data & AI' },
  { id: 2, key: 'produit', fr: 'Produit & Ops', en: 'Product & Ops' },
  { id: 3, key: 'rh', fr: 'RH & Stratégie', en: 'HR & Strategy' },
];

/** Maps to public.skills */
export const SKILL_CATALOG: SkillCatalogItem[] = [
  // 1: Tech, Data & IA
  { id: 1, categoryId: 1, category: 'tech', fr: 'Développement Full-Stack', en: 'Full-Stack Development', skillType: 'technical' },
  { id: 2, categoryId: 1, category: 'tech', fr: 'Développement Frontend & Mobile', en: 'Frontend & Mobile Dev', skillType: 'technical' },
  { id: 3, categoryId: 1, category: 'tech', fr: 'Développement Backend & API', en: 'Backend & API Dev', skillType: 'technical' },
  { id: 4, categoryId: 1, category: 'tech', fr: 'Ingénieur IA', en: 'AI Engineer', skillType: 'technical' },
  { id: 5, categoryId: 1, category: 'tech', fr: 'Machine Learning (ML)', en: 'Machine Learning (ML)', skillType: 'technical' },
  { id: 6, categoryId: 1, category: 'tech', fr: 'MLOps & LLMOps', en: 'MLOps & LLMOps', skillType: 'technical' },
  { id: 7, categoryId: 1, category: 'tech', fr: 'Data Engineer', en: 'Data Engineer', skillType: 'technical' },
  { id: 8, categoryId: 1, category: 'tech', fr: 'Data Science & Analytics', en: 'Data Science & Analytics', skillType: 'technical' },
  { id: 9, categoryId: 1, category: 'tech', fr: 'Architecture IA', en: 'AI Architecture', skillType: 'technical' },
  { id: 10, categoryId: 1, category: 'tech', fr: 'Architecture Cloud & DevOps', en: 'Cloud Architecture & DevOps', skillType: 'technical' },
  { id: 11, categoryId: 1, category: 'tech', fr: 'Cybersécurité', en: 'Cybersecurity', skillType: 'technical' },
  { id: 12, categoryId: 1, category: 'tech', fr: 'Gouvernance Data', en: 'Data Governance', skillType: 'domain' },
  // 2: Produit, Ops & Support
  { id: 13, categoryId: 2, category: 'produit', fr: 'Design Produit', en: 'Product Design', skillType: 'functional' },
  { id: 14, categoryId: 2, category: 'produit', fr: 'Product Management', en: 'Product Management', skillType: 'functional' },
  { id: 15, categoryId: 2, category: 'produit', fr: 'Assistant Virtuel & Ops', en: 'Virtual Assistant & Ops', skillType: 'functional' },
  { id: 16, categoryId: 2, category: 'produit', fr: 'No-Code & Automatisation', en: 'No-Code & Automation', skillType: 'technical' },
  { id: 17, categoryId: 2, category: 'produit', fr: 'Gestion de projet / PMO', en: 'Project Management / PMO', skillType: 'functional' },
  { id: 18, categoryId: 2, category: 'produit', fr: 'Facilitation', en: 'Facilitation', skillType: 'functional' },
  // 3: RH, Management & Stratégie
  { id: 19, categoryId: 3, category: 'rh', fr: 'Ressources Humaines (RH)', en: 'Human Resources (HR)', skillType: 'functional' },
  { id: 20, categoryId: 3, category: 'rh', fr: 'DRH & Leadership RH', en: 'CHRO & HR Leadership', skillType: 'domain' },
  { id: 21, categoryId: 3, category: 'rh', fr: 'Talent Acquisition & Recrutement', en: 'Talent Acquisition', skillType: 'functional' },
  { id: 22, categoryId: 3, category: 'rh', fr: 'Stratégie R&D', en: 'R&D Strategy', skillType: 'domain' },
  { id: 23, categoryId: 3, category: 'rh', fr: 'Direction Générale / C-Level', en: 'Executive / C-Level', skillType: 'domain' },
  { id: 24, categoryId: 3, category: 'rh', fr: 'Finance & Contrôle', en: 'Finance & Controlling', skillType: 'domain' },
  { id: 25, categoryId: 3, category: 'rh', fr: 'Growth & Ventes B2B', en: 'Growth & B2B Sales', skillType: 'functional' },
  { id: 26, categoryId: 3, category: 'rh', fr: 'Juridique & Conformité', en: 'Legal & Compliance', skillType: 'domain' },
];

/** Maps to public.sectors */
export const SECTOR_CATALOG: SectorCatalogItem[] = [
  { id: 1, fr: 'Tech & Logiciels (SaaS)', en: 'Tech & SaaS' },
  { id: 2, fr: 'Intelligence Artificielle & Data', en: 'AI & Data' },
  { id: 3, fr: 'Numérique responsable', en: 'Sustainable Tech' },
  { id: 4, fr: 'RH & Futur du travail', en: 'HR & Future of Work' },
  { id: 5, fr: 'Cybersécurité & Cloud', en: 'Cybersecurity & Cloud' },
  { id: 6, fr: 'Finance, Banque & FinTech', en: 'Finance & FinTech' },
  { id: 7, fr: 'Santé & BioTech', en: 'Healthcare & BioTech' },
  { id: 8, fr: 'Énergie & Climat', en: 'Energy & Climate' },
  { id: 9, fr: 'Industrie & DeepTech', en: 'Industry & DeepTech' },
  { id: 10, fr: 'Conseil & Services B2B', en: 'Consulting & B2B Services' },
  { id: 11, fr: 'E-commerce & Retail', en: 'E-commerce & Retail' },
  { id: 12, fr: 'Secteur public & EdTech', en: 'Public Sector & EdTech' },
  { id: 13, fr: 'Culture & Médias', en: 'Culture & Media' },
  { id: 14, fr: 'Logistique & Mobilité', en: 'Logistics & Mobility' },
];

/** Maps to public.intentions */
export const INTENTION_CATALOG: IntentionCatalogItem[] = [
  { id: 1, fr: 'Partager des idées', en: 'Share ideas' },
  { id: 2, fr: 'Obtenir des conseils', en: 'Get advice' },
  { id: 3, fr: 'Découvrir des compétences', en: 'Discover skills' },
  { id: 4, fr: 'Rencontrer des personnes intéressantes', en: 'Meet interesting people' },
  { id: 5, fr: 'Trouver des partenaires de collaboration', en: 'Find collaboration partners' },
  { id: 6, fr: 'Échanger librement sur des sujets professionnels', en: 'Exchange freely on professional topics' },
];
