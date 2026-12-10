import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import anime from 'animejs';
import Lenis from 'lenis';
import L from 'leaflet';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Archive, Camera, Compass, MapPin, Menu,
  Radio, Search, ShieldCheck, X, ChevronDown, Clock3, Eye, Instagram, Mail,
} from 'lucide-react';
import { destinations, stories } from './data.js';
import { allParanormalLocations } from './data/allParanormalLocations.js';
import { getEnrichedLocationDetails } from './data/locationDetailsEnricher.js';
import { IndiaStateMapExplorer } from './components/IndiaStateMapExplorer.jsx';
import { HorrorProvider, useHorror } from './context/HorrorContext.jsx';
import { EvidenceCollectionProvider, useEvidence } from './context/EvidenceCollectionContext.jsx';
import { LocationHorrorScene } from './components/LocationHorrorScene.jsx';
import { CursorFlashlight } from './components/CursorFlashlight.jsx';
import { HauntedCCTVOverlay } from './components/HauntedCCTVOverlay.jsx';
import { ParanormalInvestigationModal } from './components/ParanormalInvestigationModal.jsx';
import { HorrorControlsDock } from './components/HorrorControlsDock.jsx';
import { FlyingBatsBackground } from './components/FlyingBatsBackground.jsx';
import { AnomalyDirector } from './components/AnomalyDirector.jsx';
import { EvidenceLocker } from './components/EvidenceLocker.jsx';
import { SpiritRadio } from './components/SpiritRadio.jsx';
import { HauntedPhotograph } from './components/HauntedPhotograph.jsx';
import { ParanormalLoadingScreen } from './components/ParanormalLoadingScreen.jsx';
import { IndianLanguageSwitcher } from './components/IndianLanguageSwitcher.jsx';
import { InformativeVideoModal } from './components/InformativeVideoModal.jsx';
const GamePage = lazy(() => import('./pages/GamePage.jsx'));

const top10MapCategories = {
  Fort: 'Haunted Forts',
  Coast: 'Haunted Beaches',
  Village: 'Abandoned Villages',
  Forest: 'Haunted Forests',
  'Industrial ruins': 'Historical Mystery Sites',
  Stepwell: 'Mysterious Buildings',
  Landscape: 'Historical Mystery Sites',
  'Film & culture': 'Paranormal Folklore Locations',
  Palace: 'Mysterious Buildings',
};

const mapLocations = [
  ...destinations.map((destination) => ({
    id: destination.id,
    name: destination.name,
    state: destination.state,
    location: destination.location,
    region: destination.region,
    category: top10MapCategories[destination.category] || 'Paranormal Folklore Locations',
    coordinates: destination.coordinates,
    image: destination.image,
    imageAlt: destination.imageAlt,
    description: destination.history,
    folklore: destination.legend,
    sources: destination.imageCredit
      ? [{ label: `Photo: ${destination.imageCredit.source}`, url: destination.imageCredit.url }]
      : [],
    isTop10: true,
    rank: destination.rank,
  })),
  ...allParanormalLocations.map((location) => ({ ...location, isTop10: false, rank: null })),
];

const indianStatesAndUTs = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam',
  'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
  'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

const mapCategories = [
  'Haunted Forts',
  'Haunted Beaches',
  'Abandoned Villages',
  'Haunted Forests',
  'Mysterious Buildings',
  'Historical Mystery Sites',
  'Paranormal Folklore Locations',
];

const navItems = [
  ['Home', '/'],
  ['Play Game', '/game'],
  ['Destinations', '/destinations'],
  ['India Map', '/india-map'],
  ['Evidence', '/evidence'],
  ['Stories', '/stories'],
  ['About', '/about'],
  ['Contact', '/contact'],
];

function useReveal(deps = []) {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const animation = anime({
          targets: entry.target, opacity: [0, 1], translateY: [24, 0],
          duration: 850, easing: 'easeOutCubic', delay: Math.min(Number(entry.target.dataset.delay || 0), 400),
        });
        entry.target._revealAnimation = animation;
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    root.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el));

    // Staggered reveal for rules list items & photo unblur-zoom on scroll
    const staggerObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const target = entry.target;
        if (target.classList.contains('rules-list')) {
          anime({
            targets: target.querySelectorAll('li'),
            opacity: [0, 1],
            translateX: [-14, 0],
            delay: anime.stagger(85),
            duration: 550,
            easing: 'easeOutCubic',
          });
        } else {
          target.classList.add('is-in-view');
        }
        staggerObserver.unobserve(target);
      });
    }, { threshold: 0.16 });

    root.querySelectorAll('.rules-list, .haunted-photo-frame, .visit-card, .legend-card, .dossier-place-card, .evidence-card, .case-file-card, .rules-card-panel, .yt-info-card').forEach((el) =>
      staggerObserver.observe(el)
    );

    return () => {
      observer.disconnect();
      staggerObserver.disconnect();
      root.querySelectorAll('[data-reveal]').forEach((el) => {
        if (el._revealAnimation) el._revealAnimation.pause();
      });
    };
  // Content changes need a new observer so newly rendered cards animate.
  }, deps);
  return ref;
}

function ScrollRevealObserver() {
  const { pathname } = useLocation();
  useEffect(() => {
    const selector = '.legend-card, .dossier-place-card, .evidence-card, .case-file-card, .rules-card-panel, .yt-info-card, .haunted-photo-frame, .visit-card';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      document.querySelectorAll(selector).forEach((el) => el.classList.add('is-in-view'));
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in-view');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.08 }
    );

    const observeAll = () => {
      document.querySelectorAll(selector).forEach((el) => {
        if (!el.classList.contains('is-in-view')) io.observe(el);
      });
    };

    observeAll();
    const mo = new MutationObserver(observeAll);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);
  return null;
}

function ScrollProgressBar() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    let rafId = null;
    const update = () => {
      const scrollY = window.scrollY;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = h > 0 ? Math.min(1, Math.max(0, scrollY / h)) : 0;
      setPct(ratio * 100);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.documentElement.style.setProperty('--scroll-y', `${Math.min(scrollY, 900)}px`);
        document.documentElement.style.setProperty('--scroll-depth', ratio.toFixed(3));
      }
      rafId = null;
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);
  return (
    <>
      <div className="scroll-progress-bar" style={{ width: `${pct}%` }} aria-hidden="true" />
      <div className="scroll-depth-vignette" aria-hidden="true" />
    </>
  );
}

function ScrollManager() {
  const location = useLocation();
  useEffect(() => {
    if (location.pathname === '/india-map' || location.pathname === '/game' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({
      duration: 0.9,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.2,
    });
    let frame;
    const raf = (time) => { lenis.raf(time); frame = requestAnimationFrame(raf); };
    frame = requestAnimationFrame(raf);
    return () => { cancelAnimationFrame(frame); lenis.destroy(); };
  }, [location.pathname]);
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return null;
}

function PageMotion({ children }) {
  const location = useLocation();
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const animation = anime({ targets: ref.current, opacity: [0.35, 1], translateY: [8, 0], duration: 520, easing: 'easeOutQuart' });
    return () => animation.pause();
  }, [location.pathname]);
  return <div ref={ref} className="page-transition">{children}</div>;
}

function CinematicAtmosphere() {
  const particleCount = window.matchMedia('(max-width: 700px)').matches ? 10 : 24;
  return <div className="cinematic-atmosphere" aria-hidden="true">
    <div className="atmosphere-fog atmosphere-fog-a" />
    <div className="atmosphere-fog atmosphere-fog-b" />
    <div className="atmosphere-lightning" />
    <div className="atmosphere-ghost" />
    <div className="atmosphere-particles">
      {Array.from({ length: particleCount }, (_, index) => <i key={index} style={{ '--particle': index }} />)}
    </div>
  </div>;
}

