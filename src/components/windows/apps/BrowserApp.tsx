import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { BLOG_POSTS, PORTFOLIO_PROFILE, PORTFOLIO_PROJECTS } from '../../../data/portfolio';
import { soundEngine } from '../../../audio/soundEngine';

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
    if (raw) return JSON.parse(raw) as GuestEntry[];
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

  const navigate = (input: string) => {
    soundEngine.playClick();
    const trimmed = input.trim();
    if (!trimmed) return;
    let url = trimmed;
    const isInternal =
      url.startsWith('home://') ||
      url.startsWith('pranav://') ||
      url.startsWith('retro://') ||
      url.startsWith('search://') ||
      url.startsWith('wiki://');
    if (!isInternal) {
      // Treat plain text queries directly as live web searches!
      url = `search://${encodeURIComponent(trimmed)}`;
    }
    const nextHist = history.slice(0, histIdx + 1);
    nextHist.push(url);
    setHistory(nextHist);
    setHistIdx(nextHist.length - 1);
    setAddressInput(url);
    setActivePostId(null);
  };

  // Run real CORS-enabled live web search via Wikipedia API when on search://
  useEffect(() => {
    if (!currentUrl.startsWith('search://')) return;
    const q = decodeURIComponent(currentUrl.replace('search://', '')).trim();
    if (!q) return;

    let cancelled = false;
    setWebLoading(true);
    setWebError(null);
    setWebResults([]);

    const endpoint = `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=8&srsearch=${encodeURIComponent(q)}`;
    fetch(endpoint)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const list = (data?.query?.search ?? []) as WikiSearchResult[];
        setWebResults(list);
      })
      .catch(() => {
        if (cancelled) return;
        setWebError('Live web search could not reach the internet right now. Showing local portfolio matches below.');
      })
      .finally(() => {
        if (!cancelled) setWebLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUrl]);

  // Fetch full readable article summary when clicking a live search hit
  useEffect(() => {
    if (!currentUrl.startsWith('wiki://')) return;
    const title = decodeURIComponent(currentUrl.replace('wiki://', '')).trim();
    if (!title) return;

    let cancelled = false;
    setWebLoading(true);
    setWebError(null);
    setWikiArticle(null);

    const endpoint = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exintro=0&exchars=3200&format=json&origin=*&titles=${encodeURIComponent(title)}`;
    fetch(endpoint)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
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
        if (!cancelled) setWebError('Could not load live article.');
      })
      .finally(() => {
        if (!cancelled) setWebLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUrl]);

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
                  rel="noreferrer"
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
                rel="noreferrer"
                className="text-[#000080] underline inline-flex items-center gap-1"
              >
                DuckDuckGo <ExternalLink size={10} />
              </a>
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(q)}`}
                target="_blank"
                rel="noreferrer"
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
            placeholder="Enter URL or type to search the web..."
            className="flex-1 win-bevel-in px-2 py-0.5 text-[11.5px] font-mono outline-none min-w-0 bg-white text-black"
          />
          <button type="submit" className="win-btn px-2.5 py-0.5 text-[11px] font-semibold">
            Go
          </button>
        </form>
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

      {/* White web viewport */}
      <div className="flex-1 win-bevel-in overflow-y-auto win-scrollbar bg-white text-black">
        {renderPage()}
      </div>

      {/* Status bar */}
      <div className="text-[10.5px] px-2 py-0.5 flex justify-between shrink-0" style={{ color: 'var(--win-text-muted)' }}>
        <span>{webLoading ? 'Connecting...' : 'Done'}</span>
        <span className="truncate max-w-[70%]">{currentUrl}</span>
      </div>
    </div>
  );
}
