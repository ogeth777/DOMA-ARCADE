import { useCallback, useEffect, useRef, useState } from "react";
import { getBestScore, recordGameResult } from "./core/profile";
import { intersects } from "./core/collision";
import {
  ArrowRight, Gamepad2, Globe2, Menu, Pause, Play, RotateCcw, ShieldCheck,
  Sparkles, Trophy, Wallet, X, Zap
} from "lucide-react";

type Game = {
  id: string;
  title: string;
  genre: string;
  description: string;
  accent: string;
  icon: string;
  status: "PLAY NOW" | "COMING SOON";
};

const games: Game[] = [
  { id: "runner", title: "DOMA RUNNER", genre: "PLATFORMER · 8-BIT", description: "Jump, dodge and chase the high score.", accent: "mint", icon: "runner", status: "PLAY NOW" },
  { id: "space", title: "DOMA SPACE", genre: "SHOOT 'EM UP · 16-BIT", description: "Defend the galaxy from endless waves.", accent: "purple", icon: "space", status: "COMING SOON" },
  { id: "maze", title: "DOMA MAZE", genre: "MAZE · 8-BIT", description: "Find your way through shifting mazes.", accent: "blue", icon: "maze", status: "COMING SOON" },
  { id: "racing", title: "DOMA RACING", genre: "RACING · 16-BIT", description: "Own the track. Beat the clock.", accent: "orange", icon: "racing", status: "COMING SOON" },
  { id: "breaker", title: "DOMA BREAKER", genre: "ARCADE · 8-BIT", description: "Smash through blocks and level up.", accent: "pink", icon: "breaker", status: "COMING SOON" },
  { id: "quest", title: "DOMA QUEST", genre: "ADVENTURE · 16-BIT", description: "Explore, collect and face the unknown.", accent: "gold", icon: "quest", status: "COMING SOON" },
];