function SessionIntro({ onComplete }) {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onComplete();
      return undefined;
    }
    const timeline = anime.timeline({ easing: 'easeOutExpo' })
      .add({ targets: '.session-intro-fog', opacity: [0, 0.7], scale: [1.08, 1], duration: 900 })
      .add({ targets: '.session-intro-particle', opacity: [0, 1], scale: [0.2, 1], boxShadow: ['0 0 0 rgba(139,92,246,0)', '0 0 32px rgba(139,92,246,.9)'], duration: 800 }, '-=350')
      .add({ targets: '.session-intro-symbol', opacity: [1, 1], rotate: [0, 360], scale: [0.72, 1], duration: 1200 }, '-=500')
      .add({ targets: '.session-intro-title', opacity: [0, 1], translateY: [18, 0], letterSpacing: ['.08em', '.18em'], duration: 900 }, '-=650')
      .add({ targets: '.session-intro-subtitle', opacity: [0, 1], translateY: [10, 0], duration: 700 }, '-=550')
      .add({ targets: '.session-intro-actions', opacity: [0, 1], duration: 500 }, '-=350');
    const timer = window.setTimeout(() => onComplete(), 5200);
    return () => {
      window.clearTimeout(timer);
      timeline.pause();
      if (audioRef.current) {
        audioRef.current.context.close();
        audioRef.current = null;
      }
    };
  }, [onComplete]);

  const toggleSound = () => {
    if (soundEnabled) {
      if (audioRef.current) audioRef.current.context.close();
      audioRef.current = null;
      setSoundEnabled(false);
      return;
    }
    try {
      const context = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 52;
      gain.gain.value = 0.018;
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      audioRef.current = { context, oscillator };
      setSoundEnabled(true);
    } catch (error) {
      console.warn('Cinematic intro audio is unavailable.', error);
      setSoundEnabled(false);
    }
  };

  return <div className="session-intro" role="dialog" aria-label="Cinematic opening sequence" aria-modal="true">
    <div className="session-intro-fog" />
    <div className="session-intro-particle" />
    <div className="session-intro-symbol" aria-hidden="true">
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="48" />
        <path d="M60 18 99 92H21Z" />
        <circle cx="60" cy="60" r="9" />
      </svg>
      <span className="symbol-sweep" />
    </div>
    <h1 className="session-intro-title">INDIA PARANORMAL EXPLORER</h1>
    <p className="session-intro-subtitle">ENTER THE WORLD OF THE UNKNOWN</p>
    <div className="session-intro-actions">
      <button type="button" onClick={onComplete}>Skip Intro <ArrowRight size={14} /></button>
      <button type="button" onClick={toggleSound} aria-pressed={soundEnabled}>{soundEnabled ? 'Sound On' : 'Sound Off'}</button>
    </div>
  </div>;
}

function LoadingScreen() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(false);
      return undefined;
    }
    let exit;
    const entrance = anime.timeline({ easing: 'easeOutCubic' })
      .add({ targets: '.loader-ring', opacity: [0, 1], rotate: [-70, 0], duration: 500 })
      .add({ targets: '.loader-mark span', opacity: [0, 1], translateY: [12, 0], delay: anime.stagger(35), duration: 420 }, '-=180')
      .add({ targets: '.loader-rule', scaleX: [0, 1], duration: 550 }, '-=180');
    const timer = window.setTimeout(() => {
      exit = anime({ targets: '.loading-screen', opacity: [1, 0], duration: 500, easing: 'easeInOutQuad', complete: () => setVisible(false) });
    }, 850);
    return () => { window.clearTimeout(timer); entrance.pause(); if (exit) exit.pause(); };
  }, []);
  if (!visible) return null;
  return <div className="loading-screen" role="status" aria-label="Loading Paranormal India"><span className="loader-ring" aria-hidden="true" /><span className="loader-mark"><span>PARANORMAL</span> <span>INDIA</span></span><span className="loader-rule" /><span className="loader-caption">GATHERING THE STORIES</span></div>;
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => {
    const updateScrollState = () => setScrolled(window.scrollY > 24);
    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);
  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen);
    return () => document.body.classList.remove('menu-open');
  }, [menuOpen]);
  return <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
    <Link to="/" className="brand" aria-label="Paranormal India home"><span className="brand-mark">P<span>·</span>I</span><span className="brand-name">PARANORMAL <b>INDIA</b></span></Link>
    <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
      {navItems.map(([label, path]) => <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>{label}</NavLink>)}
      <IndianLanguageSwitcher />
      <Link to="/destinations" className="nav-cta">Begin exploring <ArrowUpRight size={14} /></Link>
    </nav>
    <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>{menuOpen ? <X /> : <Menu />}</button>
  </header>;
}

function Footer() {
  return <footer className="site-footer">
    <div className="footer-main">
      <div><Link to="/" className="brand footer-brand"><span className="brand-mark">P<span>·</span>I</span><span className="brand-name">PARANORMAL <b>INDIA</b></span></Link><p>For the curious, not the convinced.<br />Stories rooted in place. Told with care.</p></div>
      <div className="footer-links"><span className="eyebrow">Explore</span><Link to="/destinations">All destinations</Link><Link to="/india-map">The map</Link><Link to="/stories">Field notes</Link><Link to="/contact">Contact</Link></div>
      <div className="footer-links"><span className="eyebrow">A note before you go</span><p>Legends are not evidence. Respect local communities, protected sites and safety notices.</p><Link to="/about">Our approach <ArrowUpRight size={13} /></Link></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} Paranormal India</span><span>Made for the beautifully curious.</span><span className="footer-social"><Instagram size={14} /> <Mail size={14} /></span></div>
    <div className="footer-credit-row">
      Designed &amp; Developed by{' '}
      <a
        href="https://coderboyz.vercel.app/"
        target="_blank"
        rel="noopener noreferrer"
        className="footer-coderboyz-link"
      >
        CoderBoyz
      </a>
    </div>
  </footer>;
}

function Image({ src, alt, className = '', loading = 'lazy' }) {
  return <img src={src} alt={alt} className={className} loading={loading} />;
}

function DestinationCard({ destination, index = 0 }) {
  return <Link to={`/destinations/${destination.id}`} className="destination-card" data-reveal data-delay={(index % 3) * 90}>
    <div className="card-image-wrap"><Image src={destination.image} alt={destination.imageAlt} /><span className="card-index">{String(destination.rank).padStart(2, '0')}</span><span className="card-arrow"><ArrowUpRight size={17} /></span>{destination.imageCredit && <span className="card-credit">{destination.imageCredit.author} · {destination.imageCredit.source}</span>}</div>
    <div className="card-meta"><span>{destination.state}</span><span>{destination.category}</span></div><h3>{destination.name}</h3><p>{destination.legend}</p><span className="card-explore">Explore More <ArrowRight size={13} /></span>
  </Link>;
}

function PhotoCredit({ credit }) {
  if (!credit) return null;
  return <a className="photo-credit" href={credit.url} target="_blank" rel="noreferrer">
    Photo: {credit.author} · {credit.source} · {credit.license}
  </a>;
}

