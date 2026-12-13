import { useEffect, useMemo, useState } from "react";
import { Gamepad2, Search, LayoutGrid, Heart, Clock3, Settings, Plus, RefreshCw, Play, ChevronDown, Monitor, Gamepad, Library, SlidersHorizontal, Sparkles, Command, X, ExternalLink } from "lucide-react";

type Game = { id: string; title: string; source: string; launchPath?: string; launchArgs?: string; cover?: string; installDir?: string; };
const demoGames: Game[] = [
  { id:"demo-1", title:"Cyberpunk 2077", source:"Steam" },
  { id:"demo-2", title:"Forza Horizon 5", source:"Xbox" },
  { id:"demo-3", title:"Baldur's Gate 3", source:"Steam" },
  { id:"demo-4", title:"The Witcher 3: Wild Hunt", source:"GOG" },
  { id:"demo-5", title:"Hogwarts Legacy", source:"Epic Games" },
  { id:"demo-6", title:"Red Dead Redemption 2", source:"Rockstar" },
  { id:"demo-7", title:"Elden Ring", source:"Steam" },
  { id:"demo-8", title:"Starfield", source:"Xbox" }
];
const art: Record<string,string> = {
  "Cyberpunk 2077":"https://images.unsplash.com/photo-1605899435973-ca2d1a8431cf?w=900&q=85",
  "Forza Horizon 5":"https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=85",
  "Baldur's Gate 3":"https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=900&q=85",
  "The Witcher 3: Wild Hunt":"https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900&q=85",
  "Hogwarts Legacy":"https://images.unsplash.com/photo-1518709594023-6eab9bab7b23?w=900&q=85",
  "Red Dead Redemption 2":"https://images.unsplash.com/photo-1519681393784-d120267933ba?w=900&q=85",
  "Elden Ring":"https://images.unsplash.com/photo-1511497584788-876760111969?w=900&q=85",
  "Starfield":"https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=900&q=85"
};
const sourceClass = (s:string) => s.toLowerCase().replace(/[^a-z]/g,"");