function RunnerGame({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(true);
  const [over, setOver] = useState(false);
  const [best, setBest] = useState(() => getBestScore("runner"));
  const gameRef = useRef({ frame: 0, playerY: 0, velocity: 0, obstacleX: 650, score: 0, alive: true, jumping: false });

  const restart = useCallback(() => {
    gameRef.current = { frame: 0, playerY: 0, velocity: 0, obstacleX: 650, score: 0, alive: true, jumping: false };
    setScore(0); setOver(false); setRunning(true);
  }, []);

  const jump = useCallback(() => {
    const g = gameRef.current;
    if (!g.alive) return;
    if (g.playerY === 0) { g.velocity = -12; g.jumping = true; }
    if (!running && !over) setRunning(true);
  }, [running, over]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "Space" || event.code === "ArrowUp") { event.preventDefault(); if (over) restart(); else jump(); }
      if (event.code === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [jump, over, restart, onClose]);

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (document.hidden) setRunning(false);
    };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => document.removeEventListener("visibilitychange", pauseWhenHidden);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;
    let previousTime = 0;
    const frameDuration = 1000 / 60;
    const draw = (timestamp: number) => {
      const delta = previousTime === 0 ? frameDuration : Math.min(timestamp - previousTime, 50);
      previousTime = timestamp;
      const frameScale = delta / frameDuration;
      const g = gameRef.current;
      const w = canvas.width, h = canvas.height, ground = 238;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#0a1421"; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(91,205,255,.09)"; ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.fillStyle = "#17334a"; ctx.fillRect(0, ground, w, 4);
      ctx.fillStyle = "#42c9ff"; ctx.fillRect(0, ground + 4, w, 2);
      for (let i = 0; i < 12; i++) {
        const x = (i * 73 - (g.frame * 2 % w) + w) % w;
        ctx.fillStyle = "rgba(109,211,255,.55)"; ctx.fillRect(x, ground + 18, 3, 3);
      }
      if (running && !over) {
        g.frame += frameScale;
        g.velocity += 0.62 * frameScale; g.playerY = Math.min(0, g.playerY + g.velocity * frameScale);
        if (g.playerY === 0) { g.velocity = 0; g.jumping = false; }
        g.obstacleX -= (5 + Math.min(g.score / 180, 4)) * frameScale;
        if (g.obstacleX < -30) { g.obstacleX = w + 20 + Math.random() * 130; g.score += 10; setScore(g.score); }
        if (intersects(
          { x: 55, y: ground - 38 + g.playerY, width: 27, height: 30 },
          { x: g.obstacleX, y: ground - 34, width: 22, height: 34 },
        )) {
          g.alive = false; setOver(true); setRunning(false);
          const result = recordGameResult("runner", g.score);
          setBest(result.bestScore);
        }
      }
      // Player
      ctx.fillStyle = "#54d6ff"; ctx.fillRect(55, ground - 38 + g.playerY, 27, 30);
      ctx.fillStyle = "#0a1421"; ctx.fillRect(62, ground - 31 + g.playerY, 5, 5);
      ctx.fillStyle = "#a9efff"; ctx.fillRect(76, ground - 33 + g.playerY, 4, 4);
      // Obstacle
      ctx.fillStyle = "#ff6d8d"; ctx.fillRect(g.obstacleX, ground - 29, 22, 29);
      ctx.fillStyle = "#ff9bb0"; ctx.fillRect(g.obstacleX + 5, ground - 34, 12, 6);
      ctx.fillStyle = "#c4d6e5"; ctx.font = "12px monospace"; ctx.fillText("SPACE / ↑ TO JUMP", 18, 25);
      ctx.fillText("BEST " + best, w - 95, 25);
      if (!running && !over) {
        ctx.fillStyle = "rgba(3,8,15,.55)"; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#fff"; ctx.font = "bold 22px sans-serif"; ctx.textAlign = "center"; ctx.fillText("PAUSED", w / 2, 125); ctx.textAlign = "left";
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [running, over, best]);

  return <div className="game-overlay" role="dialog" aria-modal="true" aria-label="DOMA Runner game">
    <div className="game-window">
      <div className="game-top"><div><span className="live-dot" /> ARCADE SESSION <b>DOMA RUNNER</b></div><button className="icon-btn" onClick={onClose} aria-label="Close game"><X size={19} /></button></div>
      <div className="game-stats"><span>SCORE <b>{score.toString().padStart(4, "0")}</b></span><span>PERSONAL BEST <b>{best.toString().padStart(4, "0")}</b></span></div>
      <canvas ref={canvasRef} width={650} height={280} className="runner-canvas" onPointerDown={() => { if (over) restart(); else jump(); }} aria-label="DOMA Runner playfield. Tap to jump." role="button" tabIndex={0} />
      {over && <div className="game-message"><span className="eyebrow">RUN COMPLETE</span><h2>Nice run.</h2><p>You scored {score} points.</p><button className="primary-btn" onClick={restart}><RotateCcw size={16} /> Play again</button></div>}
      <div className="game-controls"><button className="secondary-btn" onClick={() => setRunning(v => !v)} disabled={over}>{running ? <Pause size={16} /> : <Play size={16} />}{running ? "Pause" : "Resume"}</button><button className="primary-btn" onClick={over ? restart : jump}>{over ? <RotateCcw size={16} /> : <ArrowRight size={16} />}{over ? "Restart" : "Jump"}</button></div>
      <p className="game-hint">Use SPACE or ↑ to jump. Avoid the red blocks.</p>
    </div>
  </div>;
}

function App() {
  const [active, setActive] = useState("Discover");
  const [showGame, setShowGame] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [filter, setFilter] = useState("ALL GAMES");
  const nav = ["Discover", "Games", "Leaderboard", "Wallet"];
  const openRunner = () => { setShowGame(true); setActive("Games"); };
  const filteredGames = filter === "ALL GAMES" ? games : games.filter(g => g.genre.includes(filter));

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#home" onClick={() => setActive("Discover")}><span className="brand-mark"><span /></span><span>DOMA<span className="brand-light">ARCADE</span><small>POWERED BY DOMA</small></span></a>
      <nav className="desktop-nav">{nav.map(item => <button key={item} className={active === item ? "nav-link active" : "nav-link"} onClick={() => setActive(item)}>{item}</button>)}</nav>
      <div className="top-actions"><span className="network-pill"><i /> DOMA MAINNET</span><button className="connect-btn" onClick={() => setActive("Wallet")}><Wallet size={15} /> Connect wallet</button><button className="mobile-menu" onClick={() => setMobileMenu(v => !v)} aria-label="Toggle menu"><Menu /></button></div>
    </header>
    {mobileMenu && <div className="mobile-nav">{nav.map(item => <button key={item} onClick={() => { setActive(item); setMobileMenu(false); }}>{item}</button>)}</div>}
    <main>
      {active === "Discover" && <>
        <section className="hero" id="home">
          <div className="hero-grid" />
          <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> THE NEXT LEVEL OF NOSTALGIA</div><h1>PLAY THE<br /><em>CLASSICS.</em><br />OWN THE FUTURE.</h1><p>A new arcade universe inspired by the 8-bit and 16-bit era.<br className="desktop-break" /> Built for the Doma community. Ready for the next high score.</p><div className="hero-buttons"><button className="primary-btn" onClick={openRunner}><Play size={16} fill="currentColor" /> PLAY NOW</button><button className="text-btn" onClick={() => setActive("Games")}>EXPLORE GAMES <ArrowRight size={16} /></button></div><div className="hero-meta"><span><Gamepad2 size={15} /> RETRO DNA</span><span><Zap size={15} /> ARCADE ENERGY</span><span><Globe2 size={15} /> DOMA ECOSYSTEM</span></div></div>
          <div className="hero-art" aria-label="Pixel arcade illustration"><div className="sun-disc" /><div className="pixel-orbit orbit-one" /><div className="pixel-orbit orbit-two" /><div className="hero-cabinet"><div className="cabinet-top">DOMA <b>ARCADE</b></div><div className="cabinet-screen"><div className="screen-stars">✦　·　✧　·　✦</div><div className="screen-title">INSERT<br />COIN</div><div className="screen-ship">◆</div><div className="screen-footer">PRESS START</div></div><div className="cabinet-controls"><span /><i /><i /><i /></div></div><div className="float-chip chip-a"><Sparkles size={14} /> 8-BIT SOUL</div><div className="float-chip chip-b"><Trophy size={14} /> NEW HIGH SCORE</div></div>
          <div className="hero-index">001 <span>/</span> 008</div>
        </section>
        <section className="section-block">
          <div className="section-heading"><div><div className="eyebrow">PICK YOUR PLAYER</div><h2>THE ARCADE <em>LINEUP</em></h2></div><button className="text-btn" onClick={() => setActive("Games")}>VIEW ALL GAMES <ArrowRight size={16} /></button></div>
          <div className="game-grid">{games.slice(0, 3).map((game, index) => <GameCard key={game.id} game={game} index={index} onPlay={openRunner} />)}</div>
        </section>
        <section className="bottom-strip"><div><span className="eyebrow">BUILT FOR THE DOMA COMMUNITY</span><h2>YOUR NEXT HIGH SCORE<br /><em>STARTS HERE.</em></h2></div><button className="primary-btn" onClick={() => setActive("Games")}>ENTER THE ARCADE <ArrowRight size={16} /></button></section>
      </>}
      {active === "Games" && <section className="page-section"><div className="eyebrow">THE GAME LIBRARY</div><h1 className="page-title">CHOOSE YOUR <em>GAME.</em></h1><p className="page-lead">Original arcade experiences with a classic 8-bit and 16-bit spirit.</p><div className="filter-row">{["ALL GAMES", "PLATFORMER", "SHOOT 'EM UP", "MAZE", "RACING", "ARCADE"].map(f => <button key={f} onClick={() => setFilter(f)} className={filter === f ? "filter active" : "filter"}>{f}</button>)}</div><div className="game-grid library-grid">{filteredGames.map((game, index) => <GameCard key={game.id} game={game} index={index} onPlay={openRunner} />)}</div></section>}
      {active === "Leaderboard" && <section className="page-section"><div className="eyebrow">THE SCOREBOARD</div><h1 className="page-title">CHASE THE <em>HIGH SCORE.</em></h1><div className="empty-panel"><Trophy size={34} /><h2>The leaderboard is warming up.</h2><p>Real rankings will appear when player accounts and verified score submissions are connected. No invented scores here.</p></div></section>}
      {active === "Wallet" && <section className="page-section"><div className="eyebrow">YOUR WEB3 ARCADE IDENTITY</div><h1 className="page-title">DOMA <em>WALLET.</em></h1><div className="wallet-panel"><div className="wallet-icon"><Wallet size={28} /></div><h2>Your arcade wallet</h2><p>Connect an existing EVM wallet to prepare for Doma Mainnet features. Embedded wallet creation is not enabled yet.</p><div className="chain-row"><span>NETWORK</span><b>DOMA MAINNET · 97477</b></div><div className="wallet-note"><ShieldCheck size={17} /> No keys are stored by this demo. No transactions are simulated.</div><button className="secondary-btn" disabled><Wallet size={16} /> Wallet connection coming next</button></div></section>}
    </main>
    <footer><a className="footer-brand" href="#home">DOMA ARCADE<span>© 2026 · BUILT FOR THE DOMA COMMUNITY</span></a><div className="footer-links"><a href="https://doma.xyz" target="_blank" rel="noreferrer">DOMA PROTOCOL <ArrowRight size={12} /></a><a href="#home">BACK TO TOP ↑</a></div></footer>
    {showGame && <RunnerGame onClose={() => setShowGame(false)} />}
  </div>;
}

function GameCard({ game, index, onPlay }: { game: Game; index: number; onPlay: () => void }) {
  return <article className={`game-card ${game.accent}`}>
    <div className="card-art"><div className="art-grid" /><div className="art-sun" /><div className="art-label">GAME 0{index + 1}</div><div className={`game-glyph ${game.icon}`}>{game.icon === "runner" ? "▰" : game.icon === "space" ? "✦" : game.icon === "maze" ? "╬" : game.icon === "racing" ? "▰" : game.icon === "breaker" ? "▦" : "◆"}</div><div className="art-bottom">{game.genre}</div></div>
    <div className="card-info"><div><h3>{game.title}</h3><p>{game.description}</p></div><button className={game.status === "PLAY NOW" ? "card-play" : "card-soon"} onClick={game.status === "PLAY NOW" ? onPlay : undefined} disabled={game.status !== "PLAY NOW"}>{game.status === "PLAY NOW" ? <><Play size={13} fill="currentColor" /> PLAY</> : "SOON"}</button></div>
  </article>;
}

export default App;