function SectionHeading({ eyebrow, title, copy, link, linkLabel }) {
  return <div className="section-heading" data-reveal>
    <div><span className="eyebrow"><i />{eyebrow}</span><h2>{title}</h2></div>
    {copy && <p>{copy}</p>}
    {link && <Link className="text-link" to={link}>{linkLabel || 'Discover more'} <ArrowRight size={15} /></Link>}
  </div>;
}

function StoryCard({ story, index }) {
  return <Link to={`/stories/${story.slug}`} className="story-card" data-reveal data-delay={index * 100}>
    <div className="story-image"><Image src={story.image} alt={story.place} /><span className="story-open"><ArrowUpRight size={17} /></span>{story.imageCredit && <span className="card-credit">{story.imageCredit.author} · {story.imageCredit.source}</span>}</div>
    <span className="eyebrow">{story.category}</span><h3>{story.title}</h3><p>{story.dek}</p><span className="story-place"><MapPin size={13} /> {story.place}</span>
  </Link>;
}

function Home() {
  const ref = useReveal();
  const heroRef = useRef(null);
  const counterRef = useRef(null);
  const { setFlashlightMode, setRadioOpen } = useHorror();
  const { collectedCount, totalCount } = useEvidence();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const animation = anime.timeline({ easing: 'easeOutExpo' })
      .add({ targets: '.hero-kicker', opacity: [0, 1], translateY: [12, 0], duration: 750 })
      .add({ targets: '.hero-char', opacity: [0, 1], translateY: [24, 0], delay: anime.stagger(42), duration: 750 }, '-=420')
      .add({ targets: '.hero-subtitle, .hero-copy, .hero-actions', opacity: [0, 1], translateY: [15, 0], delay: anime.stagger(140), duration: 800 }, '-=500');
    return () => animation.pause();
  }, []);
  useEffect(() => {
    const node = heroRef.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const move = (event) => {
      const bounds = node.getBoundingClientRect();
      node.style.setProperty('--parallax', `${((event.clientY - bounds.top) / bounds.height - 0.5) * -22}px`);
    };
    node.addEventListener('pointermove', move);
    return () => node.removeEventListener('pointermove', move);
  }, []);
  useEffect(() => {
    const root = counterRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (root) root.querySelectorAll('.stat-value').forEach((el) => { el.textContent = el.dataset.target; });
      return undefined;
    }
    let animation;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      animation = anime({
        targets: root.querySelectorAll('.stat-value'),
        innerHTML: [0, (element) => Number(element.dataset.target)],
        round: 1,
        duration: 1300,
        delay: anime.stagger(140),
        easing: 'easeOutExpo',
      });
      observer.disconnect();
    }, { threshold: 0.35 });
    observer.observe(root);
    return () => { observer.disconnect(); if (animation) animation.pause(); };
  }, []);
  return <main ref={ref}>
    <section className="hero" ref={heroRef}>
      <div className="hero-backdrop" /><div className="hero-vignette" /><div className="fog fog-one" /><div className="fog fog-two" />
      <div className="hero-particles" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
      <div className="hero-content">
        <div className="hero-kicker"><span className="live-dot" /> SOME PLACES NEVER LET YOU LEAVE <span className="kicker-line" /> INDIA, AFTER DARK</div>
        <h1 className="hero-title"><span className="hero-line">{'PARANORMAL'.split('').map((letter, index) => <span className="hero-char" key={`paranormal-${index}`}>{letter}</span>)}</span><span className="hero-line title-last">{'INDIA'.split('').map((letter, index) => <span className="hero-char" key={`india-${index}`}>{letter}</span>)}</span></h1>
        <h2 className="hero-subtitle">Discover India’s Most Mysterious and Haunted Destinations.</h2>
        <p className="hero-copy">Explore abandoned villages, mysterious forts, haunted forests and unexplained legends hidden across India.</p>
        <div className="hero-actions"><Link to="/destinations" className="button button-primary" data-magnetic>Explore the unknown <ArrowUpRight size={16} /></Link><Link to="/destinations" className="button button-quiet">Discover Top 10 <ArrowRight size={15} /></Link></div>
      </div>
      <div className="hero-bottom"><span><MapPin size={14} /> 10 LOCATIONS · 10 STORIES</span><a href="#intro">SCROLL TO WANDER <ArrowDown size={13} /></a><span>26° 55' N&nbsp; / &nbsp;75° 47' E</span></div><div className="hero-side-note">A FIELD GUIDE TO THE UNSEEN</div>
    </section>
    <section className="intro-section content-wrap" id="intro">
      <div className="intro-stamp" data-reveal><span>EST.</span><strong>IN</strong><span>STORIES</span><i>✳</i></div>
      <div className="intro-copy" data-reveal><span className="eyebrow"><i /> THE LINE BETWEEN HISTORY & HAUNTING</span><h2>Every place has<br />a <em>story.</em> Some have<br />a shadow.</h2><p>From forts reclaimed by the desert to quiet coastlines after dusk, we follow the stories that cling to India’s most extraordinary places. We separate what is known from what is told—and leave room for wonder.</p><Link to="/about" className="text-link">A little about us <ArrowRight size={15} /></Link></div>
      <div className="intro-aside" data-reveal><span className="vertical-label">A STUDY IN THE UNSEEN</span><div className="intro-photo"><Image src={destinations[0].image} alt={destinations[0].imageAlt} /><span className="photo-caption">01 / Bhangarh Fort, Rajasthan</span></div></div>
    </section>
    <section className="featured-section content-wrap"><SectionHeading eyebrow="THE FIELD GUIDE · RANKED 01—10" title={<>India’s Top 10 <em>mysteries.</em></>} copy="From desert ruins to hill-country legends: all ten places, ranked and ready to explore." link="/destinations" linkLabel="Filter the field guide" /><div className="featured-grid">{destinations.map((destination, i) => <DestinationCard key={destination.id} destination={destination} index={i} />)}</div></section>
    <section className="interactive-map-section content-wrap" id="india-map-section" data-reveal>
      <SectionHeading
        eyebrow="INTERACTIVE FIELD ATLAS · ALL 36 STATES & TERRITORIES"
        title={<>Explore India’s haunted map <em>by state.</em></>}
        copy="Click on any state on the map to discover all mysterious places, haunted ruins, and local folklore across that region."
        link="/india-map"
        linkLabel="Open full screen atlas"
      />
      <IndiaStateMapExplorer initialSelectedState={null} />
    </section>
    <section className="quote-band"><div className="quote-image" /><div className="quote-inner" data-reveal><span className="eyebrow"><i /> A NOTE ON THE UNEXPLAINED</span><blockquote>“The past is never dead.<br />It’s not even <em>past.</em>”</blockquote><span className="quote-attribution">— WILLIAM FAULKNER</span></div></section>
    <section className="numbers-section content-wrap" ref={counterRef} data-reveal><div className="number-intro"><span className="eyebrow"><i /> THE FIELD GUIDE, BY NUMBERS</span><h2>More than<br />a <em>ghost story.</em></h2></div><div className="stat"><strong><span className="stat-value" data-target="68">0</span><sup>+</sup></strong><span>places across India</span></div><div className="stat"><strong><span className="stat-value" data-target="36">0</span></strong><span>states & territories</span></div><div className="stat"><strong><span>0</span></strong><span>claims of proof</span></div></section>
    <section className="stories-section content-wrap"><SectionHeading eyebrow="AFTER THE FOOTSTEPS" title={<>Field notes from the <em>unknown.</em></>} link="/stories" linkLabel="Read all stories" /><div className="story-grid">{stories.map((story, i) => <StoryCard key={story.slug} story={story} index={i} />)}</div></section>
    <section className="content-wrap home-archive-preview" data-reveal>
      <div>
        <span className="eyebrow"><i /> CLASSIFIED INVESTIGATION ARCHIVE</span>
        <h3>Evidence collected: <em>{collectedCount} / {totalCount}</em></h3>
        <p>Use Flashlight Mode 2.0, Spirit Radio EVP frequencies, Haunted Photographs, and CCTV Tape Review to uncover fictional clues across India.</p>
      </div>
      <div className="home-archive-actions">
        <Link to="/evidence" className="button button-primary"><Archive size={15} /> Open Evidence Archive</Link>
        <button type="button" className="button button-outline" onClick={() => setRadioOpen(true)}><Radio size={15} /> Spirit Radio</button>
        <button type="button" className="button button-quiet" onClick={() => setFlashlightMode(true)}>Flashlight Mode</button>
      </div>
    </section>
    <section className="home-cta content-wrap" data-reveal><div><span className="eyebrow"><i /> THE ROAD IS YOURS</span><h2>Curiosity is a<br /><em>compass.</em></h2></div><Link to="/india-map" className="round-link"><Compass size={28} /><span>Find your way<br />into the unknown</span><ArrowUpRight size={17} /></Link></section>
  </main>;
}

