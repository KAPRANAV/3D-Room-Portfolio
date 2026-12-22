export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'Web & 3D' | 'Systems' | 'Full-Stack' | 'Tools';
  year: string;
  role: string;
  duration: string;
  summary: string;
  highlights: string[];
  stack: string[];
  metrics: { label: string; value: string }[];
  repoUrl: string;
  liveUrl: string;
  accent: string;
  motif: 'grid' | 'wave' | 'nodes' | 'terminal' | 'layers' | 'compass';
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  company: string;
  location: string;
  summary: string;
  achievements: string[];
  stack: string[];
}

export interface SkillGroup {
  category: string;
  description: string;
  skills: { name: string; level: number; note: string }[];
}

export const PORTFOLIO_PROFILE = {
  name: 'K A Pranav',
  shortName: 'pranav',
  title: 'Full Stack Developer',
  location: 'Thiruvananthapuram, Kerala, India',
  timezone: 'IST (UTC+5:30)',
  email: 'kapranav011@gmail.com',
  github: 'github.com/KAPRANAV',
  linkedin: 'linkedin.com/in/k-a-pranav-4613b7377',
  website: 'https://github.com/KAPRANAV',
  availability: 'Open to Full Stack & Software Developer roles',
  bioParagraphs: [
    'Computer Engineering graduate with hands-on experience in full-stack development using React.js, Node.js, Express.js, and MongoDB.',
    'Passionate about exploring emerging technologies, leveraging AI tools to learn and build practical projects, and turning ideas into useful products.',
    'Eager to contribute to real-world development and continuously expand technical skills.',
  ],
  education: [
    {
      school: 'MGM Polytechnic College, Kilimanoor, Trivandrum, Kerala, India',
      degree: 'Diploma in Computer Engineering',
      period: '2023 – 2025',
      detail: 'CGPA: 7.62 / 10',
    },
  ],
  interests: [
    'Full-stack web development (MERN)',
    'AI & RAG applications with LLMs',
    'REST APIs & backend architecture',
    'UI design with React & Tailwind CSS',
  ],
  quickFacts: [
    { label: 'Location', value: 'Trivandrum, IN' },
    { label: 'Education', value: 'Diploma in CS (7.62)' },
    { label: 'Core Stack', value: 'MERN & Python' },
    { label: 'Focus', value: 'Full-Stack & AI' },
  ],
};

export const PORTFOLIO_PROJECTS: ProjectItem[] = [
  {
    id: 'studyai',
    title: 'StudyAI - AI-Powered Study Platform',
    subtitle: 'Full-stack PDF to smart notes, quizzes, flashcards & summaries platform',
    category: 'Full-Stack',
    year: '2025',
    role: 'Full Stack Developer',
    duration: 'Full-Stack Project',
    summary:
      'Built a full-stack AI-powered study platform that converts uploaded PDFs into smart notes, quizzes, flashcards, and summaries.',
    highlights: [
      'Integrated Groq Llama 3.1 8B with custom prompt engineering and JSON parsing to generate structured educational content from raw document text.',
      'Developed secure REST APIs with JWT authentication, MongoDB persistence, PDF text extraction and cleaning, and progress tracking.',
      'Designed an interactive React.js dashboard for real-time content generation and study progress visualization.',
    ],
    stack: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'Groq LLM API'],
    metrics: [
      { label: 'Model', value: 'Llama 3.1 8B' },
      { label: 'Auth', value: 'JWT + REST' },
      { label: 'Database', value: 'MongoDB' },
    ],
    repoUrl: 'https://github.com/KAPRANAV',
    liveUrl: 'https://github.com/KAPRANAV',
    accent: '#2c6e7a',
    motif: 'layers',
  },
  {
    id: 'rag-application',
    title: 'RAG-Application',
    subtitle: 'Retrieval-Augmented Generation PDF Q&A with semantic search',
    category: 'Systems',
    year: '2025',
    role: 'Developer',
    duration: 'AI / Python Project',
    summary:
      'Developed a Retrieval-Augmented Generation (RAG) application that answers questions from uploaded PDF documents using semantic search and LLM-generated responses.',
    highlights: [
      'Implemented PDF ingestion, text chunking, local embedding generation, and persistent vector storage with ChromaDB for relevant document retrieval.',
      'Integrated the Groq LLM API with context-grounded prompts and safeguards to reduce unsupported answers and mitigate prompt-injection risks.',
      'Implemented content-hash-based embedding deduplication and query-response caching to avoid redundant processing and repeated LLM API calls.',
    ],
    stack: ['Python', 'Streamlit', 'ChromaDB', 'Sentence Transformers', 'Groq LLM API'],
    metrics: [
      { label: 'Vector Store', value: 'ChromaDB' },
      { label: 'LLM API', value: 'Groq' },
      { label: 'Optimization', value: 'Hash Caching' },
    ],
    repoUrl: 'https://github.com/KAPRANAV',
    liveUrl: 'https://github.com/KAPRANAV',
    accent: '#3b5998',
    motif: 'nodes',
  },
];

