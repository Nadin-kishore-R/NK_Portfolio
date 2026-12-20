import type { PortfolioContent } from '../types/content';

// ============================================================
// NK Portfolio — Default / Seed Content
// ============================================================
// Replace these placeholders with real data.
// This file is also the fallback when localStorage has no content.
// ============================================================

const MOUNTAINS_BG = '/mountains_bg.jpg';

export const defaultContent: PortfolioContent = {
  profile: {
    name: 'Nadin Kishore R',
    degree: 'Bachelor of Computer Applications (BCA)',
    introText:
      "Hi, I'm Nadin — a passionate developer and lifelong learner who loves turning ideas into clean, thoughtful digital experiences. I bring curiosity, creativity, and a commitment to quality to every project I work on. When I'm not coding, you'll find me exploring new technologies, sketching UI concepts, or enjoying a peaceful walk in nature.",
    profileImageUrl: '/profile_pose.jpg',
    profileCutoutUrl: null,
  },

  education: [
    {
      id: 'edu-1',
      level: 'schooling',
      institutionName: 'St. Mary\'s Higher Secondary School',
      location: 'Kochi, Kerala',
      fieldOrBoard: 'CBSE — Science (PCM + CS)',
      yearRange: '2015 – 2021',
      description: 'Graduated with distinction. Active member of the Computer Club and Science Society.',
    },
    {
      id: 'edu-2',
      level: 'graduation',
      institutionName: 'Christ College (Autonomous)',
      location: 'Irinjalakuda, Kerala',
      fieldOrBoard: 'Bachelor of Computer Applications (BCA)',
      yearRange: '2021 – 2024',
      description:
        'Specialisation in Full-Stack Development and Data Structures. Final-year project on real-time collaborative web apps.',
    },
  ],

  skills: {
    languages: ['JavaScript', 'TypeScript', 'Python', 'HTML5', 'CSS3', 'SQL'],
    tools: ['React', 'Node.js', 'Vite', 'Git', 'Figma', 'VS Code', 'Postman'],
    platforms: ['GitHub', 'Vercel', 'Firebase', 'Linux', 'Windows'],
    softSkills: [
      'Problem Solving',
      'Team Collaboration',
      'Communication',
      'Adaptability',
      'Time Management',
      'Creative Thinking',
      'Attention to Detail',
    ],
  },

  interests: [
    {
      id: 'int-1',
      title: 'Web Development',
      description: 'Building responsive, accessible, and performant web interfaces is my core passion.',
    },
    {
      id: 'int-2',
      title: 'UI/UX Design',
      description: 'I enjoy blending aesthetics and usability — crafting experiences that feel effortless.',
    },
    {
      id: 'int-3',
      title: 'Open Source',
      description: 'Contributing to and learning from open-source projects keeps me sharp and connected to the community.',
    },
    {
      id: 'int-4',
      title: 'Photography',
      description: 'Capturing moments in nature — especially coastal landscapes — is how I recharge.',
    },
  ],

  certifications: [
    {
      id: 'cert-1',
      category: 'achievements',
      title: 'I Prize – Project Presentation (Hardware) | AVANZARE V19.0',
      description:
        'Secured I Prize in the Project Presentation – Hardware category. Participated as a member of the project team. Contributed ideas and technical execution.',
      imageUrl: null,
      images: [],
      documentUrl: null,
      documentName: null,
    },
    {
      id: 'cert-2',
      category: 'participations',
      title: 'Certificate of Appreciation – AI Vision Based Automation Cabin | Innovsense 2026',
      description:
        'Participated as a team member in the AI Vision Based Automation Cabin project. Contributed ideas toward the development of a working prototype.',
      imageUrl: null,
      images: [],
      documentUrl: null,
      documentName: null,
    },
    {
      id: 'cert-3',
      category: 'achievements',
      title: 'Published Indian Patent Application – Self-powered Intelligent Irrigation Sprinkler',
      description:
        'Associated with the published Indian patent application titled "Self-powered Intelligent Irrigation Sprinkler with Integrated Hydro-Generator".',
      imageUrl: null,
      images: [],
      documentUrl: null,
      documentName: null,
    },
    {
      id: 'cert-4',
      category: 'participations',
      title: 'NSS Special Camp – Youth for Cleanliness | 2023–2024 & 2024–2025',
      description:
        'Participated in the NSS Special Camp themed "Youth for Cleanliness". Camp conducted from 28 September 2023 to 4 October 2023.',
      imageUrl: null,
      images: [],
      documentUrl: null,
      documentName: null,
    },
    {
      id: 'cert-5',
      category: 'achievements',
      title: 'Class Representative – Semester 1',
      description:
        'Served as the Class Representative during Semester 1. Acted as a communication link between students and faculty. Supported class administration.',
      imageUrl: null,
      images: [],
      documentUrl: null,
      documentName: null,
    },
    {
      id: 'cert-6',
      category: 'participations',
      title: 'Building Next-Generation Applications Using Generative AI – Workshop',
      description:
        'Participated in a one-day workshop on "Building Next-Generation Applications Using Generative AI". Learned the fundamentals of LLMs and GenAI workflows.',
      imageUrl: null,
      images: [],
      documentUrl: null,
      documentName: null,
    },
  ],

  projects: [
    {
      id: 'proj-1',
      title: 'CollabDocs — Real-Time Collaborative Editor',
      description:
        'A Google Docs-inspired web app enabling multiple users to edit the same document simultaneously. Built with React, Node.js, Socket.io, and MongoDB. Features live cursors, presence indicators, and offline-first sync.',
      githubUrl: 'https://github.com/nadin-k',
      mediaType: null,
      mediaUrl: null,
      mediaName: null,
    },
    {
      id: 'proj-2',
      title: 'TideTrack — Beach Condition Dashboard',
      description:
        'A real-time dashboard pulling tidal, wave-height, and weather data from public APIs, displaying interactive charts and alerts for a curated list of Kerala beaches. Built with TypeScript, React, and Recharts.',
      githubUrl: 'https://github.com/nadin-k',
      mediaType: null,
      mediaUrl: null,
      mediaName: null,
    },
    {
      id: 'proj-3',
      title: 'DevLinkup — Developer Networking App',
      description:
        'A LinkedIn-inspired micro-networking app for developers to share projects, find collaborators, and exchange mentorship. Features JWT auth, Firebase Firestore, and a React Native mobile companion.',
      githubUrl: 'https://github.com/nadin-k',
      mediaType: null,
      mediaUrl: null,
      mediaName: null,
    },
  ],

  contact: {
    phone: '+91 98765 43210',
    whatsapp: '919876543210',
    linkedin: 'https://linkedin.com/in/nadin-kishore-r',
    github: 'https://github.com/Nadin-kishore-R',
    email: 'nadinkishore24@gmail.com',
  },

  resume: {
    fileUrl: null,
    fileName: null,
    uploadedAt: null,
  },

  logo: {
    imageUrl: '/nk-logo.png',
  },

  backgroundImageUrl: MOUNTAINS_BG,

  textSpacing: {
    letterSpacing: '0em',
    lineHeight: '1.6',
  },
};