function PageHero({ eyebrow, title, description, image, imageAlt }) {
  return <section className="page-hero"><div className="page-hero-image" style={{ backgroundImage: `url("${image}")` }} role="img" aria-label={imageAlt} /><div className="page-hero-shade" /><div className="page-hero-content"><span className="eyebrow"><i />{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div></section>;
}

function Destinations() {
  const [query, setQuery] = useState('');
  const [state, setState] = useState('All states');
  const [category, setCategory] = useState('All types');
  const [sort, setSort] = useState('Rank · 01 → 10');
  const gridRef = useReveal([query, state, category, sort]);
  const states = ['All states', ...new Set(destinations.map((item) => item.state))];
  const categories = ['All types', ...new Set(destinations.map((item) => item.category))];
  const filtered = useMemo(() => {
    const list = destinations.filter((item) => {
      const matchesText = `${item.name} ${item.state} ${item.intro}`.toLowerCase().includes(query.toLowerCase());
      return matchesText && (state === 'All states' || item.state === state) && (category === 'All types' || item.category === category);
    });
    return list.sort((a, b) => sort === 'Rank · 10 → 01' ? b.rank - a.rank : a.rank - b.rank);
  }, [query, state, category, sort]);
  const clear = () => { setQuery(''); setState('All states'); setCategory('All types'); setSort('Rank · 01 → 10'); };
  return <main className="inner-page">
    <PageHero eyebrow="THE FIELD GUIDE · 01—10" title={<>Places where<br />stories <em>linger.</em></>} description="A living atlas of India's curious corners—where documented history meets the stories passed down after dark." image={destinations[0].image} imageAlt={destinations[0].imageAlt} />
    <section className="content-wrap destination-browser"><div className="browse-heading"><div><span className="eyebrow"><i /> THE COLLECTION</span><h2>Choose your <em>elsewhere.</em></h2></div><span className="result-count">{filtered.length} PLACES FOUND</span></div>
      <div className="filter-bar">
        <label className="search-field"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a place, state..." aria-label="Search destinations" />{query && <button onClick={() => setQuery('')} aria-label="Clear search"><X size={15} /></button>}</label>
        <label className="select-field"><span className="sr-only">Filter by state</span><select value={state} onChange={(e) => setState(e.target.value)}>{states.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label>
        <label className="select-field"><span className="sr-only">Filter by type</span><select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label>
        <label className="select-field sort-field"><span className="sr-only">Sort by ranking</span><select value={sort} onChange={(e) => setSort(e.target.value)}><option>Rank · 01 → 10</option><option>Rank · 10 → 01</option></select><ChevronDown size={14} /></label>
      </div>
      <div className="destination-grid" ref={gridRef}>{filtered.map((destination, index) => <DestinationCard key={destination.id} destination={destination} index={index} />)}</div>
      {filtered.length === 0 && <div className="empty-state"><Search size={25} /><h3>No places found.</h3><p>Try a different search, region or type.</p><button className="button button-outline" onClick={clear}>Clear all filters</button></div>}
      <p className="safety-note"><ShieldCheck size={17} /><span><b>Travel thoughtfully.</b> Some places are fragile, private or unsafe to enter. Check current visitor guidance and respect all local restrictions.</span></p>
    </section>
  </main>;
}

function createDestinationPopup(destination, onExplore) {
  const popup = document.createElement('div');
  popup.className = 'destination-popup';
  const image = document.createElement('img');
  image.src = destination.image;
  image.alt = destination.imageAlt;
  image.loading = 'lazy';
  popup.append(image);
  const title = document.createElement('strong');
  title.textContent = destination.name;
  popup.append(title);
  const location = document.createElement('span');
  location.textContent = destination.rank
    ? `${destination.state} · Rank ${String(destination.rank).padStart(2, '0')}`
    : `${destination.state} · ${destination.category || 'Folklore Site'}`;
  popup.append(location);
  if (destination.imageCredit) {
    const credit = document.createElement('small');
    credit.textContent = `Photo: ${destination.imageCredit.author} · ${destination.imageCredit.source}`;
    popup.append(credit);
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Explore destination →';
  button.addEventListener('click', onExplore);
  popup.append(button);
  return popup;
}

function DestinationMiniMap({ destination }) {
  const elementRef = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (!elementRef.current) return undefined;
    const map = L.map(elementRef.current, { scrollWheelZoom: false, zoomControl: false, dragging: true })
      .setView(destination.coordinates, 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    const icon = L.divIcon({ className: 'map-pin-wrap', html: '<span class="map-pin"></span>', iconSize: [20, 20], iconAnchor: [10, 10] });
    L.marker(destination.coordinates, { icon, title: destination.name, alt: destination.name })
      .addTo(map)
      .bindPopup(createDestinationPopup(destination, () => navigate(`/destinations/${destination.id}`)))
      .openPopup();
    return () => map.remove();
  }, [destination, navigate]);
  return <div ref={elementRef} className="detail-mini-map" role="application" aria-label={`Map location for ${destination.name}`} />;
}

function AdditionalPlaceDetail({ location }) {
  const { setInvestigationTarget, setCctvMode, setVideoTarget } = useHorror();
  const enriched = getEnrichedLocationDetails(location);
  const sameStateOrRegion = allParanormalLocations
    .filter((item) => item.id !== location.id && (item.state === location.state || item.region === location.region))
    .slice(0, 3);

  return <main className="additional-detail-page detail-page">
    <section className="additional-detail-hero">
      <Image src={location.image} alt={location.imageAlt} loading="eager" />
      <LocationHorrorScene location={location} />
      <div className="detail-shade" />
      <div className="additional-detail-heading content-wrap">
        <Link to="/india-map" className="back-link"><ArrowLeft size={15} /> Back to the India map</Link>
        <span className="eyebrow"><i /> {location.location} · {location.state} · {location.category}</span>
        <h1>{location.name}</h1>
        <p>{location.description}</p>
        <div className="detail-horror-actions">
          <button type="button" className="button button-primary" onClick={() => setInvestigationTarget(location)}>
            <Radio size={15} /> PARANORMAL INVESTIGATION
          </button>
          <button type="button" className="button button-outline" onClick={() => setCctvMode(true)}>
            <Camera size={15} /> CCTV MODE
          </button>
        </div>
        <span className="legend-caveat">REPORTED FOLKLORE · NOT VERIFIED PARANORMAL EVIDENCE</span>
      </div>
      <div className="detail-coordinate"><MapPin size={14} /> {location.coordinates[0].toFixed(4)}° N, {location.coordinates[1].toFixed(4)}° E</div>
    </section>

    <section className="detail-content content-wrap">
      <div className="detail-narrative">
        <span className="eyebrow"><i /> WHAT PEOPLE KNOW</span>
        <h2>Public knowledge &amp;<br /><em>local context.</em></h2>
        <p>{enriched.whatPeopleKnow}</p>
        <p style={{ marginTop: 14 }}>{location.description}</p>
        <div className="detail-fact"><MapPin size={16} /><span>REGION &amp; CATEGORY</span><b>{location.state} · {location.region} · {location.category}</b></div>

        <div className="rules-card-panel">
          <span className="eyebrow"><ShieldCheck size={14} /> RULES: WHAT NOT TO DO</span>
          <h3>RESTRICTIONS &amp; CONDUCT</h3>
          <ul className="rules-list">
            {enriched.rules.map((rule) => <li key={rule}>{rule}</li>)}
          </ul>
        </div>

        <div className="yt-info-card">
          <div>
            <strong>Informative Video &amp; Documentary</strong>
            <span>WATCH ARCHIVAL FIELD BRIEFING IN-APP</span>
          </div>
          <button
            type="button"
            className="button button-outline"
            onClick={() => setVideoTarget(location)}
          >
            Play Informative Video <ArrowUpRight size={14} />
          </button>
        </div>
      </div>
      <div className="detail-side">
        <article className="legend-card">
          <span className="eyebrow"><Eye size={14} /> WHAT LOCAL FOLKLORE SAYS</span>
          <p>{location.folklore}</p>
          <span className="legend-caveat">REPORTED ORAL TRADITION · NOT VERIFIED EVIDENCE</span>
        </article>
        <article className="legend-card">
          <span className="eyebrow"><Radio size={14} /> WHAT PARANORMAL INVESTIGATORS SAY</span>
          <p>{enriched.whatInvestigatorsSay}</p>
          <span className="legend-caveat">{enriched.investigationStatus} · SCIENTIFICALLY UNPROVEN</span>
        </article>
        <article className="legend-card additional-detail-sources">
          <span className="eyebrow"><ShieldCheck size={14} /> SOURCES &amp; REFERENCES</span>
          {location.sources.map((item) => <a key={item.url} href={item.url} target="_blank" rel="noreferrer">{item.label} <ArrowUpRight size={13} /></a>)}
        </article>
      </div>
    </section>

    <section className="detail-facts content-wrap">
      <span className="eyebrow"><i /> NOTES FROM THE FIELD</span>
      <h2>Key <em>details.</em></h2>
      <ul>{enriched.facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
    </section>

    <section className="detail-gallery content-wrap">
      <div className="detail-gallery-heading">
        <span className="eyebrow"><i /> ARCHIVAL INSPECTION</span>
        <h2>Examine the <em>photograph.</em></h2>
      </div>
      <div className="detail-gallery-grid">
        <HauntedPhotograph
          src={location.image}
          alt={location.imageAlt || location.name}
          locationId={location.id}
          caption={<span>{location.name} · {location.location}</span>}
        />
      </div>
    </section>

    <section className="detail-map-section content-wrap">
      <div className="detail-map-copy">
        <span className="eyebrow"><i /> FIND THE PLACE</span>
        <h2>Somewhere on<br />the <em>map.</em></h2>
        <p>{location.location}, {location.state}</p>
        <Link to="/india-map" className="text-link">Explore the India map <ArrowRight size={15} /></Link>
      </div>
      <DestinationMiniMap destination={location} />
    </section>

    <section className="detail-visit content-wrap">
      <article className="visit-card">
        <span className="eyebrow"><MapPin size={14} /> VISITOR INFORMATION</span>
        <p>{enriched.visit}</p>
      </article>
      <article className="visit-card">
        <span className="eyebrow"><ShieldCheck size={14} /> SAFETY GUIDANCE</span>
        <p>{enriched.safety}</p>
      </article>
    </section>

    {sameStateOrRegion.length > 0 && (
      <section className="related-section content-wrap">
        <SectionHeading eyebrow="NEARBY IN THIS REGION" title={<>More places in <em>{location.region}.</em></>} link="/india-map" linkLabel="Open India Atlas" />
        <div className="related-grid">
          {sameStateOrRegion.map((item) => (
            <Link key={item.id} to={`/destinations/${item.id}`} className="destination-card">
              <div className="card-image-wrap">
                <Image src={item.image} alt={item.imageAlt || item.name} />
                <span className="card-arrow"><ArrowUpRight size={17} /></span>
              </div>
              <div className="card-meta"><span>{item.state}</span><span>{item.category}</span></div>
              <h3>{item.name}</h3>
              <p>{item.folklore}</p>
              <span className="card-explore">Explore More <ArrowRight size={13} /></span>
            </Link>
          ))}
        </div>
      </section>
    )}

    <div className="content-wrap additional-detail-actions">
      <Link to="/india-map" className="button button-primary">Return to the map <MapPin size={15} /></Link>
      <span>Reported stories are folklore, not proof of paranormal activity.</span>
    </div>
  </main>;
}

function DestinationDetail() {
  const { id } = useParams();
  const destination = destinations.find((item) => item.id === id);
  const navigate = useNavigate();
  const ref = useReveal([id]);
  const { setInvestigationTarget, setCctvMode, setVideoTarget } = useHorror();
  if (!destination) {
    const additionalPlace = allParanormalLocations.find((item) => item.id === id);
    return additionalPlace ? <AdditionalPlaceDetail location={additionalPlace} /> : <NotFound />;
  }
  const index = destinations.findIndex((item) => item.id === id);
  const related = destinations.filter((item) => item.id !== id).slice(Math.max(0, index - 1), index + 2).slice(0, 3);
  const enriched = getEnrichedLocationDetails(destination);
  return <main ref={ref} className="detail-page">
    <section className="detail-hero">
      <Image src={destination.image} alt={destination.imageAlt} loading="eager" />
      <LocationHorrorScene location={destination} />
      <div className="detail-shade" />
      <div className="detail-topline content-wrap"><Link to="/destinations" className="back-link"><ArrowLeft size={15} /> Back to destinations</Link><span>RANK&nbsp; / &nbsp;{String(destination.rank).padStart(2, '0')}</span></div>
      <div className="detail-title content-wrap">
        <span className="eyebrow"><i /> {destination.location} · {destination.category}</span>
        <h1>{destination.name}</h1>
        <p>{destination.intro}</p>
        <div className="detail-horror-actions">
          <button type="button" className="button button-primary" onClick={() => setInvestigationTarget(destination)}>
            <Radio size={15} /> PARANORMAL INVESTIGATION
          </button>
          <button type="button" className="button button-outline" onClick={() => setCctvMode(true)}>
            <Camera size={15} /> CCTV MODE
          </button>
        </div>
        <PhotoCredit credit={destination.imageCredit} />
      </div>
      <div className="detail-coordinate"><MapPin size={14} /> {destination.coordinates[0].toFixed(2)}° N, {destination.coordinates[1].toFixed(2)}° E</div>
    </section>
    <section className="detail-content content-wrap"><div className="detail-narrative"><span className="eyebrow"><i /> THE PLACE & ITS PAST</span><h2>A story written<br />in <em>stone.</em></h2><p>{destination.history}</p><div className="detail-fact"><Clock3 size={16} /><span>HISTORICAL CONTEXT</span><b>{destination.period}</b></div>
      <div className="rules-card-panel">
        <span className="eyebrow"><ShieldCheck size={14} /> RULES: WHAT NOT TO DO</span>
        <h3>RESTRICTIONS &amp; CONDUCT</h3>
        <ul className="rules-list">
          {enriched.rules.map((rule) => <li key={rule}>{rule}</li>)}
        </ul>
      </div>
      <div className="yt-info-card">
        <div>
          <strong>Informative Video &amp; Documentary</strong>
          <span>WATCH ARCHIVAL FIELD BRIEFING IN-APP</span>
        </div>
        <button
          type="button"
          className="button button-outline"
          onClick={() => setVideoTarget(destination)}
        >
          Play Informative Video <ArrowUpRight size={14} />
        </button>
      </div>
    </div>
      <div className="detail-side"><article className="legend-card" data-reveal><span className="eyebrow"><Eye size={14} /> WHAT PEOPLE KNOW</span><p>{enriched.whatPeopleKnow}</p><span className="legend-caveat">PUBLIC REPUTATION · COMMON VISITOR KNOWLEDGE</span></article><article className="legend-card" data-reveal><span className="eyebrow"><Eye size={14} /> WHAT LOCAL FOLKLORE SAYS</span><p>{destination.legend}</p><span className="legend-caveat">ORAL TRADITION · NOT SCIENTIFICALLY VERIFIED</span></article><article className="legend-card" data-reveal><span className="eyebrow"><Eye size={14} /> MYSTERIES & REPORTED STORIES</span><p>{destination.mystery}</p><span className="legend-caveat">REPORTED EXPERIENCE · NOT VERIFIED EVIDENCE</span></article><article className="legend-card" data-reveal><span className="eyebrow"><Radio size={14} /> WHAT PARANORMAL INVESTIGATORS SAY</span><p>{enriched.whatInvestigatorsSay}</p><span className="legend-caveat">{enriched.investigationStatus} · SCIENTIFICALLY UNPROVEN</span></article></div>
    </section>
    <section className="detail-facts content-wrap"><span className="eyebrow"><i /> NOTES FROM THE FIELD</span><h2>Worth <em>knowing.</em></h2><ul>{destination.facts.map((fact) => <li key={fact}>{fact}</li>)}</ul></section>
    <section className="detail-gallery content-wrap"><div className="detail-gallery-heading"><span className="eyebrow"><i /> ON LOCATION · RANK {String(destination.rank).padStart(2, '0')}</span><h2>A closer <em>look.</em></h2></div>
      <div className={`detail-gallery-grid ${destination.gallery?.length ? 'has-multiple' : ''}`}>
        {[{ image: destination.image, imageAlt: destination.imageAlt, imageCredit: destination.imageCredit }, ...(destination.gallery || [])].map((photo, idx) => (
          <HauntedPhotograph
            key={photo.image}
            src={photo.image}
            alt={photo.imageAlt}
            locationId={idx === 0 ? destination.id : undefined}
            caption={
              <>
                <span>{destination.name} · {destination.location}</span>
                <PhotoCredit credit={photo.imageCredit} />
              </>
            }
          />
        ))}
      </div>
    </section>
    <section className="detail-map-section content-wrap"><div className="detail-map-copy"><span className="eyebrow"><i /> FIND THE PLACE</span><h2>Somewhere on<br />the <em>map.</em></h2><p>{destination.location}</p><Link to="/india-map" className="text-link">Explore the India map <ArrowRight size={15} /></Link></div><DestinationMiniMap destination={destination} /></section>
    <section className="detail-visit content-wrap"><article className="visit-card" data-reveal><span className="eyebrow"><MapPin size={14} /> VISITOR INFORMATION</span><p>{destination.visit}</p></article><article className="visit-card" data-reveal><span className="eyebrow"><ShieldCheck size={14} /> SAFETY GUIDANCE</span><p>{destination.safety}</p></article></section>
    <section className="related-section content-wrap"><SectionHeading eyebrow="KEEP WANDERING" title={<>More places to <em>consider.</em></>} link="/destinations" linkLabel="All ten destinations" /><div className="related-grid">{related.map((item, i) => <DestinationCard key={item.id} destination={item} index={i} />)}</div></section>
    <section className="detail-next content-wrap"><span className="eyebrow">THE NEXT PLACE</span><button onClick={() => navigate(`/destinations/${destinations[(index + 1) % destinations.length].id}`)}><span>{destinations[(index + 1) % destinations.length].name}</span><ArrowRight /></button></section>
  </main>;
}

function MapPage() {
  const mapElementRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const [selected, setSelected] = useState(destinations[0]);
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('All states');
  const navigate = useNavigate();
  const states = ['All states', ...new Set(destinations.map((item) => item.state))];
  useEffect(() => {
    if (!mapElementRef.current) return undefined;
    const map = L.map(mapElementRef.current, { scrollWheelZoom: false, zoomControl: false }).setView([22.9, 80.4], 4.5);
    mapInstanceRef.current = map;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19 }).addTo(map);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    const icon = L.divIcon({ className: 'map-pin-wrap', html: '<span class="map-pin"></span>', iconSize: [20, 20], iconAnchor: [10, 10] });
    markersRef.current = destinations.map((destination) => {
      const marker = L.marker(destination.coordinates, { icon, title: destination.name, alt: destination.name })
        .bindPopup(createDestinationPopup(destination, () => navigate(`/destinations/${destination.id}`)), { closeButton: true, minWidth: 200 })
        .addTo(map);
      marker.on('click', () => setSelected(destination));
      return { marker, destination };
    });
    const resize = () => map.invalidateSize();
    window.addEventListener('resize', resize);
    return () => { window.removeEventListener('resize', resize); map.remove(); mapInstanceRef.current = null; markersRef.current = []; };
  }, [navigate]);
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    markersRef.current.forEach(({ marker, destination }) => {
      const matches = stateFilter === 'All states' || destination.state === stateFilter;
      if (matches && !map.hasLayer(marker)) marker.addTo(map);
      if (!matches && map.hasLayer(marker)) map.removeLayer(marker);
    });
  }, [stateFilter]);
  const visible = destinations.filter((item) =>
    `${item.name} ${item.state}`.toLowerCase().includes(query.toLowerCase())
    && (stateFilter === 'All states' || item.state === stateFilter));
  const selectDestination = (destination) => {
    setSelected(destination);
    const found = markersRef.current.find((entry) => entry.destination.id === destination.id);
    if (found && mapInstanceRef.current) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) mapInstanceRef.current.setView(destination.coordinates, 7);
      else mapInstanceRef.current.flyTo(destination.coordinates, 7, { duration: 1 });
      found.marker.openPopup();
    }
  };
  return <main className="inner-page map-page"><PageHero eyebrow="THE FIELD GUIDE · ATLAS" title={<>A map of the<br /><em>unexplained.</em></>} description="Ten places, scattered across a country of stories. Tap a marker to see what lingers there." image={destinations[3].image} imageAlt={destinations[3].imageAlt} />
    <section className="content-wrap atlas-section"><div className="atlas-heading"><div><span className="eyebrow"><i /> INDIA, IN THE IN-BETWEEN</span><h2>Find your <em>way.</em></h2></div><span className="result-count">10 POINTS OF INTEREST</span></div>
      <div className="atlas-layout"><div className="map-panel"><div ref={mapElementRef} className="leaflet-map" role="application" aria-label="Interactive map of paranormal story destinations across India" /></div>
        <aside className="map-list"><label className="search-field map-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a place..." aria-label="Search map locations" />{query && <button onClick={() => setQuery('')} aria-label="Clear search"><X size={15} /></button>}</label>
          <label className="select-field map-state-filter"><span className="sr-only">Filter map by state</span><select value={stateFilter} onChange={(e) => { setStateFilter(e.target.value); const first = destinations.find((item) => e.target.value === 'All states' || item.state === e.target.value); if (first) setSelected(first); }}><option>All states</option>{states.slice(1).map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label>
          <div className="map-location-list">{visible.map((item) => <button key={item.id} className={`map-location ${selected.id === item.id ? 'selected' : ''}`} onClick={() => selectDestination(item)}><span className="map-list-number">{String(item.rank).padStart(2, '0')}</span><span><b>{item.name}</b><small>{item.state}</small></span><ArrowUpRight size={14} /></button>)}{visible.length === 0 && <p className="map-no-results">No locations match that search.</p>}</div>
          <div className="map-selected"><span className="eyebrow"><i /> SELECTED PLACE</span><h3>{selected.name}</h3><p>{selected.intro}</p><Link to={`/destinations/${selected.id}`} className="text-link">Read the field notes <ArrowRight size={14} /></Link></div>
        </aside>
      </div><p className="map-disclaimer">Map data © OpenStreetMap contributors · Map tiles © CARTO · Approximate location markers.</p>
    </section>
  </main>;
}



