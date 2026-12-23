import { useState } from 'react';
import { Check, Copy, ExternalLink, Mail, MapPin, Send } from 'lucide-react';
import {
  PORTFOLIO_EXPERIENCE,
  PORTFOLIO_PROFILE,
  PORTFOLIO_PROJECTS,
  PORTFOLIO_SKILLS,
  type ProjectItem,
} from '../../../data/portfolio';
import { soundEngine } from '../../../audio/soundEngine';

function ProjectArtwork({ project }: { project: ProjectItem }) {
  return (
    <div
      className="w-full h-full flex items-center justify-center relative overflow-hidden"
      style={{ background: project.accent }}
    >
      <svg viewBox="0 0 260 120" className="w-full h-full opacity-90">
        {project.motif === 'grid' && (
          <>
            {Array.from({ length: 8 }).map((_, i) => (
              <line key={`v${i}`} x1={i * 38} y1="0" x2={i * 38} y2="120" stroke="rgba(255,255,255,0.22)" />
            ))}
            {Array.from({ length: 5 }).map((_, i) => (
              <line key={`h${i}`} x1="0" y1={i * 30} x2="260" y2={i * 30} stroke="rgba(255,255,255,0.22)" />
            ))}
            <polygon points="130,22 195,55 130,88 65,55" fill="rgba(255,255,255,0.2)" stroke="#fff" strokeWidth="1.5" />
            <polygon points="130,42 175,65 130,98 85,65" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.75)" />
          </>
        )}
        {project.motif === 'wave' && (
          <>
            <path d="M0 60 Q32 14 65 60 T130 60 T195 60 T260 60" stroke="#fff" strokeWidth="2.5" fill="none" />
            <path d="M0 68 Q40 30 80 68 T160 68 T240 68" stroke="rgba(255,255,255,0.5)" strokeWidth="2" fill="none" />
            <circle cx="65" cy="60" r="5" fill="#fff" />
            <circle cx="195" cy="60" r="5" fill="#fff" />
          </>
        )}
        {project.motif === 'nodes' && (
          <>
            <line x1="48" y1="60" x2="112" y2="30" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
            <line x1="48" y1="60" x2="112" y2="90" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
            <line x1="112" y1="30" x2="180" y2="60" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
            <line x1="112" y1="90" x2="180" y2="60" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
            <line x1="180" y1="60" x2="225" y2="60" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
            {[
              [48, 60],
              [112, 30],
              [112, 90],
              [180, 60],
              [225, 60],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r={idx === 3 ? 10 : 7} fill="#fff" fillOpacity={idx === 3 ? 0.95 : 0.72} />
            ))}
          </>
        )}
        {project.motif === 'terminal' && (
          <>
            <rect x="28" y="20" width="204" height="80" fill="rgba(0,0,0,0.45)" stroke="#fff" strokeWidth="1.5" />
            <rect x="28" y="20" width="204" height="14" fill="rgba(255,255,255,0.28)" />
            <text x="42" y="56" fill="#d9ffe0" fontFamily="monospace" fontSize="12">C:\&gt; shell98 --boot</text>
            <text x="42" y="76" fill="#ffffff" fontFamily="monospace" fontSize="11">Ready · 38 KB kernel</text>
          </>
        )}
        {project.motif === 'layers' && (
          <>
            <rect x="52" y="22" width="156" height="44" fill="rgba(255,255,255,0.22)" stroke="#fff" />
            <rect x="40" y="40" width="156" height="44" fill="rgba(255,255,255,0.3)" stroke="#fff" />
            <rect x="64" y="58" width="156" height="42" fill="rgba(255,255,255,0.18)" stroke="#fff" />
          </>
        )}
        {project.motif === 'compass' && (
          <>
            <path d="M0 95 L55 52 L98 76 L155 26 L205 68 L260 40 L260 120 L0 120 Z" fill="rgba(255,255,255,0.2)" />
            <path d="M0 105 L78 68 L138 92 L202 52 L260 80" stroke="#fff" strokeWidth="2" fill="none" />
            <circle cx="155" cy="26" r="4" fill="#fff" />
          </>
        )}
      </svg>
    </div>
  );
}

