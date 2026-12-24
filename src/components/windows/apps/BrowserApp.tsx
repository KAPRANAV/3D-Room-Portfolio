import { useEffect, useRef, useState } from 'react';
import { ExternalLink, RotateCw } from 'lucide-react';
import { BLOG_POSTS, PORTFOLIO_PROFILE, PORTFOLIO_PROJECTS } from '../../../data/portfolio';
import { soundEngine } from '../../../audio/soundEngine';

function resolveBrowserInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('home://') ||
    trimmed.startsWith('pranav://') ||
    trimmed.startsWith('retro://') ||
    trimmed.startsWith('search://') ||
    trimmed.startsWith('wiki://')
  ) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  // Treat domain-like strings (no spaces, contains dot or localhost:port) as real website URLs.
  if (!/\s/.test(trimmed) && (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/:?#].*)?$/i.test(trimmed) || /^localhost(:\d+)?(\/.*)?$/i.test(trimmed))) {
    const scheme = /^localhost(:\d+)?/i.test(trimmed) ? 'http://' : 'https://';
    return `${scheme}${trimmed}`;
  }
  return `search://${encodeURIComponent(trimmed)}`;
}

function isExternalWebUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** Converts normal YouTube watch/shorts/youtu.be/playlist links to official embed URLs that actually work in iframes. */
function toYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.replace('/', '').trim();
      if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (u.pathname.startsWith('/embed/')) return rawUrl;
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}?rel=0`;
      const shorts = u.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
      if (shorts?.[1]) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(shorts[1])}?rel=0`;
      const live = u.pathname.match(/^\/live\/([a-zA-Z0-9_-]+)/);
      if (live?.[1]) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(live[1])}?rel=0`;
      const list = u.searchParams.get('list');
      if (list) return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}`;
    }
  } catch {
    // ignore invalid URL
  }
  return null;
}

const KNOWN_FRAME_BLOCKED_HOSTS = [
  'google.com',
  'www.google.com',
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'github.com',
  'www.github.com',
  'instagram.com',
  'www.instagram.com',
  'facebook.com',
  'www.facebook.com',
  'x.com',
  'twitter.com',
  'www.twitter.com',
  'reddit.com',
  'www.reddit.com',
  'linkedin.com',
  'www.linkedin.com',
  'netflix.com',
  'www.netflix.com',
];

function isKnownFrameBlocked(url: string): boolean {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    // Official YouTube embed URLs ARE allowed in iframes.
    if (u.pathname.startsWith('/embed/') && (host.includes('youtube.com') || host.includes('youtube-nocookie.com'))) {
      return false;
    }
    return KNOWN_FRAME_BLOCKED_HOSTS.some((b) => host === b || host.endsWith(`.${b}`));
  } catch {
    return false;
  }
}

interface GuestEntry {
  id: string;
  author: string;
  message: string;
  date: string;
}

interface WikiSearchResult {
  pageid: number;
  title: string;
  snippet: string;
}

const DEFAULT_GUESTBOOK: GuestEntry[] = [];

const GUESTBOOK_KEY = 'pranav_room_guestbook_v1';

