import type {
  CareerTrackId,
  LocationPreferences,
  MatchingWeights,
  UserProfile,
} from '../types/index.ts';

export const TRACK_META: Record<
  CareerTrackId,
  {
    id: CareerTrackId;
    shortLabel: string;
    label: string;
    description: string;
    colorHex: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  track_a_pm: {
    id: 'track_a_pm',
    shortLabel: 'Track A · PM',
    label: 'Project Management & Delivery',
    description: 'Technical/engineering project delivery, program coordination, operations',
    colorHex: '#38bdf8',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dotClass: 'bg-sky-400',
  },
  track_b_eng: {
    id: 'track_b_eng',
    shortLabel: 'Track B · Eng',
    label: 'Automotive & Mechanical Eng',
    description: 'Automotive, mechanical, product, R&D, validation, testing & manufacturing',
    colorHex: '#a78bfa',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    dotClass: 'bg-violet-400',
  },
  track_c_cad: {
    id: 'track_c_cad',
    shortLabel: 'Track C · CAD',
    label: 'CAD & Design Engineering',
    description: 'Mechanical/automotive design, 3D modelling, SolidWorks, CATIA, NX',
    colorHex: '#f59e0b',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
  },
};

export const DEFAULT_WEIGHTS: MatchingWeights = {
  experienceRelevance: 30,
  technicalSkills: 25,
  education: 15,
  careerTrackRelevance: 15,
  experienceLevel: 10,
  languageRelocation: 5,
};

export const DEFAULT_LOCATION_PREFERENCES: LocationPreferences = {
  highPriorityRegions: ['Europe', 'Asia'],
  highPriorityCountries: [],
  lowPriorityCountries: ['United States'],
  adjustments: {
    high: 10,
    standard: 0,
    low: -15,
  },
};

export const DEFAULT_TARGET_COUNTRIES: string[] = [
  // Europe (21)
  'Germany',
  'Netherlands',
  'Denmark',
  'Luxembourg',
  'Ireland',
  'United Kingdom',
  'Belgium',
  'Austria',
  'France',
  'Sweden',
  'Finland',
  'Norway',
  'Switzerland',
  'Czech Republic',
  'Poland',
  'Hungary',
  'Slovakia',
  'Spain',
  'Italy',
  'Portugal',
  'Romania',
  // Asia (7)
  'Singapore',
  'Malaysia',
  'South Korea',
  'Japan',
  'China',
  'Thailand',
  'Vietnam',
  // Other (4)
  'Canada',
  'Australia',
  'New Zealand',
  'UAE',
];

export const DEFAULT_PROFILE: UserProfile = {
  fullName: 'Automotive & Mechanical Engineering Candidate',
  headline:
    'Automotive Technical Project Delivery (~6 yrs) · MSc Automotive Engineering (Leeds) · Transitioning into Engineering, R&D & CAD',
  totalExperienceYears: 5.9,
  education: [
    {
      degree: 'MSc Automotive Engineering',
      institution: 'University of Leeds',
      country: 'United Kingdom',
      field: 'Automotive Engineering',
    },
    {
      degree: 'B.E. Mechanical Engineering',
      institution: 'CSI College of Engineering',
      country: 'India',
      field: 'Mechanical Engineering',
    },
  ],
  experience: [
    {
      company: 'TCP International',
      role: 'Assistant Subject Matter Expert → Manager',
      durationYears: 3.9,
      domain: 'automotive_pm',
      summary:
        'Automotive technical project delivery, quality control, workflow monitoring and cross-functional coordination managing a 30-member automotive team for Advance Auto Parts and FCP Euro.',
      highlights: [
        'Managed and supported a 30-member automotive team',
        'Service & repair animation delivery for Advance Auto Parts and FCP Euro',
        'Technical QC, workflow monitoring, reporting & content accuracy',
        'Coordinated automotive SMEs and animation production teams',
      ],
    },
    {
      company: 'Shanthi Auto Care',
      role: 'Floor Manager / Automotive Mechanic',
      durationYears: 2.0,
      domain: 'automotive_ops',
      summary:
        'Workshop operations, automotive repair/diagnostics across engine, transmission, braking, electrical & drivetrain systems, parts procurement/inventory, and introductory 3D component modelling.',
      highlights: [
        'Workshop floor operations and team coordination',
        'Engine, transmission, braking, electrical & drivetrain diagnostics',
        'Parts availability, supplier procurement & inventory control',
        'Some component and parts modelling using 3D CAD software',
      ],
    },
  ],
  skills: [
    // Professionally demonstrated skills
    { name: 'Technical project coordination', level: 'professional' },
    { name: 'Project planning', level: 'professional' },
    { name: 'Team leadership', level: 'professional', notes: '30-member automotive team' },
    { name: 'Workflow management', level: 'professional' },
    { name: 'Quality control', level: 'professional', notes: 'Technical accuracy & QC' },
    { name: 'Technical documentation', level: 'professional' },
    { name: 'Stakeholder reporting', level: 'professional' },
    { name: 'Automotive systems', level: 'professional', notes: 'Engine, transmission, braking, electrical, drivetrain' },
    { name: 'Workshop operations', level: 'professional' },
    { name: 'Diagnostics', level: 'professional' },
    { name: 'Parts procurement', level: 'professional' },
    { name: 'Inventory management', level: 'professional' },
    { name: 'Cross-functional coordination', level: 'professional' },

    // Academic / project / limited professional exposure
    { name: 'SolidWorks', level: 'academic_project', notes: 'Academic & limited parts modelling' },
    { name: 'CATIA V5', level: 'academic_project', notes: 'Academic & project experience' },
    { name: 'Siemens NX', level: 'academic_project', notes: 'Academic & project experience' },
    { name: 'AutoCAD', level: 'academic_project', notes: 'Academic & workshop modelling' },
    { name: 'Fusion 360', level: 'academic_project', notes: 'Component & parts modelling' },
    { name: 'GD&T', level: 'academic_project', notes: 'Academic fundamentals' },
    { name: 'MATLAB', level: 'academic_project', notes: 'Academic engineering analysis' },
    { name: 'Mechanical engineering fundamentals', level: 'academic_project' },

    // Developing / basic familiarity
    { name: 'ANSYS Fluent', level: 'developing', notes: 'Basic CFD familiarity' },
    { name: 'Abaqus', level: 'developing', notes: 'Basic FEA familiarity' },
  ],
  languagesKnown: ['English'],
  targetCountries: DEFAULT_TARGET_COUNTRIES,
  enabledTracks: {
    track_a_pm: true,
    track_b_eng: true,
    track_c_cad: true,
  },
  weights: DEFAULT_WEIGHTS,
  locationPreferences: DEFAULT_LOCATION_PREFERENCES,
};