function IndiaMapPage() {
  return (
    <main className="inner-page map-page-explorer">
      <PageHero
        eyebrow="THE FIELD GUIDE · COMPLETE INTERACTIVE ATLAS"
        title={<>All India’s <em>paranormal map.</em></>}
        description="Every state and territory holds stories of the unknown. Click any state on the map to explore all its documented haunted places, abandoned ruins, and local legends."
        image={destinations[3].image}
        imageAlt={destinations[3].imageAlt}
      />
      <section className="content-wrap" style={{ paddingBottom: '90px', paddingTop: '40px' }}>
        <IndiaStateMapExplorer initialSelectedState={null} />
      </section>
    </main>
  );
}

function Stories() {
  const ref = useReveal();
  const [category, setCategory] = useState('All stories');
  const categories = ['All stories', ...new Set(stories.map((story) => story.category))];
  const visibleStories = category === 'All stories' ? stories : stories.filter((story) => story.category === category);
  return <main ref={ref} className="inner-page"><PageHero eyebrow="THE FIELD GUIDE · JOURNAL" title={<>Stories from<br />the <em>in-between.</em></>} description="Local legends, documented histories and the questions that remain. Curiosity, with its feet on the ground." image={destinations[5].image} imageAlt={destinations[5].imageAlt} />
    <section className="content-wrap stories-listing"><SectionHeading eyebrow="THE JOURNAL" title={<>Field notes & <em>folklore.</em></>} copy="Every story is a doorway. We try to tell you what lies on both sides." />
      <label className="select-field story-category-filter"><span className="sr-only">Filter stories by category</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label>
      <div className="editorial-grid">{visibleStories.map((story, i) => <StoryCard key={story.slug} story={story} index={i} />)}</div>
      <div className="editorial-note"><span className="eyebrow"><i /> HOW WE TELL THESE STORIES</span><p>Historical details are presented as such; reported legends are attributed to local folklore or popular retellings. Paranormal claims have not been independently verified. We believe wonder and critical thinking belong in the same room.</p></div>
    </section>
  </main>;
}