function loadGuestbook(): GuestEntry[] {
  try {
    const raw = localStorage.getItem(GUESTBOOK_KEY);
    if (!raw) return DEFAULT_GUESTBOOK;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_GUESTBOOK;
    return parsed.filter(
      (item): item is GuestEntry =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as GuestEntry).id === 'string' &&
        typeof (item as GuestEntry).author === 'string' &&
        typeof (item as GuestEntry).message === 'string' &&
        typeof (item as GuestEntry).date === 'string'
    );
  } catch {
    // ignore
  }
  return DEFAULT_GUESTBOOK;
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export function BrowserApp({ onOpenApp }: { onOpenApp: (appId: string) => void }) {
  const [history, setHistory] = useState<string[]>(['home://portal']);
  const [histIdx, setHistIdx] = useState(0);
  const currentUrl = history[histIdx];
  const [addressInput, setAddressInput] = useState(currentUrl);
  const [searchTerm, setSearchTerm] = useState('');
  const [guestEntries, setGuestEntries] = useState<GuestEntry[]>(loadGuestbook);
  const [gbAuthor, setGbAuthor] = useState('');
  const [gbMessage, setGbMessage] = useState('');
  const [activePostId, setActivePostId] = useState<string | null>(null);

  // Live Wikipedia web search state
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);
  const [webResults, setWebResults] = useState<WikiSearchResult[]>([]);
  const [wikiArticle, setWikiArticle] = useState<{ title: string; extract: string; url: string } | null>(null);

  // External website iframe browsing state
  const [iframeKey, setIframeKey] = useState(0);
  const [iframeLoading, setIframeLoading] = useState(false);
  const [iframeNotice, setIframeNotice] = useState<string | null>(null);
  const iframeTimerRef = useRef<number | null>(null);

  const navigate = (input: string) => {
    soundEngine.playClick();
    let url = resolveBrowserInput(input);
    if (!url) return;
    if (isExternalWebUrl(url)) {
      const ytEmbed = toYouTubeEmbedUrl(url);
      if (ytEmbed) url = ytEmbed;
    }
    const nextHist = history.slice(0, histIdx + 1);
    nextHist.push(url);
    setHistory(nextHist);
    setHistIdx(nextHist.length - 1);
    setAddressInput(url);
    setActivePostId(null);
  };

  const refresh = () => {
    soundEngine.playClick();
    if (isExternalWebUrl(currentUrl)) {
      setIframeLoading(true);
      setIframeNotice(null);
      setIframeKey((k) => k + 1);
    } else if (currentUrl.startsWith('search://') || currentUrl.startsWith('wiki://')) {
      setIframeKey((k) => k + 1);
    }
  };

  // Track external iframe loading state with a timeout so blocked or slow sites never stay stuck.
  useEffect(() => {
    if (iframeTimerRef.current !== null) {
      window.clearTimeout(iframeTimerRef.current);
      iframeTimerRef.current = null;
    }
    if (!isExternalWebUrl(currentUrl)) {
      setIframeLoading(false);
      setIframeNotice(null);
      return;
    }
    setIframeLoading(true);
    setIframeNotice(null);
    iframeTimerRef.current = window.setTimeout(() => {
      setIframeLoading(false);
      setIframeNotice(
        'This site is taking too long or blocks embedding inside an iframe (X-Frame-Options / CSP). You can open it directly in a new tab.'
      );
    }, 10000);
    return () => {
      if (iframeTimerRef.current !== null) {
        window.clearTimeout(iframeTimerRef.current);
        iframeTimerRef.current = null;
      }
    };
  }, [currentUrl, iframeKey]);

  // Run real CORS-enabled live web search via Wikipedia API when on search://
  useEffect(() => {
    if (!currentUrl.startsWith('search://')) return;
    const q = decodeURIComponent(currentUrl.replace('search://', '')).trim();
    if (!q) return;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    setWebLoading(true);
    setWebError(null);
    setWebResults([]);

    const endpoint = `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=8&srsearch=${encodeURIComponent(q)}`;
    fetch(endpoint, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        const list = (data?.query?.search ?? []) as WikiSearchResult[];
        setWebResults(list);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setWebError('Live web search could not reach the internet right now. Showing local portfolio matches below.');
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (!controller.signal.aborted) setWebLoading(false);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [currentUrl, iframeKey]);

  // Fetch full readable article summary when clicking a live search hit
  useEffect(() => {
    if (!currentUrl.startsWith('wiki://')) return;
    const title = decodeURIComponent(currentUrl.replace('wiki://', '')).trim();
    if (!title) return;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    setWebLoading(true);
    setWebError(null);
    setWikiArticle(null);

    const endpoint = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exintro=0&exchars=3200&format=json&origin=*&titles=${encodeURIComponent(title)}`;
    fetch(endpoint, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (controller.signal.aborted) return;
        const pages = data?.query?.pages ?? {};
        const firstKey = Object.keys(pages)[0];
        const page = pages[firstKey];
        if (page && page.extract) {
          setWikiArticle({
            title: page.title,
            extract: page.extract,
            url: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
          });
        } else {
          setWebError('No readable summary returned for this article.');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setWebError('Could not load live article.');
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (!controller.signal.aborted) setWebLoading(false);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [currentUrl, iframeKey]);

  const goBack = () => {
    if (histIdx > 0) {
      soundEngine.playClick();
      const idx = histIdx - 1;
      setHistIdx(idx);
      setAddressInput(history[idx]);
    }
  };

  const goForward = () => {
    if (histIdx < history.length - 1) {
      soundEngine.playClick();
      const idx = histIdx + 1;
      setHistIdx(idx);
      setAddressInput(history[idx]);
    }
  };

  const submitGuestbook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gbAuthor.trim() || !gbMessage.trim()) return;
    const entry: GuestEntry = {
      id: `g-${Date.now()}`,
      author: gbAuthor.trim(),
      message: gbMessage.trim(),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };
    const next = [entry, ...guestEntries];
    setGuestEntries(next);
    try {
      localStorage.setItem(GUESTBOOK_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setGbAuthor('');
    setGbMessage('');
    soundEngine.playNotify();
  };

  const renderPage = () => {
    if (currentUrl === 'home://portal') {
      return (
        <div className="max-w-xl mx-auto py-5 px-4 text-center space-y-5">
          <div>
            <h1 className="text-[28px] font-bold tracking-tight" style={{ fontFamily: 'Georgia, serif', color: '#000080' }}>
              PranavNet Explorer
            </h1>
            <p className="text-[12px] text-[#444] mt-1">
              Web search and quick links to K A Pranav’s projects and certifications.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (searchTerm.trim()) navigate(`search://${encodeURIComponent(searchTerm.trim())}`);
            }}
            className="flex gap-2 justify-center"
          >
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search the real web (e.g. WebGL, Saturn, Jazz)..."
              className="win-bevel-in px-2.5 py-1.5 text-[12px] w-full max-w-sm outline-none bg-white text-black"
            />
            <button type="submit" className="win-btn px-3.5 py-1 text-[12px] font-semibold">
              Search
            </button>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left pt-2">
            {[
              { label: 'Projects', url: 'pranav://projects', desc: 'Build archive' },
              { label: 'Certifications', url: 'pranav://certs', desc: 'Training & certs' },
              { label: 'Guestbook', url: 'retro://guestbook', desc: 'Sign your visit' },
              { label: 'Web Wiki', url: 'retro://wiki', desc: 'Computing history' },
            ].map((lnk) => (
              <button
                key={lnk.url}
                type="button"
                onClick={() => navigate(lnk.url)}
                className="win-bevel-out p-2.5 text-left cursor-pointer hover:brightness-[1.03] bg-[#dfdfdf] text-black"
              >
                <div className="text-[12px] font-bold text-[#000080] underline">{lnk.label}</div>
                <div className="text-[10.5px] text-[#444] mt-0.5">{lnk.desc}</div>
              </button>
            ))}
          </div>

          <div className="text-[11px] text-[#555] border-t border-[#ccc] pt-3">
            Try searching anything above, or launch{' '}
            <button type="button" className="underline text-[#000080] cursor-pointer" onClick={() => onOpenApp('media')}>
              Media Player
            </button>{' '}
            /{' '}
            <button type="button" className="underline text-[#000080] cursor-pointer" onClick={() => onOpenApp('racing')}>
              Turbo Highway
            </button>
            .
          </div>
        </div>
      );
    }

    if (currentUrl.startsWith('wiki://')) {
      const title = decodeURIComponent(currentUrl.replace('wiki://', ''));
      return (
        <div className="max-w-2xl mx-auto p-5 space-y-3">
          <button
            type="button"
            onClick={goBack}
            className="text-[11.5px] underline text-[#000080] cursor-pointer"
          >
            ← Back to search results
          </button>
          {webLoading && <div className="text-[12px] text-[#555] py-4">Loading article “{title}”...</div>}
          {webError && <div className="text-[12px] text-[#a32222] py-2">{webError}</div>}
          {wikiArticle && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ccc] pb-2">
                <h1 className="text-[22px] font-bold text-[#111]" style={{ fontFamily: 'Georgia, serif' }}>
                  {wikiArticle.title}
                </h1>
                <a
                  href={wikiArticle.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-[#000080] underline inline-flex items-center gap-1"
                >
                  Open on Wikipedia <ExternalLink size={11} />
                </a>
              </div>
              <div className="space-y-2.5 text-[12.5px] leading-[1.7] text-[#222] whitespace-pre-line">
                {wikiArticle.extract}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (currentUrl.startsWith('search://')) {
      const q = decodeURIComponent(currentUrl.replace('search://', ''));
      const ql = q.toLowerCase();
      const projHits = PORTFOLIO_PROJECTS.filter(
        (p) =>
          p.title.toLowerCase().includes(ql) ||
          p.summary.toLowerCase().includes(ql) ||
          p.stack.some((s) => s.toLowerCase().includes(ql))
      );
      const postHits = BLOG_POSTS.filter(
        (b) => b.title.toLowerCase().includes(ql) || b.excerpt.toLowerCase().includes(ql)
      );

      return (
        <div className="max-w-2xl mx-auto p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ccc] pb-2">
            <h1 className="text-[16px] font-bold text-[#111]">Search results for “{q}”</h1>
            <div className="flex items-center gap-3 text-[11px]">
              <a
                href={`https://duckduckgo.com/?q=${encodeURIComponent(q)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#000080] underline inline-flex items-center gap-1"
              >
                DuckDuckGo <ExternalLink size={10} />
              </a>
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(q)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#000080] underline inline-flex items-center gap-1"
              >
                Google <ExternalLink size={10} />
              </a>
            </div>
          </div>

          {webLoading && <div className="text-[12px] text-[#555]">Searching live web results...</div>}
          {webError && <div className="text-[11.5px] text-[#8a4d22] bg-[#fdf3e7] border border-[#e3c39e] p-2">{webError}</div>}

          {webResults.length > 0 && (
            <div className="space-y-3">
              <div className="text-[11px] font-bold text-[#444]">Web & Encyclopedia Results (Click to read right inside PC)</div>
              {webResults.map((res) => (
                <div key={res.pageid} className="pb-2 border-b border-[#ececec]">
                  <button
                    type="button"
                    onClick={() => navigate(`wiki://${encodeURIComponent(res.title)}`)}
                    className="text-left text-[14px] font-bold text-[#000080] underline cursor-pointer hover:text-[#1d4ed8]"
                  >
                    {res.title}
                  </button>
                  <div className="text-[10.5px] text-[#2a7a3a]">en.wikipedia.org/wiki/{res.title.replace(/ /g, '_')}</div>
                  <p className="text-[12px] text-[#333] mt-0.5 leading-snug">{stripHtml(res.snippet)}...</p>
                </div>
              ))}
            </div>
          )}

          {(projHits.length > 0 || postHits.length > 0) && (
            <div className="space-y-2.5 pt-2">
              <div className="text-[11px] font-bold text-[#444]">Local Portfolio Matches</div>
              {projHits.map((p) => (
                <div key={p.id}>
                  <button
                    type="button"
                    onClick={() => navigate('pranav://projects')}
                    className="text-[13.5px] font-bold text-[#000080] underline cursor-pointer"
                  >
                    {p.title}
                  </button>
                  <p className="text-[11.5px] text-[#333]">{p.summary}</p>
                </div>
              ))}
              {postHits.map((b) => (
                <div key={b.id}>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('pranav://certs');
                      setActivePostId(b.id);
                    }}
                    className="text-[13.5px] font-bold text-[#000080] underline cursor-pointer"
                  >
                    {b.title}
                  </button>
                  <p className="text-[11.5px] text-[#333]">{b.excerpt}</p>
                </div>
              ))}
            </div>
          )}

          {!webLoading && webResults.length === 0 && projHits.length === 0 && postHits.length === 0 && !webError && (
            <p className="text-[12px] text-[#555]">No matches found. Try another search term.</p>
          )}
        </div>
      );
    }

    if (currentUrl === 'pranav://projects') {
      return (
        <div className="max-w-2xl mx-auto p-5 space-y-4">
          <div className="border-b border-[#ccc] pb-2 flex items-baseline justify-between">
            <h1 className="text-[20px] font-bold text-[#000080]" style={{ fontFamily: 'Georgia, serif' }}>
              K A Pranav — Projects
            </h1>
            <button type="button" onClick={() => onOpenApp('projects')} className="text-[11px] underline text-[#000080] cursor-pointer">
              Open Native App
            </button>
          </div>
          {PORTFOLIO_PROJECTS.map((p) => (
            <div key={p.id} className="border-b border-[#e5e5e5] pb-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[14px] font-bold text-[#000080]">{p.title}</h2>
                <span className="text-[11px] text-[#666]">{p.year} · {p.category}</span>
              </div>
              <p className="text-[12px] text-[#222] mt-1 leading-relaxed">{p.summary}</p>
              <div className="text-[11px] text-[#555] mt-1">{p.stack.join(' · ')}</div>
            </div>
          ))}
        </div>
      );
    }

    if (currentUrl === 'pranav://certs') {
      const post = BLOG_POSTS.find((b) => b.id === activePostId);
      if (post) {
        return (
          <div className="max-w-xl mx-auto p-5 space-y-3">
            <button
              type="button"
              onClick={() => setActivePostId(null)}
              className="text-[11.5px] underline text-[#000080] cursor-pointer"
            >
              ← Back to all articles
            </button>
            <h1 className="text-[20px] font-bold text-[#111]" style={{ fontFamily: 'Georgia, serif' }}>
              {post.title}
            </h1>
            <div className="text-[11px] text-[#666]">{post.date} · {post.readTime}</div>
            <div className="space-y-3 text-[12.5px] leading-[1.7] text-[#222] pt-2">
              {post.body.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </div>
        );
      }
      return (
        <div className="max-w-xl mx-auto p-5 space-y-4">
          <h1 className="text-[20px] font-bold text-[#000080] border-b border-[#ccc] pb-2" style={{ fontFamily: 'Georgia, serif' }}>
            Certifications & Training
          </h1>
          {BLOG_POSTS.map((post) => (
            <div key={post.id} className="pb-3 border-b border-[#e5e5e5]">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setActivePostId(post.id);
                }}
                className="text-left text-[15px] font-bold text-[#000080] underline cursor-pointer"
              >
                {post.title}
              </button>
              <div className="text-[11px] text-[#666] mt-0.5">{post.date} · {post.readTime}</div>
              <p className="text-[12px] text-[#333] mt-1 leading-relaxed">{post.excerpt}</p>
            </div>
          ))}
        </div>
      );
    }

    if (currentUrl === 'retro://guestbook') {
      return (
        <div className="max-w-xl mx-auto p-5 space-y-4">
          <div>
            <h1 className="text-[20px] font-bold text-[#000080]" style={{ fontFamily: 'Georgia, serif' }}>
              Visitor Guestbook
            </h1>
            <p className="text-[12px] text-[#555]">Leave a note on {PORTFOLIO_PROFILE.name}’s retro web wall.</p>
          </div>
          <form onSubmit={submitGuestbook} className="win-bevel-out p-3 space-y-2 bg-[#ececec]">
            <input
              value={gbAuthor}
              onChange={(e) => setGbAuthor(e.target.value)}
              placeholder="Your name"
              required
              className="w-full win-bevel-in px-2 py-1 text-[12px] bg-white text-black outline-none"
            />
            <textarea
              value={gbMessage}
              onChange={(e) => setGbMessage(e.target.value)}
              placeholder="Write a quick message..."
              rows={2}
              required
              className="w-full win-bevel-in px-2 py-1 text-[12px] bg-white text-black outline-none resize-none"
            />
            <button type="submit" className="win-btn px-3 py-1 text-[11.5px] font-bold">
              Sign Guestbook
            </button>
          </form>
          <div className="space-y-2.5">
            {guestEntries.map((g) => (
              <div key={g.id} className="border-b border-[#ddd] pb-2.5">
                <div className="flex justify-between text-[11.5px]">
                  <strong className="text-[#000080]">{g.author}</strong>
                  <span className="text-[#666]">{g.date}</span>
                </div>
                <p className="text-[12px] text-[#222] mt-0.5">{g.message}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-xl mx-auto p-5 space-y-3 text-[12.5px] leading-[1.65] text-[#222]">
        <h1 className="text-[20px] font-bold text-[#000080] border-b border-[#ccc] pb-2" style={{ fontFamily: 'Georgia, serif' }}>
          Classic Computing Notes
        </h1>
        <p>
          <strong>Windows 95 / 98 Desktop Paradigm (1995–1998):</strong> Introduced the taskbar, Start menu, beveled 3D button affordances, and the iconic teal <code>#008080</code> background chosen so dark-on-light window shadows stayed crisp on 256-color CRT displays.
        </p>
        <p>
          <strong>Real Live Search:</strong> Type any topic directly into the address bar or homepage search box above to query live Wikipedia encyclopedia articles right inside this retro browser!
        </p>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-h-0" style={{ background: 'var(--win-face)' }}>
      {/* Nav toolbar */}
      <div className="flex items-center gap-1 px-2 py-1 border-b shrink-0" style={{ borderColor: 'var(--win-shadow)' }}>
        <button type="button" disabled={histIdx === 0} onClick={goBack} className="win-btn px-2 py-0.5 text-[11px]">
          ← Back
        </button>
        <button type="button" disabled={histIdx >= history.length - 1} onClick={goForward} className="win-btn px-2 py-0.5 text-[11px]">
          →
        </button>
        <button type="button" onClick={refresh} title="Reload" className="win-btn px-1.5 py-0.5 text-[11px] inline-flex items-center">
          <RotateCw size={12} />
        </button>
        <button type="button" onClick={() => navigate('home://portal')} className="win-btn px-2 py-0.5 text-[11px]">
          Home
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(addressInput);
          }}
          className="flex-1 flex gap-1 min-w-0 ml-1"
        >
          <input
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Enter any URL (e.g. example.com) or search term..."
            className="flex-1 win-bevel-in px-2 py-0.5 text-[11.5px] font-mono outline-none min-w-0 bg-white text-black"
          />
          <button type="submit" className="win-btn px-2.5 py-0.5 text-[11px] font-semibold">
            Go
          </button>
        </form>
        {isExternalWebUrl(currentUrl) && (
          <a
            href={currentUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open in new tab"
            className="win-btn px-2 py-0.5 text-[11px] inline-flex items-center gap-1 no-underline shrink-0"
          >
            <ExternalLink size={11} /> Tab
          </a>
        )}
      </div>

      {/* Bookmarks bar */}
      <div className="flex items-center gap-2 px-2 py-0.5 border-b text-[10.5px] shrink-0 overflow-x-auto" style={{ borderColor: 'var(--win-shadow)' }}>
        <span style={{ color: 'var(--win-text-muted)' }}>Links:</span>
        {[
          ['Portal', 'home://portal'],
          ['Projects', 'pranav://projects'],
          ['Certifications', 'pranav://certs'],
          ['Guestbook', 'retro://guestbook'],
          ['Wiki', 'retro://wiki'],
          ['Wikipedia', 'https://en.m.wikipedia.org'],
          ['Example.com', 'https://example.com'],
        ].map(([lbl, url]) => (
          <button
            key={url}
            type="button"
            onClick={() => navigate(url)}
            className="underline hover:opacity-80 cursor-pointer whitespace-nowrap"
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* Web viewport: real sandboxed iframe for http/https URLs, honest fallback for frame-blocked sites */}
      {isExternalWebUrl(currentUrl) ? (
        isKnownFrameBlocked(currentUrl) ? (
          <div className="flex-1 win-bevel-in bg-white text-black flex items-center justify-center p-6">
            <div className="max-w-md w-full text-center space-y-3">
              <div className="text-[15px] font-bold text-[#111]">
                This website blocks embedding inside frames
              </div>
              <p className="text-[12px] text-[#444] leading-relaxed">
                <strong>{currentUrl}</strong> sends browser security headers (<code>X-Frame-Options</code> / CSP) that stop any website from displaying it inside an in-page iframe.
              </p>
              {currentUrl.toLowerCase().includes('youtube') && (
                <p className="text-[11.5px] text-[#444] bg-[#f4f2ec] border border-[#d4d0c8] p-2.5 text-left">
                  Tip: Paste a specific YouTube <strong>video, Shorts, or playlist link</strong> (e.g. <code>youtube.com/watch?v=...</code> or <code>youtu.be/...</code>) in the address bar above to watch it directly inside this PC!
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="win-btn px-3.5 py-1.5 text-[11.5px] font-semibold inline-flex items-center gap-1.5 no-underline"
                >
                  Open in new tab <ExternalLink size={12} />
                </a>
                {currentUrl.toLowerCase().includes('google') && (
                  <button
                    type="button"
                    onClick={() => navigate('home://portal')}
                    className="win-btn px-3 py-1.5 text-[11.5px] cursor-pointer"
                  >
                    Use in-PC search
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 win-bevel-in bg-white text-black">
            <div className="px-2.5 py-1.5 text-[11px] bg-[#f4f2ec] border-b border-[#d4d0c8] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="text-[#444]">
                {iframeLoading
                  ? `Loading ${currentUrl}...`
                  : iframeNotice
                    ? iframeNotice
                    : 'If the page appears blank, that site blocks iframe embedding (X-Frame-Options / CSP).'}
              </span>
              <a
                href={currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="win-btn px-2 py-0.5 text-[10.5px] font-semibold inline-flex items-center gap-1 no-underline shrink-0"
              >
                Open in new tab <ExternalLink size={10} />
              </a>
            </div>
            <iframe
              key={`${currentUrl}-${iframeKey}`}
              src={currentUrl}
              title={currentUrl}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              sandbox={
                currentUrl.startsWith('https://www.youtube-nocookie.com/embed/')
                  ? 'allow-scripts allow-same-origin allow-forms allow-popups'
                  : 'allow-scripts allow-forms allow-popups'
              }
              referrerPolicy="no-referrer-when-downgrade"
              className="flex-1 w-full border-0 bg-white"
              onLoad={() => {
                if (iframeTimerRef.current !== null) {
                  window.clearTimeout(iframeTimerRef.current);
                  iframeTimerRef.current = null;
                }
                setIframeLoading(false);
              }}
              onError={() => {
                if (iframeTimerRef.current !== null) {
                  window.clearTimeout(iframeTimerRef.current);
                  iframeTimerRef.current = null;
                }
                setIframeLoading(false);
                setIframeNotice('This site could not be embedded here. Use "Open in new tab" to view it.');
              }}
            />
          </div>
        )
      ) : (
        <div className="flex-1 win-bevel-in overflow-y-auto win-scrollbar bg-white text-black">
          {renderPage()}
        </div>
      )}

      {/* Status bar */}
      <div className="text-[10.5px] px-2 py-0.5 flex justify-between shrink-0" style={{ color: 'var(--win-text-muted)' }}>
        <span>{webLoading || iframeLoading ? 'Loading...' : 'Done'}</span>
        <span className="truncate max-w-[70%]">{currentUrl}</span>
      </div>
    </div>
  );
}
