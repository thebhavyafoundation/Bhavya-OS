/**
 * Bhavya line-icon system (founder design-system sheet 2026-12-23 17:07).
 * Thin forest/gold line, round caps — one style everywhere. No stats
 * from the sheet are used; icons and functions only.
 *
 * Icon → function → surface map: see DESIGN.md "Icon system".
 */
import {
  TreePine,
  Brain,
  Landmark,
  Users,
  Microscope,
  GraduationCap,
  Lightbulb,
  Leaf,
  ShieldCheck,
  Handshake,
  BookOpen,
  Cpu,
  HeartHandshake,
  Droplets,
  Sun,
  Sprout,
  Mountain,
  Church,
  UserRound,
  Medal,
  Home,
  Compass,
  CircleUserRound,
  Search,
  Bell,
  Menu,
  type LucideIcon,
} from "lucide-react";

export const BHAVYA_ICONS = {
  forest: TreePine,
  knowledge: Brain,
  heritage: Landmark,
  community: Users,
  research: Microscope,
  education: GraduationCap,
  innovation: Lightbulb,
  stewardship: Leaf,
  integrity: ShieldCheck,
  service: Handshake,
  library: BookOpen,
  aiLab: Cpu,
  volunteers: HeartHandshake,
  water: Droplets,
  energy: Sun,
  agriculture: Sprout,
  mountains: Mountain,
  temple: Church,
  youth: UserRound,
  excellence: Medal,
  home: Home,
  learn: BookOpen,
  missions: Compass,
  profile: CircleUserRound,
  search: Search,
  notifications: Bell,
  menu: Menu,
} as const satisfies Record<string, LucideIcon>;

export type BhavyaIconName = keyof typeof BHAVYA_ICONS;

export function BhavyaIcon({
  name,
  size = 24,
  className,
}: {
  name: BhavyaIconName;
  size?: number;
  className?: string;
}) {
  const Icon = BHAVYA_ICONS[name];
  return (
    <Icon size={size} strokeWidth={1.4} aria-hidden="true" className={className} />
  );
}

/** Every icon on the founder sheet, mapped to its function + surface. */
export const ICON_MAP: { name: BhavyaIconName; fn: string; surface: string }[] = [
  { name: "forest", fn: "Forest mission", surface: "Homepage pillar bar, /forest, OS workspace" },
  { name: "knowledge", fn: "Knowledge mission", surface: "Homepage pillar bar, /knowledge" },
  { name: "heritage", fn: "Heritage mission", surface: "Homepage pillar bar, /heritage" },
  { name: "community", fn: "Community mission", surface: "Homepage pillar bar, /community, app nav" },
  { name: "research", fn: "Research", surface: "Knowledge strip, research pages" },
  { name: "education", fn: "Education / Academy", surface: "Knowledge strip, courses" },
  { name: "innovation", fn: "Innovation", surface: "Heritage strip, governance values" },
  { name: "stewardship", fn: "Stewardship", surface: "Forest focus, governance values" },
  { name: "integrity", fn: "Integrity", surface: "Governance values row" },
  { name: "service", fn: "Service / partnerships", surface: "Community strip, governance values" },
  { name: "library", fn: "Digital Library", surface: "Knowledge strip, /knowledge/library" },
  { name: "aiLab", fn: "AI Lab (planned)", surface: "Knowledge strip, lab pages — planned tense" },
  { name: "volunteers", fn: "Volunteers", surface: "Community strip, /volunteer" },
  { name: "water", fn: "Water security", surface: "Forest focus areas" },
  { name: "energy", fn: "Energy / sunrise", surface: "Forest focus (Sustainable Living), sunrise divider/loading" },
  { name: "agriculture", fn: "Agriculture / reforestation", surface: "Forest focus areas" },
  { name: "mountains", fn: "Himalaya / place", surface: "Dividers, heritage, community" },
  { name: "temple", fn: "Temple / monuments", surface: "Heritage strip" },
  { name: "youth", fn: "Youth programs", surface: "Community strip" },
  { name: "excellence", fn: "Excellence / completion", surface: "Lesson Ho gaya completed state, app nav awards" },
  { name: "home", fn: "Home", surface: "App nav (AppLayout)" },
  { name: "learn", fn: "Learn", surface: "App nav, Knowledge strip Courses" },
  { name: "missions", fn: "Missions", surface: "App nav (AppLayout)" },
  { name: "profile", fn: "Profile / My Bhavya", surface: "Header My Bhavya, app nav" },
  { name: "search", fn: "Search", surface: "Header search" },
  { name: "notifications", fn: "Notifications", surface: "Defined only — no notification system exists yet; no fake bell" },
  { name: "menu", fn: "Menu", surface: "Mobile header, app drawer trigger" },
];