function StoryDetail() {
  const { slug } = useParams();
  const story = stories.find((item) => item.slug === slug);
  if (!story) return <NotFound />;
  const destination = destinations.find((item) => item.name === story.place);
  return <main className="story-detail"><section className="story-detail-hero"><Image src={story.image} alt={story.place} loading="eager" /><div className="detail-shade" /><div className="story-detail-heading content-wrap"><Link to="/stories" className="back-link"><ArrowLeft size={15} /> All field notes</Link><span className="eyebrow"><i /> {story.category}</span><h1>{story.title}</h1><p>{story.dek}</p><span className="story-byline"><MapPin size={14} /> {story.place} <span>·</span> A 4 MIN READ</span><PhotoCredit credit={story.imageCredit} /></div></section>
    <article className="story-article content-wrap"><aside className="article-side"><span className="eyebrow">IN THIS STORY</span><Link to={`/destinations/${destination.id}`}>{story.place} <ArrowUpRight size={14} /></Link></aside><div className="article-body">{story.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}<div className="article-disclaimer"><ShieldCheck size={17} /><span>This story distinguishes historical records from local legend. Paranormal accounts are unverified. Please follow visitor guidance and respect the site.</span></div><Link to={`/destinations/${destination.id}`} className="button button-outline">Explore {story.place} <ArrowRight size={15} /></Link></div></article>
  </main>;
}