export const PORTFOLIO_EXPERIENCE: ExperienceItem[] = [
  {
    id: 'exp-1',
    period: 'July 2025 – February 2026',
    role: 'MERN Stack Web Development Intern',
    company: 'Luminar Technolab',
    location: 'Trivandrum, India',
    summary:
      'Completed hands-on training in MERN stack web development, covering MongoDB, Express.js, React.js, and Node.js.',
    achievements: [
      'Learned to build frontend interfaces using React.js, JavaScript, HTML, CSS, and Bootstrap.',
      'Practiced developing backend applications and REST APIs using Node.js and Express.js.',
      'Worked with MongoDB for storing and managing application data.',
    ],
    stack: ['MongoDB', 'Express.js', 'React.js', 'Node.js', 'JavaScript', 'Bootstrap'],
  },
  {
    id: 'exp-2',
    period: 'November 2024',
    role: 'Frontend Development Intern',
    company: 'White Track Technologies',
    location: 'Kerala, India',
    summary:
      'Received practical training in frontend web development using HTML5, CSS3, and Bootstrap.',
    achievements: [
      'Learned the basics of creating user-friendly and visually structured web interfaces.',
    ],
    stack: ['HTML5', 'CSS3', 'Bootstrap'],
  },
  {
    id: 'exp-3',
    period: '2023 – 2025',
    role: 'Diploma in Computer Engineering (CGPA: 7.62 / 10)',
    company: 'MGM Polytechnic College',
    location: 'Kilimanoor, Trivandrum, Kerala, India',
    summary:
      'Completed Diploma in Computer Engineering alongside practical web development certifications.',
    achievements: [
      'Certification: Web Development using Python Django — IPCS Global.',
      'Certification: Front-End Development Internship Certification — White Track Technologies.',
    ],
    stack: ['JavaScript', 'Python', 'React.js', 'Node.js', 'MongoDB'],
  },
];

