// ============================================================
// NK Portfolio — Content Type Definitions
// ============================================================

export interface TextSpacing {
  letterSpacing: string; // e.g. 'normal', '-0.02em', '0.05em', '0.1em'
  lineHeight: string;    // e.g. '1.5', '1.6', '1.8', '2.0'
}

export interface Profile {
  name: string;
  degree: string;
  introText: string;
  profileImageUrl: string | null;
  /** Processed cutout image (background removed) — null until processed */
  profileCutoutUrl: string | null;
  profileSize?: number;
  imgOffsetX?: number;
  imgOffsetY?: number;
}

export interface EducationEntry {
  id: string;
  level: 'schooling' | 'graduation';
  institutionName: string;
  location: string;
  fieldOrBoard: string;
  yearRange: string;
  description?: string;
}

export interface Skills {
  languages: string[];
  tools: string[];
  platforms: string[];
  softSkills: string[];
}

export interface Interest {
  id: string;
  title: string;
  description?: string;
}

export interface MediaAsset {
  id: string;
  /** Inline data URL, external URL, or undefined when stored in Firebase RTDB /media/{id} */
  url?: string;
  /** Storage location so cleanup knows whether to delete from Firebase RTDB */
  storage: 'rtdb' | 'inline' | 'external';
  name: string;
  mimeType: string;
  size?: number;
  kind: 'image' | 'video';
  /** Number of chunks when a video is stored chunked in Firebase RTDB */
  chunkCount?: number;
  createdAt?: string;
}

export type CertificationCategory =
  | 'course-completion'
  | 'achievements'
  | 'participations';

export interface Certification {
  id: string;
  title: string;
  description: string;
  category?: CertificationCategory;
  /** Issuing organization or event name */
  organization?: string;
  /** Completion or participation date (YYYY-MM-DD or display string) */
  date?: string;
  /** Legacy single image URL (preserved for existing records) */
  imageUrl: string | null;
  /** Multiple supporting certificate images */
  images?: MediaAsset[];
  documentUrl: string | null;
  documentName?: string | null;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  /** Independent GitHub Repository URL (optional) */
  githubUrl: string;
  /** Independent Live Project / Demo URL (optional) */
  liveUrl?: string;
  /** Optional explicit technologies & tools used */
  technologies?: string[];
  /** Multiple supporting screenshots & images */
  images?: MediaAsset[];
  /** Supporting demonstration videos (MP4 / WebM) */
  videos?: MediaAsset[];
  /** Legacy single media fields (preserved for backwards compatibility) */
  mediaType: 'image' | 'video' | 'ppt' | 'doc' | null;
  mediaUrl: string | null;
  mediaName?: string | null;
}

export interface ContactInfo {
  phone: string;
  whatsapp: string;
  linkedin: string;
  github: string;
  email: string;
}

export interface ResumeInfo {
  fileUrl: string | null;
  fileName: string | null;
  uploadedAt: string | null;
}

export interface LogoConfig {
  imageUrl: string | null;
}

export interface ElementLayout {
  id: string;
  position: { x: number; y: number };
  fontSize?: number;
}

export interface PortfolioContent {
  profile: Profile;
  education: EducationEntry[];
  skills: Skills;
  interests: Interest[];
  certifications: Certification[];
  projects: Project[];
  contact: ContactInfo;
  resume: ResumeInfo;
  logo: LogoConfig;
  backgroundImageUrl: string | null;
  textSpacing?: TextSpacing;
}

export type FontSizeMap = Record<string, number>;
export type PositionMap = Record<string, { x: number; y: number }>;
