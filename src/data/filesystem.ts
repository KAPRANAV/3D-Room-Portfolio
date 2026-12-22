import { PORTFOLIO_EXPERIENCE, PORTFOLIO_PROFILE, PORTFOLIO_PROJECTS, PORTFOLIO_SKILLS } from './portfolio';

export type VfsNodeType = 'folder' | 'file' | 'shortcut';

export interface VfsNode {
  id: string;
  name: string;
  type: VfsNodeType;
  parentId: string | null;
  content?: string;
  targetApp?: string;
  sizeLabel?: string;
  modified: string;
  deleted?: boolean;
  system?: boolean;
}

export function createInitialFilesystem(): VfsNode[] {
  const projectFiles: VfsNode[] = PORTFOLIO_PROJECTS.map((p) => ({
    id: `file-proj-${p.id}`,
    name: `${p.id}.md`,
    type: 'file',
    parentId: 'dir-projects',
    sizeLabel: '2.4 KB',
    modified: `${p.year}-05-14`,
    content: [
      `# ${p.title}`,
      `${p.subtitle}`,
      ``,
      `Role: ${p.role}  |  Year: ${p.year}  |  Category: ${p.category}`,
      `Stack: ${p.stack.join(', ')}`,
      ``,
      `Overview:`,
      p.summary,
      ``,
      `Highlights:`,
      ...p.highlights.map((h) => `- ${h}`),
      ``,
      `Links:`,
      `Live: ${p.liveUrl}`,
      `Repo: ${p.repoUrl}`,
    ].join('\n'),
  }));

  return [
    { id: 'dir-root', name: 'C:', type: 'folder', parentId: null, modified: '2026-12-01', system: true },
    { id: 'dir-portfolio', name: 'Portfolio', type: 'folder', parentId: 'dir-root', modified: '2026-12-10', system: true },
    { id: 'dir-projects', name: 'Projects', type: 'folder', parentId: 'dir-portfolio', modified: '2026-12-12', system: true },
    { id: 'dir-docs', name: 'Documents', type: 'folder', parentId: 'dir-root', modified: '2026-12-14' },
    { id: 'dir-games', name: 'Games', type: 'folder', parentId: 'dir-root', modified: '2026-11-28', system: true },
    { id: 'dir-system', name: 'System', type: 'folder', parentId: 'dir-root', modified: '1998-06-25', system: true },

    // Portfolio files
    {
      id: 'file-readme',
      name: 'README.txt',
      type: 'file',
      parentId: 'dir-portfolio',
      sizeLabel: '1.1 KB',
      modified: '2026-12-15',
      content: [
        `WELCOME TO ${PORTFOLIO_PROFILE.name.toUpperCase()}'S WORKSTATION`,
        `====================================================`,
        ``,
        `${PORTFOLIO_PROFILE.title}`,
        `Location: ${PORTFOLIO_PROFILE.location}`,
        `Email:    ${PORTFOLIO_PROFILE.email}`,
        ``,
        `Try exploring:`,
        `- Double-click desktop icons for Projects, About, Skills, Experience & Contact`,
        `- Launch Command Prompt and type "help" or "neofetch"`,
        `- Play Minesweeper, Snake, or Brick Breaker in the Games folder`,
        `- Customize your Wallpaper & Theme in Display Properties`,
        ``,
        `Press Esc or click "Stand Up" in the Start Menu anytime to return to the room.`,
      ].join('\n'),
    },
    {
      id: 'file-resume',
      name: 'Resume_2026.txt',
      type: 'file',
      parentId: 'dir-portfolio',
      sizeLabel: '3.8 KB',
      modified: '2026-12-18',
      content: [
        `${PORTFOLIO_PROFILE.name} — ${PORTFOLIO_PROFILE.title}`,
        `${PORTFOLIO_PROFILE.location} | ${PORTFOLIO_PROFILE.email} | ${PORTFOLIO_PROFILE.github}`,
        ``,
        `SUMMARY`,
        `-------`,
        ...PORTFOLIO_PROFILE.bioParagraphs,
        ``,
        `EXPERIENCE`,
        `----------`,
        ...PORTFOLIO_EXPERIENCE.flatMap((e) => [
          `${e.role} @ ${e.company} (${e.period})`,
          e.summary,
          ...e.achievements.map((a) => `  * ${a}`),
          ``,
        ]),
        `SKILLS`,
        `------`,
        ...PORTFOLIO_SKILLS.map((g) => `${g.category}: ${g.skills.map((s) => s.name).join(', ')}`),
        ``,
        `EDUCATION`,
        `---------`,
        ...PORTFOLIO_PROFILE.education.map((ed) => `${ed.degree} — ${ed.school} (${ed.period}, ${ed.detail})`),
        ``,
        `CERTIFICATIONS`,
        `--------------`,
        ...PORTFOLIO_PROFILE.certifications.map((c) => `* ${c}`),
      ].join('\n'),
    },
    {
      id: 'file-contact-card',
      name: 'Contact.txt',
      type: 'file',
      parentId: 'dir-portfolio',
      sizeLabel: '0.4 KB',
      modified: '2026-12-09',
      content: [
        `Email:    ${PORTFOLIO_PROFILE.email}`,
        `GitHub:   ${PORTFOLIO_PROFILE.github}`,
        `LinkedIn: ${PORTFOLIO_PROFILE.linkedin}`,
        `Location: ${PORTFOLIO_PROFILE.location} (${PORTFOLIO_PROFILE.timezone})`,
        `Status:   ${PORTFOLIO_PROFILE.availability}`,
      ].join('\n'),
    },

    ...projectFiles,

    // Documents
    {
      id: 'file-todo',
      name: 'notes.txt',
      type: 'file',
      parentId: 'dir-docs',
      sizeLabel: '0.4 KB',
      modified: '2026-12-19',
      content: [
        `Current Focus:`,
        `- Full-stack web apps with React, Node.js, Express, MongoDB`,
        `- AI & RAG pipelines with Python, ChromaDB, and Groq LLM API`,
        `- Building practical tools and clean user interfaces`,
      ].join('\n'),
    },
    {
      id: 'file-secret',
      name: 'shortcuts.txt',
      type: 'file',
      parentId: 'dir-docs',
      sizeLabel: '0.2 KB',
      modified: '2026-12-02',
      content: [
        `Terminal commands:`,
        `help, neofetch, ls, cat, matrix`,
        `Or walk back into the room and kick the basketball near the bookshelf.`,
      ].join('\n'),
    },
    {
      id: 'file-old-draft',
      name: 'old_homepage_v1.txt',
      type: 'file',
      parentId: 'dir-docs',
      sizeLabel: '0.5 KB',
      modified: '2023-08-19',
      deleted: true,
      content: '<html><body bgcolor="#000080"><marquee>Under construction since 1998!</marquee></body></html>',
    },

    // Games shortcuts
    { id: 'sc-minesweeper', name: 'Minesweeper.exe', type: 'shortcut', parentId: 'dir-games', targetApp: 'minesweeper', sizeLabel: '148 KB', modified: '1998-06-25', system: true },
    { id: 'sc-snake', name: 'Snake.exe', type: 'shortcut', parentId: 'dir-games', targetApp: 'snake', sizeLabel: '92 KB', modified: '1999-03-11', system: true },
    { id: 'sc-breakout', name: 'BrickBreaker.exe', type: 'shortcut', parentId: 'dir-games', targetApp: 'breakout', sizeLabel: '164 KB', modified: '2000-01-08', system: true },
    { id: 'sc-racing', name: 'TurboRacing.exe', type: 'shortcut', parentId: 'dir-games', targetApp: 'racing', sizeLabel: '216 KB', modified: '2026-12-20', system: true },
    { id: 'sc-media', name: 'MediaPlayer.exe', type: 'shortcut', parentId: 'dir-games', targetApp: 'media', sizeLabel: '312 KB', modified: '2026-12-20', system: true },

    // System
    {
      id: 'file-sysinfo',
      name: 'system.ini',
      type: 'file',
      parentId: 'dir-system',
      sizeLabel: '0.5 KB',
      modified: '1998-06-25',
      system: true,
      content: [
        `[boot]`,
        `shell=Workstation98.exe`,
        `cpu=Core X9 16-Core @ 5.2GHz`,
        `gpu=RTX 4090 Founder Edition`,
        `ram=64GB DDR5 6000MHz`,
        `display=32-inch Curved IPS 165Hz`,
        `audio=WebAudio Synth Pro 16-bit`,
      ].join('\n'),
    },
    {
      id: 'sc-display',
      name: 'Display.cpl',
      type: 'shortcut',
      parentId: 'dir-system',
      targetApp: 'display',
      sizeLabel: '64 KB',
      modified: '1998-06-25',
      system: true,
    },
  ];
}

export function getNodePath(nodes: VfsNode[], nodeId: string | null): string {
  if (!nodeId) return 'C:\\';
  const parts: string[] = [];
  let current = nodes.find((n) => n.id === nodeId);
  while (current) {
    parts.unshift(current.name);
    if (!current.parentId) break;
    current = nodes.find((n) => n.id === current!.parentId);
  }
  return parts.join('\\') + (parts.length === 1 ? '\\' : '');
}