export default function App() {
  const [games,setGames] = useState<Game[]>([]);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("All games");
  const [active,setActive] = useState("Library");
  const [mode,setMode] = useState<"desktop"|"fullscreen">("desktop");
  const [scanning,setScanning] = useState(false);
  const [notice,setNotice] = useState("Welcome to GameDeck PC");
  const [selected,setSelected] = useState<Game|null>(null);
  const [favorites,setFavorites] = useState<string[]>([]);
  const [showSettings,setShowSettings] = useState(false);

  const scan = async () => {
    if (!window.gameDeck) { setNotice("Preview mode — install the Windows app to scan your game libraries."); return; }
    setScanning(true);
    try { const found = await window.gameDeck.scanGames(); setGames(found); setNotice(`Scan complete — found ${found.length} installed games.`); }
    catch (e) { setNotice(`Scan failed: ${String(e)}`); }
    finally { setScanning(false); }
  };
  useEffect(() => { void scan(); }, []);
  const visible = useMemo(() => {
    let list = games;
    if (active === "Favourites") list = list.filter(g => favorites.includes(g.id));
    if (active === "Recently played") list = [];
    if (filter !== "All games") list = list.filter(g => g.source === filter);
    if (query.trim()) list = list.filter(g => g.title.toLowerCase().includes(query.toLowerCase()));
    return list;
  },[games,active,filter,query,favorites]);
  const launch = async (g:Game) => {
    if (!window.gameDeck || g.id.startsWith("demo-")) { setNotice(`Install the Windows app to launch ${g.title}.`); return; }
    try { await window.gameDeck.launchGame(g); setNotice(`Launching ${g.title}…`); }
    catch(e) { setNotice(`Couldn't launch ${g.title}: ${String(e)}`); }
  };
  const addManual = async () => {
    if (!window.gameDeck) { setNotice("Manual game adding is available in the installed Windows app."); return; }
    const game = await window.gameDeck.addManualGame();
    if (game) { setGames(old => [...old.filter(g=>g.id!==game.id),game]); setNotice(`Added ${game.title}.`); }
  };
  const toggleFav = (g:Game) => setFavorites(old => old.includes(g.id) ? old.filter(x=>x!==g.id) : [...old,g.id]);
  const sources = ["All games",...Array.from(new Set(games.map(g=>g.source))).sort()];
  return <div className={`app-shell ${mode === "fullscreen" ? "big-mode" : ""}`}>
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Gamepad2 size={23}/></div><div><strong>GAMEDECK</strong><span>PC</span></div></div>
      <div className="side-label">PLAY</div>
      <button className={`nav-item ${active==="Library"?"active":""}`} onClick={()=>setActive("Library")}><Library size={18}/> Library <span className="nav-count">{games.length}</span></button>
      <button className={`nav-item ${active==="Favourites"?"active":""}`} onClick={()=>setActive("Favourites")}><Heart size={18}/> Favourites</button>
      <button className={`nav-item ${active==="Recently played"?"active":""}`} onClick={()=>setActive("Recently played")}><Clock3 size={18}/> Recently played</button>
      <div className="side-label stores-label">YOUR STORES</div>
      {["Steam","Epic Games","GOG","Xbox","Ubisoft","EA","Battle.net"].map(s=><button key={s} className={`nav-item store-item ${filter===s?"active":""}`} onClick={()=>{setFilter(filter===s?"All games":s);setActive("Library")}}><span className={`store-dot ${sourceClass(s)}`}/>{s}<span className="nav-count">{games.filter(g=>g.source===s).length||"—"}</span></button>)}
      <div className="sidebar-bottom">
        <button className="nav-item" onClick={()=>setShowSettings(true)}><Settings size={18}/> Settings</button>
        <div className="profile"><div className="avatar">G</div><div><b>Gamer profile</b><small>Windows PC</small></div><ChevronDown size={15}/></div>
      </div>
    </aside>
    <main className="main">
      <header className="topbar">
        <div className="breadcrumb">GAMEDECK <span>/</span> {active.toUpperCase()}</div>
        <div className="top-actions">
          <div className="mode-switch"><button className={mode==="desktop"?"chosen":""} onClick={()=>setMode("desktop")}><Monitor size={15}/> Desktop</button><button className={mode==="fullscreen"?"chosen":""} onClick={()=>setMode("fullscreen")}><Gamepad size={15}/> Big Picture</button></div>
          <button className="icon-btn" title="Refresh libraries" onClick={scan}><RefreshCw size={17} className={scanning?"spin":""}/></button>
          <button className="avatar small-avatar">G</button>
        </div>
      </header>
      <section className="content">
        <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13}/> YOUR GAMING HUB</div><h1>{active === "Library" ? "Your library." : active === "Favourites" ? "Your favourites." : "Recently played."}</h1><p>Every game. One place. Ready when you are.</p></div><button className="primary-btn" onClick={addManual}><Plus size={17}/> Add game</button></div>
        <div className="hero">
          <div className="hero-art"><div className="hero-orb orb-one"/><div className="hero-orb orb-two"/><div className="hero-grid"/></div>
          <div className="hero-copy"><div className="hero-kicker">THE ULTIMATE PC GAME LIBRARY</div><h2>One library.<br/><em>All your games.</em></h2><p>Bring your PC games together and launch them from one beautifully simple place.</p><button className="hero-btn" onClick={scan}><RefreshCw size={15}/> Scan for games</button></div>
          <div className="hero-side"><div className="hero-stat"><b>{games.length}</b><span>GAMES FOUND</span></div><div className="hero-stat"><b>{new Set(games.map(g=>g.source)).size}</b><span>PLATFORMS</span></div></div>
        </div>
        <div className="library-toolbar"><div><h3>{active === "Library" ? "All games" : active}</h3><span>{visible.length} titles in view</span></div><div className="toolbar-controls"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search your games…"/>{query&&<button onClick={()=>setQuery("")}><X size={14}/></button>}</div><button className="filter-btn"><SlidersHorizontal size={16}/> Filter</button><button className="view-btn selected"><LayoutGrid size={17}/></button></div></div>
        {games.length===0 && !scanning ? <div className="empty-state"><div className="empty-icon"><Gamepad2 size={30}/></div><h3>Your library starts here</h3><p>Scan your PC for installed Steam and Epic games, or add an executable manually.</p><div className="empty-actions"><button className="primary-btn" onClick={scan}><RefreshCw size={16}/> Scan PC</button><button className="secondary-btn" onClick={addManual}><Plus size={16}/> Add manually</button></div><small>Store detection is being expanded as GameDeck develops.</small></div> :
          <div className="game-grid">{visible.map((g,i)=><article key={g.id} className={`game-card ${selected?.id===g.id?"picked":""}`} onClick={()=>setSelected(g)}><div className="cover-wrap"><img src={g.cover||art[g.title]||`https://images.unsplash.com/photo-1511512578047-dfb367046420?w=900&q=80&sig=${i}`} onError={e=>{(e.currentTarget as HTMLImageElement).style.opacity="0"}}/><div className="cover-shade"/><button className={`fav-btn ${favorites.includes(g.id)?"is-fav":""}`} onClick={e=>{e.stopPropagation();toggleFav(g)}}><Heart size={16} fill={favorites.includes(g.id)?"currentColor":"none"}/></button><button className="quick-play" onClick={e=>{e.stopPropagation();void launch(g)}}><Play size={19} fill="currentColor"/></button><span className="game-source">{g.source}</span></div><div className="game-meta"><b>{g.title}</b><span>{g.installDir ? "Installed on this PC" : "In your library"}</span></div></article>)}</div>}
        <div className="status-line"><span className="status-dot"/>{notice}<span className="status-right">GAMEDECK PC · EARLY ACCESS</span></div>
      </section>
    </main>
    {selected && <div className="detail-panel"><button className="close-detail" onClick={()=>setSelected(null)}><X size={18}/></button><div className="detail-art" style={{backgroundImage:`url(${selected.cover||art[selected.title]||""})`}}/><div className="detail-body"><span className="eyebrow">{selected.source.toUpperCase()}</span><h2>{selected.title}</h2><p>{selected.installDir||"Game details and library metadata will appear here."}</p><button className="primary-btn" onClick={()=>void launch(selected)}><Play size={16} fill="currentColor"/> Play game</button><button className="secondary-btn wide" onClick={()=>toggleFav(selected)}><Heart size={16}/> {favorites.includes(selected.id)?"Remove favourite":"Add to favourites"}</button></div></div>}
    {showSettings && <div className="modal-backdrop" onClick={()=>setShowSettings(false)}><div className="settings-modal" onClick={e=>e.stopPropagation()}><button className="close-detail" onClick={()=>setShowSettings(false)}><X size={18}/></button><div className="eyebrow">PREFERENCES</div><h2>GameDeck settings</h2><p>Choose how you want to use your gaming hub.</p><div className="setting-row"><div><b>Big Picture mode</b><small>Switch to a controller-friendly full-screen layout.</small></div><button className="secondary-btn" onClick={()=>{setMode("fullscreen");setShowSettings(false)}}>Enable</button></div><div className="setting-row"><div><b>Library scan</b><small>Find installed Steam and Epic games.</small></div><button className="secondary-btn" onClick={()=>{setShowSettings(false);void scan()}}>Scan now</button></div><div className="setting-row"><div><b>Supported stores</b><small>Steam and Epic manifest scanning in this first build. More integrations are planned.</small></div></div></div></div>}
  </div>;
}