export const PORTFOLIO_SKILLS: SkillGroup[] = [
  {
    category: 'Programming & Frontend',
    description: 'Building responsive, clean user interfaces and client applications.',
    skills: [
      { name: 'JavaScript', level: 88, note: 'ES6+, async flows, DOM & APIs' },
      { name: 'Python', level: 85, note: 'RAG pipelines, Streamlit, Django' },
      { name: 'React.js', level: 88, note: 'Dashboards, hooks, component architecture' },
      { name: 'Tailwind CSS & Bootstrap', level: 86, note: 'Responsive layouts & styling' },
    ],
  },
  {
    category: 'Backend & Database',
    description: 'RESTful services, authentication, and data persistence.',
    skills: [
      { name: 'Node.js', level: 85, note: 'Backend services & server tooling' },
      { name: 'Express.js', level: 85, note: 'REST APIs, middleware, JWT auth' },
      { name: 'MongoDB', level: 84, note: 'Schema design & persistence' },
      { name: 'Python Django', level: 76, note: 'Web development certification (IPCS Global)' },
    ],
  },
  {
    category: 'AI & Developer Tools',
    description: 'LLM integration, vector search, and everyday engineering workflow.',
    skills: [
      { name: 'Groq LLM API & ChromaDB', level: 84, note: 'RAG, embeddings, prompt safeguards' },
      { name: 'Git & GitHub', level: 88, note: 'Version control & collaboration' },
      { name: 'VS Code & Figma', level: 86, note: 'Development & UI prototyping' },
      { name: 'Claude & Google Antigravity', level: 86, note: 'AI-assisted development & workflows' },
    ],
  },
];

export const BLOG_POSTS = [
  {
    id: 'cert-django',
    title: 'Certifications & Training',
    date: '2024 – 2026',
    readTime: 'Summary',
    excerpt: 'Web Development using Python Django (IPCS Global) and Front-End Development Internship (White Track Technologies).',
    body: [
      'Web Development using Python Django — IPCS Global.',
      'Front-End Development Internship Certification — White Track Technologies.',
      'MERN Stack Web Development Internship — Luminar Technolab, Trivandrum (July 2025 – February 2026).',
    ],
  },
];

export const WALLPAPERS = [
  { id: 'teal', name: 'Classic Teal', description: 'Timeless 1995 workstation solid' },
  { id: 'bliss', name: 'Emerald Hills', description: 'Sunlit rolling meadow under clear sky' },
  { id: 'sunset', name: 'Golden Horizon', description: 'Warm amber grid fading into twilight' },
  { id: 'starfield', name: 'Deep Starfield', description: 'Quiet midnight cosmos & nebula mist' },
  { id: 'blueprint', name: 'Drafting Blueprint', description: 'Architectural grid with subtle rules' },
  { id: 'matrix', name: 'Phosphor Code', description: 'Classic dark CRT matrix rain motif' },
] as const;

export type WallpaperId = (typeof WALLPAPERS)[number]['id'];