function About() {
  const ref = useReveal();
  return <main ref={ref} className="inner-page"><PageHero eyebrow="THE FIELD GUIDE · OUR POINT OF VIEW" title={<>For the curious,<br />not the <em>convinced.</em></>} description="PARANORMAL INDIA is an independent field guide to the places, histories and local legends that make this country endlessly mysterious." image={destinations[6].image} imageAlt={destinations[6].imageAlt} />
    <section className="content-wrap about-intro"><div data-reveal><span className="eyebrow"><i /> A LITTLE ABOUT US</span><h2>Wonder without<br />the <em>white noise.</em></h2></div><div data-reveal><p>We made this for people who love a good mystery—and care about getting the story right. India’s most talked-about haunted places are also monuments, neighbourhoods, landscapes and living communities.</p><p>That means history deserves context, legends deserve attribution and travel deserves respect. We don’t present paranormal claims as proven fact, and we never encourage visitors to trespass or take risks for a story.</p></div></section>
    <section className="content-wrap about-mission"><article data-reveal><span className="eyebrow"><i /> OUR MISSION</span><h2>Tell the story.<br /><em>Keep it honest.</em></h2><p>Make India's mysterious places easier to explore with context, care and a clear line between evidence and folklore.</p></article><article data-reveal><span className="eyebrow"><i /> OUR VISION</span><h2>Wonder with<br /><em>both eyes open.</em></h2><p>A travel culture where curiosity supports local communities, protects heritage and leaves room for uncertainty.</p></article></section>
    <section className="principles-band"><div className="content-wrap principles-grid">{[['01', 'History first', 'We distinguish documented events from folklore and popular retellings.'], ['02', 'People over myth', 'Places are home to communities, not props. We travel and tell stories accordingly.'], ['03', 'Curiosity, safely', 'Visitor guidance, site rules and personal safety always come before a thrill.']].map(([n, title, text]) => <article key={n} data-reveal><span>{n}</span><h3>{title}</h3><p>{text}</p></article>)}</div></section>
    <section className="about-contact content-wrap" data-reveal><div><span className="eyebrow"><i /> HAVE A STORY TO SHARE?</span><h2>Some stories<br />find <em>their way.</em></h2></div><div><p>Know a local legend we should hear about? Have a correction, a question or a thoughtful collaboration in mind? We’d love to listen.</p><Link className="button button-primary" data-magnetic to="/contact">Contact the editors <Mail size={15} /></Link></div></section>
  </main>;
}