export function AboutApp({ onOpenApp }: { onOpenApp: (appId: string) => void }) {
  return (
    <div
      className="flex-1 win-bevel-in overflow-y-auto win-scrollbar"
      style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}
    >
      {/* Header band */}
      <div
        className="px-5 py-4 border-b flex flex-col sm:flex-row gap-4 items-start sm:items-center"
        style={{ background: 'var(--win-surface-alt)', borderColor: '#d4d1c9' }}
      >
        <div
          className="w-[104px] h-[110px] shrink-0 overflow-hidden bg-[#eae7e1]"
          style={{ border: '1px solid #9a968e' }}
        >
          <img
            src="/pranav-portrait.jpg"
            alt={PORTFOLIO_PROFILE.name}
            className="w-full h-full object-cover object-top"
          />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-[22px] font-bold tracking-tight leading-tight">{PORTFOLIO_PROFILE.name}</h2>
          <p className="text-[12.5px] mt-1" style={{ color: 'var(--win-text-muted)' }}>
            {PORTFOLIO_PROFILE.title}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[11px] mt-1.5" style={{ color: 'var(--win-text-muted)' }}>
            <span className="inline-flex items-center gap-1">
              <MapPin size={11} />
              {PORTFOLIO_PROFILE.location}
            </span>
            <span>·</span>
            <span>{PORTFOLIO_PROFILE.availability}</span>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenApp('projects');
              }}
              className="win-btn px-3 py-1 text-[11px] font-semibold"
            >
              Projects
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenApp('skills');
              }}
              className="win-btn px-3 py-1 text-[11px]"
            >
              Skills
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenApp('contact');
              }}
              className="win-btn px-3 py-1 text-[11px]"
            >
              Contact
            </button>
          </div>
        </div>
      </div>

      <div className="px-5 py-4 space-y-5">
        {/* About copy */}
        <section>
          <h3 className="text-[12px] font-bold uppercase tracking-wide mb-2" style={{ color: 'var(--win-text-muted)' }}>
            About Me
          </h3>
          <div className="space-y-2.5 text-[12.5px] leading-[1.65] max-w-[64ch]">
            {PORTFOLIO_PROFILE.bioParagraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </section>

        {/* Key info row */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t" style={{ borderColor: '#dddad3' }}>
          {PORTFOLIO_PROFILE.quickFacts.map((f) => (
            <div key={f.label} className="p-2.5 border" style={{ background: 'var(--win-surface-alt)', borderColor: '#dcd9d2' }}>
              <div className="text-[10px]" style={{ color: 'var(--win-text-muted)' }}>
                {f.label}
              </div>
              <div className="text-[13.5px] font-bold tabular-nums mt-0.5">{f.value}</div>
            </div>
          ))}
        </section>

        {/* Education & Outside of work */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-3 border-t" style={{ borderColor: '#dddad3' }}>
          <div>
            <h3 className="text-[12px] font-bold mb-2">Education</h3>
            {PORTFOLIO_PROFILE.education.map((ed) => (
              <div key={ed.school} className="text-[12px] leading-snug">
                <div className="font-semibold">{ed.school}</div>
                <div style={{ color: 'var(--win-text-muted)' }}>
                  {ed.degree} · {ed.period}
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--win-text-muted)' }}>
                  {ed.detail}
                </div>
              </div>
            ))}
            <h3 className="text-[12px] font-bold mt-4 mb-1.5">Certifications</h3>
            <ul className="space-y-1 text-[11.5px]" style={{ color: 'var(--win-text-muted)' }}>
              {PORTFOLIO_PROFILE.certifications.map((cert) => (
                <li key={cert}>– {cert}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-[12px] font-bold mb-2">Interests</h3>
            <ul className="space-y-1 text-[12px]" style={{ color: 'var(--win-text-muted)' }}>
              {PORTFOLIO_PROFILE.interests.map((item) => (
                <li key={item}>– {item}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

export function ProjectsApp() {
  const [filter, setFilter] = useState<'All' | ProjectItem['category']>('All');
  const [selected, setSelected] = useState<ProjectItem | null>(null);

  const categories: ('All' | ProjectItem['category'])[] = [
    'All',
    ...Array.from(new Set(PORTFOLIO_PROJECTS.map((p) => p.category))),
  ];
  const visible = filter === 'All' ? PORTFOLIO_PROJECTS : PORTFOLIO_PROJECTS.filter((p) => p.category === filter);

  if (selected) {
    return (
      <div className="flex-1 flex flex-col min-h-0" style={{ background: 'var(--win-face)' }}>
        <div className="flex items-center justify-between px-2 py-1.5 border-b" style={{ borderColor: 'var(--win-shadow)' }}>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setSelected(null);
            }}
            className="win-btn px-2.5 py-0.5 text-[11px] font-semibold"
          >
            ← Back to Projects
          </button>
          <span className="text-[11px]" style={{ color: 'var(--win-text-muted)' }}>
            C:\Portfolio\Projects\{selected.id}.md
          </span>
        </div>

        <div className="flex-1 win-bevel-in p-4 overflow-y-auto win-scrollbar" style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}>
          <div className="h-32 w-full mb-4 win-bevel-in overflow-hidden">
            <ProjectArtwork project={selected} />
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
            <h2 className="text-[18px] font-bold">{selected.title}</h2>
            <span className="text-[11px]" style={{ color: 'var(--win-text-muted)' }}>
              {selected.category} · {selected.year} · {selected.duration}
            </span>
          </div>
          <p className="text-[12px] mb-3" style={{ color: 'var(--win-text-muted)' }}>
            {selected.subtitle} — Role: {selected.role}
          </p>

          <div className="grid grid-cols-3 gap-2 mb-4">
            {selected.metrics.map((m) => (
              <div key={m.label} className="win-bevel-panel p-2 text-center" style={{ background: 'var(--win-surface-alt)' }}>
                <div className="text-[14px] font-bold tabular-nums">{m.value}</div>
                <div className="text-[10px]" style={{ color: 'var(--win-text-muted)' }}>
                  {m.label}
                </div>
              </div>
            ))}
          </div>

          <p className="text-[12px] leading-[1.6] mb-4">{selected.summary}</p>

          <h3 className="text-[12px] font-bold mb-1.5">Key Engineering Highlights</h3>
          <ul className="space-y-1.5 text-[12px] mb-4">
            {selected.highlights.map((h) => (
              <li key={h} className="leading-[1.5]">
                • {h}
              </li>
            ))}
          </ul>

          <div className="text-[11px] mb-4" style={{ color: 'var(--win-text-muted)' }}>
            <strong style={{ color: 'var(--win-text)' }}>Stack: </strong>
            {selected.stack.join(' · ')}
          </div>

          <div className="flex flex-wrap gap-2 pt-3 border-t" style={{ borderColor: 'var(--win-shadow)' }}>
            <a
              href={selected.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="win-btn px-3 py-1 text-[11px] font-semibold inline-flex items-center gap-1 no-underline"
            >
              <ExternalLink size={12} /> Live Demo
            </a>
            <a
              href={selected.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="win-btn px-3 py-1 text-[11px] inline-flex items-center gap-1 no-underline"
            >
              Source Repository
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Category filter bar */}
      <div className="flex items-center gap-1 px-2 py-1.5 flex-wrap border-b shrink-0" style={{ borderColor: 'var(--win-shadow)' }}>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setFilter(cat);
            }}
            className={`px-2.5 py-0.5 text-[11px] whitespace-nowrap ${
              filter === cat ? 'win-btn win-btn-pressed font-bold' : 'win-btn'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid of project cards */}
      <div className="flex-1 win-bevel-in p-3 overflow-y-auto win-scrollbar" style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visible.map((proj) => (
            <button
              key={proj.id}
              type="button"
              onClick={() => {
                soundEngine.playDoubleClick();
                setSelected(proj);
              }}
              className="text-left win-bevel-out p-1.5 flex flex-col hover:brightness-[1.02] cursor-pointer"
              style={{ background: 'var(--win-face)', color: 'var(--win-text)' }}
            >
              <div className="h-[88px] w-full win-bevel-in overflow-hidden mb-2">
                <ProjectArtwork project={proj} />
              </div>
              <div className="px-1 pb-1">
                <div className="text-[12px] font-bold truncate">{proj.title}</div>
                <div className="text-[10.5px] truncate mt-0.5" style={{ color: 'var(--win-text-muted)' }}>
                  {proj.category} · {proj.year} · {proj.metrics[0].value}
                </div>
                <div className="text-[11px] mt-1 line-clamp-2 leading-snug">{proj.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="text-[10.5px] px-2 py-1 flex justify-between shrink-0" style={{ color: 'var(--win-text-muted)' }}>
        <span>{visible.length} object(s) in C:\Portfolio\Projects</span>
        <span>Click any project to inspect case study</span>
      </div>
    </div>
  );
}

export function SkillsApp() {
  return (
    <div className="flex-1 win-bevel-in p-4 overflow-y-auto win-scrollbar space-y-5" style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}>
      <div>
        <h2 className="text-[16px] font-bold">Technical Skills & Tooling</h2>
        <p className="text-[11.5px] mt-0.5" style={{ color: 'var(--win-text-muted)' }}>
          Core technologies and tools used across full-stack MERN apps, Python RAG systems, and internships.
        </p>
      </div>

      {PORTFOLIO_SKILLS.map((group) => (
        <div key={group.category} className="space-y-2.5">
          <div className="border-b pb-1" style={{ borderColor: 'var(--win-shadow)' }}>
            <h3 className="text-[13px] font-bold">{group.category}</h3>
            <p className="text-[11px]" style={{ color: 'var(--win-text-muted)' }}>
              {group.description}
            </p>
          </div>
          <div className="space-y-2">
            {group.skills.map((skill) => {
              const blocks = Math.round(skill.level / 8);
              return (
                <div key={skill.name} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 items-center text-[11.5px]">
                  <div className="font-medium truncate">
                    {skill.name}{' '}
                    <span className="font-normal text-[10.5px]" style={{ color: 'var(--win-text-muted)' }}>
                      — {skill.note}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-[120px] h-[12px] win-bevel-in p-[2px] flex gap-[2px]">
                      {Array.from({ length: 12 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-full flex-1"
                          style={{
                            background: idx < blocks ? 'var(--win-accent)' : 'transparent',
                          }}
                        />
                      ))}
                    </div>
                    <span className="w-8 text-right tabular-nums text-[10.5px]">{skill.level}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ExperienceApp() {
  return (
    <div className="flex-1 win-bevel-in p-4 overflow-y-auto win-scrollbar" style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}>
      <h2 className="text-[16px] font-bold mb-1">Path So Far</h2>
      <p className="text-[11.5px] mb-4" style={{ color: 'var(--win-text-muted)' }}>
        Hands-on internships and training in MERN stack and frontend web development.
      </p>

      <div className="space-y-4">
        {PORTFOLIO_EXPERIENCE.map((item, idx) => (
          <div key={item.id} className="relative pl-5 pb-4 border-b last:border-b-0" style={{ borderColor: 'var(--win-hilight)' }}>
            {/* Timeline marker */}
            <div
              className="absolute left-0 top-1.5 w-2.5 h-2.5 border border-black"
              style={{ background: idx === 0 ? 'var(--win-accent)' : 'var(--win-face)' }}
            />
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="text-[13px] font-bold">{item.role}</div>
              <div className="text-[11px] tabular-nums" style={{ color: 'var(--win-text-muted)' }}>
                {item.period}
              </div>
            </div>
            <div className="text-[11.5px] font-medium mb-1.5" style={{ color: 'var(--win-text-muted)' }}>
              {item.company} · {item.location}
            </div>
            <p className="text-[12px] leading-[1.55] mb-2">{item.summary}</p>
            <ul className="space-y-1 text-[11.5px] mb-2">
              {item.achievements.map((a) => (
                <li key={a}>• {a}</li>
              ))}
            </ul>
            <div className="text-[10.5px]" style={{ color: 'var(--win-text-muted)' }}>
              {item.stack.join(' · ')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactApp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(label);
    soundEngine.playNotify();
    window.setTimeout(() => setCopied(null), 1800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      soundEngine.playErrorDing();
      return;
    }
    soundEngine.playNotify();
    setSent(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="flex-1 win-bevel-in p-4 overflow-y-auto win-scrollbar" style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}>
      <h2 className="text-[16px] font-bold mb-1">Get in Touch</h2>
      <p className="text-[11.5px] mb-4" style={{ color: 'var(--win-text-muted)' }}>
        Open to full-stack and software developer roles, collaborations, or a quick chat about web & AI projects.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
        {[
          { label: 'Email', value: PORTFOLIO_PROFILE.email },
          { label: 'GitHub', value: PORTFOLIO_PROFILE.github },
          { label: 'LinkedIn', value: PORTFOLIO_PROFILE.linkedin },
          { label: 'Location', value: `${PORTFOLIO_PROFILE.location} (${PORTFOLIO_PROFILE.timezone})` },
        ].map((item) => (
          <div key={item.label} className="win-bevel-panel p-2 flex items-center justify-between gap-2" style={{ background: 'var(--win-surface-alt)' }}>
            <div className="min-w-0">
              <div className="text-[10px]" style={{ color: 'var(--win-text-muted)' }}>
                {item.label}
              </div>
              <div className="text-[11.5px] font-semibold truncate">{item.value}</div>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(item.label, item.value)}
              aria-label={copied === item.label ? `${item.label} copied` : `Copy ${item.label}`}
              title={copied === item.label ? 'Copied' : `Copy ${item.label}`}
              className="win-btn px-1.5 py-1 text-[10px] shrink-0 inline-flex items-center gap-1"
            >
              {copied === item.label ? <Check size={11} /> : <Copy size={11} />}
            </button>
          </div>
        ))}
      </div>

      {sent ? (
        <div className="win-bevel-out p-4 text-center space-y-2" style={{ background: 'var(--win-face)' }}>
          <Mail size={24} className="mx-auto" />
          <div className="text-[13px] font-bold">Message Queued Successfully</div>
          <p className="text-[11.5px]" style={{ color: 'var(--win-text-muted)' }}>
            Thanks for reaching out. Your note has been recorded locally for this demo session — feel free to also email{' '}
            <strong>{PORTFOLIO_PROFILE.email}</strong> directly.
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setSent(false);
            }}
            className="win-btn px-3 py-1 text-[11px] font-semibold"
          >
            Send Another Message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="contact-name" className="block text-[11px] font-semibold mb-1">Your Name</label>
              <input
                id="contact-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Your name"
                className="w-full win-bevel-in px-2 py-1 text-[12px] outline-none"
                style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-[11px] font-semibold mb-1">Your Email</label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full win-bevel-in px-2 py-1 text-[12px] outline-none"
                style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}
              />
            </div>
          </div>
          <div>
            <label htmlFor="contact-message" className="block text-[11px] font-semibold mb-1">Message</label>
            <textarea
              id="contact-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              rows={4}
              placeholder="Hi Pranav — ..."
              className="w-full win-bevel-in px-2 py-1.5 text-[12px] outline-none resize-none"
              style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="win-btn px-4 py-1.5 text-[11.5px] font-bold inline-flex items-center gap-1.5">
              <Send size={12} /> Send Message
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