export const OS_THEMES = [
  {
    id: 'classic',
    name: 'Windows Classic',
    preview: '#000080',
    vars: {
      '--win-face': '#c0c0c0',
      '--win-light': '#ffffff',
      '--win-hilight': '#dfdfdf',
      '--win-shadow': '#808080',
      '--win-dkshadow': '#0a0a0a',
      '--win-title-active-a': '#000080',
      '--win-title-active-b': '#1084d0',
      '--win-title-active-text': '#ffffff',
      '--win-title-inactive-a': '#808080',
      '--win-title-inactive-b': '#b5b5b5',
      '--win-title-inactive-text': '#dfdfdf',
      '--win-text': '#000000',
      '--win-text-muted': '#444444',
      '--win-surface': '#ffffff',
      '--win-surface-alt': '#f0f0ee',
      '--win-accent': '#000080',
      '--win-accent-text': '#ffffff',
    },
  },
  {
    id: 'slate',
    name: 'Rainy Slate',
    preview: '#3f5a75',
    vars: {
      '--win-face': '#c8d0d8',
      '--win-light': '#f5f8fb',
      '--win-hilight': '#e1e7ed',
      '--win-shadow': '#6d7c8b',
      '--win-dkshadow': '#1b2631',
      '--win-title-active-a': '#2c4157',
      '--win-title-active-b': '#5c7e9e',
      '--win-title-active-text': '#ffffff',
      '--win-title-inactive-a': '#788896',
      '--win-title-inactive-b': '#a2b0bd',
      '--win-title-inactive-text': '#e8eef2',
      '--win-text': '#101820',
      '--win-text-muted': '#415161',
      '--win-surface': '#fafcfe',
      '--win-surface-alt': '#e9eff5',
      '--win-accent': '#2c4157',
      '--win-accent-text': '#ffffff',
    },
  },
  {
    id: 'olive',
    name: 'Sage Olive',
    preview: '#4d6142',
    vars: {
      '--win-face': '#d4d0be',
      '--win-light': '#fcfbf5',
      '--win-hilight': '#eae6d7',
      '--win-shadow': '#807b66',
      '--win-dkshadow': '#26241a',
      '--win-title-active-a': '#3b4e32',
      '--win-title-active-b': '#6e8a5d',
      '--win-title-active-text': '#f9fbf5',
      '--win-title-inactive-a': '#87836e',
      '--win-title-inactive-b': '#b4af98',
      '--win-title-inactive-text': '#f0eee4',
      '--win-text': '#1a1a14',
      '--win-text-muted': '#4d4a3a',
      '--win-surface': '#fefdf9',
      '--win-surface-alt': '#f0ede1',
      '--win-accent': '#3b4e32',
      '--win-accent-text': '#ffffff',
    },
  },
  {
    id: 'rosewood',
    name: 'Warm Desert',
    preview: '#7b4338',
    vars: {
      '--win-face': '#d8cdc0',
      '--win-light': '#fffaf4',
      '--win-hilight': '#ede4d9',
      '--win-shadow': '#8a7a69',
      '--win-dkshadow': '#2b211a',
      '--win-title-active-a': '#6b362d',
      '--win-title-active-b': '#a65c4a',
      '--win-title-active-text': '#fffaf5',
      '--win-title-inactive-a': '#8d7f71',
      '--win-title-inactive-b': '#b8aba0',
      '--win-title-inactive-text': '#f4ece3',
      '--win-text': '#1c1512',
      '--win-text-muted': '#574a40',
      '--win-surface': '#fffcf8',
      '--win-surface-alt': '#f3ece4',
      '--win-accent': '#6b362d',
      '--win-accent-text': '#ffffff',
    },
  },
  {
    id: 'amber',
    name: 'Amber Terminal',
    preview: '#b86b14',
    vars: {
      '--win-face': '#2c2620',
      '--win-light': '#6e5c48',
      '--win-hilight': '#463b30',
      '--win-shadow': '#1a1510',
      '--win-dkshadow': '#080604',
      '--win-title-active-a': '#8c4c0b',
      '--win-title-active-b': '#d98a2b',
      '--win-title-active-text': '#fff7ea',
      '--win-title-inactive-a': '#4a3d31',
      '--win-title-inactive-b': '#625344',
      '--win-title-inactive-text': '#c5b39d',
      '--win-text': '#f6ead9',
      '--win-text-muted': '#bca88e',
      '--win-surface': '#19140f',
      '--win-surface-alt': '#251e17',
      '--win-accent': '#d98a2b',
      '--win-accent-text': '#120d08',
    },
  },
  {
    id: 'plum',
    name: 'Midnight Ink',
    preview: '#24305e',
    vars: {
      '--win-face': '#252936',
      '--win-light': '#545c73',
      '--win-hilight': '#383e52',
      '--win-shadow': '#141720',
      '--win-dkshadow': '#08090d',
      '--win-title-active-a': '#1d2b57',
      '--win-title-active-b': '#3b5ba3',
      '--win-title-active-text': '#f2f6ff',
      '--win-title-inactive-a': '#353c4f',
      '--win-title-inactive-b': '#4a5269',
      '--win-title-inactive-text': '#aeb8cf',
      '--win-text': '#edf1fa',
      '--win-text-muted': '#a1adc4',
      '--win-surface': '#141720',
      '--win-surface-alt': '#1e222e',
      '--win-accent': '#4c73d1',
      '--win-accent-text': '#ffffff',
    },
  },
] as const;

export type OsThemeId = (typeof OS_THEMES)[number]['id'];