function Contact() {
  const [draftLink, setDraftLink] = useState('');
  const [status, setStatus] = useState('');
  const handleSubmit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    const name = values.get('name');
    const subject = values.get('subject');
    const body = `From: ${name} (${values.get('email')})\n\n${values.get('message')}`;
    setDraftLink(`mailto:hello@paranormalindia.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
    setStatus('Your message is ready to send. Open the email draft below to finish sending it.');
  };
  return <main className="inner-page"><PageHero eyebrow="THE FIELD GUIDE · CONTACT" title={<>The story<br />starts <em>somewhere.</em></>} description="Corrections, local stories and thoughtful collaborations are welcome. Tell us what we should know." image={destinations[0].image} imageAlt={destinations[0].imageAlt} />
    <section className="content-wrap contact-layout"><div className="contact-intro"><span className="eyebrow"><i /> WRITE TO THE EDITORS</span><h2>Send a note<br />into the <em>dark.</em></h2><p>Use the form to prepare an email draft. Your message is not stored on this site; it opens in your email app for you to review and send.</p><a className="contact-email" href="mailto:hello@paranormalindia.in"><Mail size={16} /> hello@paranormalindia.in</a></div>
      <form className="contact-form" onSubmit={handleSubmit}>
        <label>Full name<input name="name" type="text" autoComplete="name" required maxLength={100} /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Subject<input name="subject" type="text" required maxLength={140} /></label>
        <label>Message<textarea name="message" rows="6" required minLength={10} maxLength={4000} /></label>
        <button className="button button-primary" type="submit">Prepare email <ArrowUpRight size={16} /></button>
        <p className="form-status" role="status" aria-live="polite">{status}{draftLink && <><br /><a className="text-link" href={draftLink}>Open your email draft <ArrowRight size={14} /></a></>}</p>
      </form>
    </section>
  </main>;
}

function EvidencePage() {
  return (
    <main className="inner-page">
      <PageHero
        eyebrow="PARANORMAL INDIA · CLASSIFIED RECORDS"
        title={<>The Evidence<br /><em>Archive.</em></>}
        description="A fictional investigation dossier tracking visual plates, Spirit Radio EVP captures, and CCTV surveillance logs."
        image={destinations[0].image}
        imageAlt={destinations[0].imageAlt}
      />
      <EvidenceLocker />
    </main>
  );
}

function NotFound() {
  return <main className="not-found"><span className="eyebrow"><i /> THE TRAIL ENDS HERE</span><h1>This place<br />is <em>unmapped.</em></h1><p>We couldn’t find the page you’re looking for.</p><Link to="/destinations" className="button button-primary">Back to the field guide <ArrowRight size={15} /></Link></main>;
}

function App() {
  const location = useLocation();
  const [introVisible, setIntroVisible] = useState(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return sessionStorage.getItem('paranormal-intro-seen') !== '1';
  });
  const completeIntro = () => {
    sessionStorage.setItem('paranormal-intro-seen', '1');
    const intro = document.querySelector('.session-intro');
    if (intro && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      anime({
        targets: intro,
        opacity: [1, 0],
        scale: [1, 1.035],
        duration: 650,
        easing: 'easeInOutQuad',
        complete: () => setIntroVisible(false),
      });
    } else {
      setIntroVisible(false);
    }
  };
  useEffect(() => {
    if (location.pathname === '/game' || !window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return undefined;
    let rafId = null;
    const onMove = (event) => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--cursor-x', `${event.clientX}px`);
        document.documentElement.style.setProperty('--cursor-y', `${event.clientY}px`);
        rafId = null;
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [location.pathname]);
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return undefined;
    const buttons = document.querySelectorAll('[data-magnetic]');
    const cleanups = [];
    buttons.forEach((button) => {
      let bounds = null;
      let raf = null;
      const enter = () => { bounds = button.getBoundingClientRect(); };
      const move = (event) => {
        if (!bounds || raf) return;
        raf = requestAnimationFrame(() => {
          const x = event.clientX - bounds.left - bounds.width / 2;
          const y = event.clientY - bounds.top - bounds.height / 2;
          button.style.transform = `translate(${x * 0.12}px, ${y * 0.16}px)`;
          raf = null;
        });
      };
      const reset = () => {
        if (raf) { cancelAnimationFrame(raf); raf = null; }
        bounds = null;
        button.style.transform = '';
      };
      button.addEventListener('pointerenter', enter, { passive: true });
      button.addEventListener('pointermove', move, { passive: true });
      button.addEventListener('pointerleave', reset, { passive: true });
      cleanups.push(() => {
        button.removeEventListener('pointerenter', enter);
        button.removeEventListener('pointermove', move);
        button.removeEventListener('pointerleave', reset);
        reset();
      });
    });
    document.querySelectorAll('.destination-card').forEach((card) => {
      let bounds = null;
      let raf = null;
      const enter = () => { bounds = card.getBoundingClientRect(); };
      const tilt = (event) => {
        if (window.matchMedia('(pointer: coarse)').matches || !bounds || raf) return;
        raf = requestAnimationFrame(() => {
          const x = (event.clientX - bounds.left) / bounds.width - 0.5;
          const y = (event.clientY - bounds.top) / bounds.height - 0.5;
          card.style.transform = `perspective(1000px) rotateY(${x * 4}deg) rotateX(${y * -3}deg) translateY(-4px)`;
          raf = null;
        });
      };
      const resetTilt = () => {
        if (raf) { cancelAnimationFrame(raf); raf = null; }
        bounds = null;
        card.style.transform = '';
      };
      card.addEventListener('pointerenter', enter, { passive: true });
      card.addEventListener('pointermove', tilt, { passive: true });
      card.addEventListener('pointerleave', resetTilt, { passive: true });
      cleanups.push(() => {
        card.removeEventListener('pointerenter', enter);
        card.removeEventListener('pointermove', tilt);
        card.removeEventListener('pointerleave', resetTilt);
        resetTilt();
      });
    });
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [location.pathname]);
  const isGameRoute = location.pathname === '/game';
  return <HorrorProvider>
    <EvidenceCollectionProvider>
      <ParanormalLoadingScreen />
      {introVisible && !isGameRoute && <SessionIntro onComplete={completeIntro} />}
      {!isGameRoute && <FlyingBatsBackground />}
      {!isGameRoute && <CinematicAtmosphere />}
      {!isGameRoute && <AnomalyDirector />}
      {!isGameRoute && <CursorFlashlight />}
      <HauntedCCTVOverlay />
      <ParanormalInvestigationModal />
      <InformativeVideoModal />
      <SpiritRadio />
      {!isGameRoute && <HorrorControlsDock />}
      {!isGameRoute && <ScrollProgressBar />}
      <ScrollRevealObserver />
      <ScrollManager /><Header />
      <PageMotion key={location.pathname}><Routes>
        <Route path="/" element={<Home />} /><Route path="/game" element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#08090C' }} />}><GamePage /></Suspense>} /><Route path="/destinations" element={<Destinations />} /><Route path="/destinations/:id" element={<DestinationDetail />} />
        <Route path="/map" element={<MapPage />} /><Route path="/india-map" element={<IndiaMapPage />} /><Route path="/evidence" element={<EvidencePage />} /><Route path="/stories" element={<Stories />} /><Route path="/stories/:slug" element={<StoryDetail />} />
        <Route path="/about" element={<About />} /><Route path="/contact" element={<Contact />} /><Route path="*" element={<NotFound />} />
      </Routes>{!isGameRoute && <Footer />}</PageMotion>
    </EvidenceCollectionProvider>
  </HorrorProvider>;
}

export default App;
