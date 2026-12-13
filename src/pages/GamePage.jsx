import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Battery,
  BookOpen,
  Compass,
  Crosshair,
  Eye,
  Flashlight,
  Heart,
  Hand,
  Navigation,
  KeyRound,
  Pause,
  Play,
  RotateCcw,
  Save,
  Settings,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CHAPTERS,
  DEFAULT_SETTINGS,
  ENDINGS,
  clearSavedProgress,
  loadGameSettings,
  loadSavedProgress,
  saveGameSettings,
} from '../game/gameData.js';
import { HorrorGameEngine } from '../game/GameEngine.js';
import { HorrorGame2DEngine } from '../game/Game2DEngine.js';
import { gameAudio } from '../game/gameAudio.js';
import './GamePage.css';

const KEY_LABELS = {
  brass_key: 'Brass Key',
  silver_key: 'Silver Key',
  master_key: 'Master Key',
};

export function GamePage() {
  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const subtitleTimerRef = useRef(null);

  const [settings, setSettings] = useState(() => loadGameSettings());
  const [savedProgress, setSavedProgress] = useState(() => loadSavedProgress());
  const [gameMode, setGameMode] = useState('3d'); // '3d' | '2d'
  const [screen, setScreen] = useState('menu'); // 'menu' | 'playing' | 'paused' | 'gameover' | 'ending'
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [chapterSelectOpen, setChapterSelectOpen] = useState(false);
  const [isTouchDevice] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  );
  const [routeEnabled, setRouteEnabled] = useState(false);
  const mobileInputRef = useRef({ x: 0, y: 0, sprint: false });
  const stickInputRef = useRef({ x: 0, y: 0 });
  const runHeldRef = useRef(false);
  const stickThumbRef = useRef(null);
  const lookPointerRef = useRef(null);

  const [hud, setHud] = useState({
    chapter: 1,
    health: 100,
    stamina: 100,
    battery: 88,
    flashlightOn: true,
    isCrouching: false,
    isHiding: false,
    keys: [],
    bandages: 1,
    notesCount: 0,
    fragmentsCount: 0,
    fuseRestored: false,
    puzzleSolved: false,
    aiState: 'DORMANT',
    creatureProximity: 0,
    prompt: '',
    hurtFlash: false,
    pointerLocked: false,
    gunAmmo: 1,
    ghostStunned: false,
    ghostStunTimer: 0,
    playerPosition: { x: 0, z: 29.5 },
    routeTarget: null,
  });

  const [subtitle, setSubtitle] = useState('');
  const [chapterBanner, setChapterBanner] = useState(null);
  const [activeNote, setActiveNote] = useState(null);
  const [mirrorChoice, setMirrorChoice] = useState(null);
  const [endingResult, setEndingResult] = useState(null);

  // Sync body attribute so global HorrorContext skips site 2D shortcuts while in game
  useEffect(() => {
    document.body.dataset.inGame = '1';
    return () => {
      delete document.body.dataset.inGame;
      document.body.classList.remove('in-active-gameplay');
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('in-active-gameplay', screen === 'playing');
  }, [screen]);

  const showSubtitle = useCallback((text) => {
    setSubtitle(text);
    if (subtitleTimerRef.current) window.clearTimeout(subtitleTimerRef.current);
    subtitleTimerRef.current = window.setTimeout(() => setSubtitle(''), 4400);
  }, []);

  const updateMobileInput = (patch) => {
    mobileInputRef.current = { ...mobileInputRef.current, ...patch };
    const movement = runHeldRef.current
      ? { x: stickInputRef.current.x, y: Math.max(stickInputRef.current.y, 1) }
      : stickInputRef.current;
    engineRef.current?.setMobileInput(
      movement.x,
      movement.y,
      runHeldRef.current
    );
  };

  const handleStickMove = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const radius = bounds.width * 0.34;
    let x = (event.clientX - (bounds.left + bounds.width / 2)) / radius;
    let y = ((bounds.top + bounds.height / 2) - event.clientY) / radius;
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    stickInputRef.current = { x, y };
    updateMobileInput({});
    if (stickThumbRef.current) {
      stickThumbRef.current.style.transform = `translate(calc(-50% + ${x * radius}px), calc(-50% - ${y * radius}px))`;
    }
  };

  const releaseStick = () => {
    stickInputRef.current = { x: 0, y: 0 };
    updateMobileInput({});
    if (stickThumbRef.current) stickThumbRef.current.style.transform = 'translate(-50%, -50%)';
  };

  const handleLookStart = (event) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    lookPointerRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };

  const handleLookMove = (event) => {
    if (lookPointerRef.current?.id !== event.pointerId) return;
    event.preventDefault();
    const dx = event.clientX - lookPointerRef.current.x;
    const dy = event.clientY - lookPointerRef.current.y;
    lookPointerRef.current = { ...lookPointerRef.current, x: event.clientX, y: event.clientY };
    engineRef.current?.setMobileLook(dx, dy);
  };

  const finishLook = () => {
    lookPointerRef.current = null;
  };

  const routeDx = (hud.routeTarget?.x ?? 0) - (hud.playerPosition?.x ?? 0);
  const routeDz = (hud.routeTarget?.z ?? 0) - (hud.playerPosition?.z ?? 0);
  const routeDistance = Math.round(Math.hypot(routeDx, routeDz));
  const routeAngle = Math.atan2(routeDx, -routeDz) * (180 / Math.PI);

  const showChapterBanner = useCallback((ch) => {
    setChapterBanner(ch);
    window.setTimeout(() => {
      setChapterBanner((curr) => (curr?.id === ch.id ? null : curr));
    }, 3800);
  }, []);

  const destroyEngine = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.dispose();
      engineRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (subtitleTimerRef.current) window.clearTimeout(subtitleTimerRef.current);
      destroyEngine();
      window.screen.orientation?.unlock?.();
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, [destroyEngine]);

  const launchSession = useCallback(
    ({ initialSave = null, startChapter = 1, modeOverride = null }) => {
      if (isTouchDevice) {
        const gameRoot = mountRef.current?.parentElement;
        const fullscreenRequest = gameRoot?.requestFullscreen?.();
        fullscreenRequest
          ?.then(() => window.screen.orientation?.lock?.('landscape'))
          ?.catch(() => {});
      }
      const activeMode = modeOverride || gameMode;
      if (modeOverride) setGameMode(modeOverride);
      destroyEngine();
      setActiveNote(null);
      setMirrorChoice(null);
      setEndingResult(null);
      setSettingsOpen(false);
      setControlsOpen(false);
      setChapterSelectOpen(false);

      gameAudio.init();
      gameAudio.applySettings(settings);

      const EngineClass = activeMode === '2d' ? HorrorGame2DEngine : HorrorGameEngine;
      const engine = new EngineClass(mountRef.current, {
        settings,
        initialSave,
        startChapter,
        onHudUpdate: (nextHud) => setHud(nextHud),
        onSubtitle: showSubtitle,
        onChapterBanner: showChapterBanner,
        onNoteOpen: (note) => setActiveNote(note),
        onMirrorChoice: (data) => setMirrorChoice(data),
        onGameOver: () => setScreen('gameover'),
        onEnding: (endingId, stats) => {
          setEndingResult({ ending: ENDINGS[endingId] || ENDINGS['alone-in-mist'], stats });
          setScreen('ending');
        },
        onPauseRequest: () => {
          setActiveNote((currNote) => {
            if (currNote) {
              engineRef.current?.setPaused(false);
              return null;
            }
            setMirrorChoice((currMirror) => {
              if (currMirror) {
                engineRef.current?.setPaused(false);
                return null;
              }
              setScreen((prev) => {
                if (prev === 'playing') {
                  engineRef.current?.setPaused(true);
                  return 'paused';
                }
                if (prev === 'paused') {
                  setSettingsOpen(false);
                  engineRef.current?.setPaused(false);
                  return 'playing';
                }
                return prev;
              });
              return null;
            });
            return null;
          });
        },
      });

      engineRef.current = engine;
      engine.setPaused(false);
      engine.requestPointerLock();
      setScreen('playing');
      setSavedProgress(loadSavedProgress());
    },
    [destroyEngine, gameMode, isTouchDevice, settings, showChapterBanner, showSubtitle]
  );

  const updateSetting = (key, value) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      saveGameSettings(next);
      engineRef.current?.applySettings(next);
      gameAudio.applySettings(next);
      return next;
    });
  };

  const resetSettings = () => {
    const next = { ...DEFAULT_SETTINGS };
    setSettings(next);
    saveGameSettings(next);
    engineRef.current?.applySettings(next);
    gameAudio.applySettings(next);
  };

  const resumeGame = () => {
    setSettingsOpen(false);
    setControlsOpen(false);
    setScreen('playing');
    engineRef.current?.setPaused(false);
    engineRef.current?.requestPointerLock();
  };

  const pauseGame = () => {
    engineRef.current?.setPaused(true);
    setScreen('paused');
  };

  const handleManualSave = () => {
    if (!engineRef.current) return;
    const ok = engineRef.current.saveCheckpoint();
    if (ok) {
      setSavedProgress(loadSavedProgress());
      showSubtitle('Progress saved to checkpoint.');
    }
  };

  const quitToMenu = () => {
    destroyEngine();
    window.screen.orientation?.unlock?.();
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    setSavedProgress(loadSavedProgress());
    setSettingsOpen(false);
    setScreen('menu');
  };

  const currentChapterObj = useMemo(
    () => CHAPTERS.find((c) => c.id === hud.chapter) || CHAPTERS[0],
    [hud.chapter]
  );

  const dynamicObjective = useMemo(() => {
    if (hud.chapter === 1) {
      if (!hud.keys.includes('brass_key')) {
        return 'Search the Courtyard Shrine (right side) for the Old Brass Key.';
      }
      return 'Unlock and enter the Mansion Front Door straight ahead.';
    }
    if (hud.chapter === 2) {
      return 'Find the Fuse Box on the East Foyer wall to restore corridor power.';
    }
    if (hud.chapter === 3) {
      if (!hud.keys.includes('silver_key')) {
        return 'Search the West Dining Hall for the Silver Study Key.';
      }
      if (!hud.puzzleSolved) {
        return 'Unlock the West Study and align the 3 Ritual Pillars: MOON · EYE · FLAME.';
      }
      return 'Claim the Master Sanctum Key from the Study Altar.';
    }
    if (hud.chapter === 4) {
      return 'Sprint to the North Central Hallway and unlock the Sanctum Descent Door!';
    }
    if (hud.fragmentsCount >= 3) {
      return 'Approach the Cursed Mirror Altar to purify it and break the cycle.';
    }
    return `Collect Truth Fragments (${hud.fragmentsCount}/3 for True Ending) or escape via the North Gate.`;
  }, [hud]);

  return (
    <div className={`game-page ${screen === 'playing' ? 'is-playing' : ''}`}>
      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} className="game-canvas-mount" />

      {/* Atmospheric Overlays during gameplay */}
      {screen === 'playing' && (
        <>
          {hud.isHiding && <div className="wardrobe-slats-overlay" aria-hidden="true" />}

          {isTouchDevice && (
            <div
              className="mobile-look-zone"
              onPointerDown={handleLookStart}
              onPointerMove={handleLookMove}
              onPointerUp={finishLook}
              onPointerCancel={finishLook}
              aria-label="Touch to look around"
            >
              <Eye size={18} aria-hidden="true" />
            </div>
          )}

          <div
            className="proximity-danger-vignette"
            style={{
              opacity: Math.max(
                hud.hurtFlash ? 0.85 : 0,
                hud.creatureProximity * 0.65,
                hud.health < 35 ? (35 - hud.health) / 55 : 0
              ),
            }}
            aria-hidden="true"
          />

          {isTouchDevice && routeEnabled && hud.routeTarget && (
            <div className="mobile-route-indicator" role="status">
              <Navigation size={17} style={{ transform: `rotate(${routeAngle}deg)` }} />
              <span>{hud.routeTarget.label}</span>
              <strong>{routeDistance} m</strong>
            </div>
          )}

          {/* Top Left: Chapter & Objective */}
          <div className="game-hud-top-left">
            <div className="hud-chapter-pill">
              <span className="hud-live-dot" />
              <span>
                {currentChapterObj.code} · {currentChapterObj.title.toUpperCase()}
              </span>
            </div>
            {settings.showHints && (
              <div className="hud-objective-box">
                <Compass size={14} />
                <span>{dynamicObjective}</span>
              </div>
            )}
          </div>

          {/* Top Right: Threat, Camera Lock & Pause */}
          <div className="game-hud-top-right">
            {hud.aiState === 'CHASE' && (
              <div className="hud-threat-badge is-chase">
                <ShieldAlert size={14} />
                <span>HUNTING</span>
              </div>
            )}
            {hud.ghostStunned && (
              <div className="hud-threat-badge is-stunned">
                <span>GHOST STUNNED · {Math.ceil(hud.ghostStunTimer)}s</span>
              </div>
            )}
            {hud.isHiding && (
              <div className="hud-threat-badge is-hidden">
                <Eye size={14} />
                <span>HIDDEN</span>
              </div>
            )}
            {!isTouchDevice && !hud.pointerLocked && (
              <button
                type="button"
                className="hud-action-chip"
                onClick={() => engineRef.current?.requestPointerLock()}
                title="Click to lock mouse look"
              >
                Click view to lock mouse
              </button>
            )}
            <button
              type="button"
              className="hud-icon-btn"
              onClick={pauseGame}
              aria-label="Pause game (Esc)"
              title="Pause (Esc)"
            >
              <Pause size={16} />
            </button>
          </div>

          {/* Center Crosshair & Contextual Prompt */}
          <div className="game-hud-center">
            <div className="hud-crosshair" aria-hidden="true" />
            {hud.prompt && (
              <button
                type="button"
                className="hud-interact-prompt"
                onClick={() => engineRef.current?.interact()}
              >
                {hud.prompt}
              </button>
            )}
          </div>

          {isTouchDevice && (
            <div className="mobile-game-controls">
              <div className="mobile-move-controls">
                <div
                  className="mobile-joystick"
                  onPointerDown={(event) => {
                    event.preventDefault();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    handleStickMove(event);
                  }}
                  onPointerMove={handleStickMove}
                  onPointerUp={releaseStick}
                  onPointerCancel={releaseStick}
                  aria-label="Movement joystick"
                >
                  <span className="mobile-joystick-thumb" ref={stickThumbRef} />
                </div>
                <button
                  type="button"
                  className="mobile-control-button mobile-sprint-button"
                  onPointerDown={(event) => {
                    event.preventDefault();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    runHeldRef.current = true;
                    updateMobileInput({});
                  }}
                  onPointerUp={() => {
                    runHeldRef.current = false;
                    updateMobileInput({});
                  }}
                  onPointerCancel={() => {
                    runHeldRef.current = false;
                    updateMobileInput({});
                  }}
                  onLostPointerCapture={() => {
                    runHeldRef.current = false;
                    updateMobileInput({});
                  }}
                  aria-label="Sprint"
                  title="Sprint"
                >
                  <span>RUN</span>
                </button>
              </div>
              <div className="mobile-action-controls">
                <button
                  type="button"
                  className={`mobile-control-button ${routeEnabled ? 'is-active' : ''}`}
                  onClick={() => setRouteEnabled((enabled) => !enabled)}
                  aria-label={routeEnabled ? 'Hide objective route' : 'Show objective route'}
                  title="Objective route"
                >
                  <Navigation size={19} />
                </button>
                <button
                  type="button"
                  className="mobile-control-button is-primary"
                  onClick={() => engineRef.current?.interact()}
                  aria-label="Interact"
                  title="Interact"
                >
                  <Hand size={19} />
                </button>
                <button
                  type="button"
                  className="mobile-control-button mobile-fire-button"
                  onClick={() => engineRef.current?.shootGun()}
                  disabled={hud.gunAmmo <= 0}
                  aria-label={`Fire one-shot gun, ${hud.gunAmmo} shot remaining`}
                  title={`Fire (G) · ${hud.gunAmmo} shot remaining`}
                >
                  <Crosshair size={19} />
                  <small>{hud.gunAmmo}</small>
                </button>
                <button
                  type="button"
                  className={`mobile-control-button ${hud.flashlightOn ? 'is-active' : ''}`}
                  onClick={() => engineRef.current?.toggleFlashlight()}
                  aria-label="Toggle flashlight"
                  title="Flashlight"
                >
                  <Flashlight size={19} />
                </button>
                <button
                  type="button"
                  className="mobile-control-button"
                  onClick={() => engineRef.current?.useBandage()}
                  disabled={hud.bandages <= 0 || hud.health >= 100}
                  aria-label="Use bandage"
                  title="Use bandage"
                >
                  <Heart size={19} />
                </button>
              </div>
            </div>
          )}

          {/* Subtitle / Story Whisper */}
          {subtitle && (
            <div className="hud-subtitle-bar" role="status" aria-live="polite">
              {subtitle}
            </div>
          )}

          {/* Bottom Left: Health, Stamina, Bandages */}
          <div className="game-hud-bottom-left">
            <div className="hud-stat-row">
              <Heart size={14} className="hud-stat-icon is-red" />
              <div className="hud-bar-track">
                <div
                  className="hud-bar-fill is-health"
                  style={{ width: `${hud.health}%` }}
                />
              </div>
              <span className="hud-stat-val">{hud.health}</span>
            </div>
            <div className="hud-stat-row">
              <span className="hud-mini-tag">STM</span>
              <div className="hud-bar-track">
                <div
                  className="hud-bar-fill is-stamina"
                  style={{ width: `${hud.stamina}%` }}
                />
              </div>
              <span className="hud-stat-val">{hud.stamina}</span>
            </div>
            <div className="hud-quick-row">
              <button
                type="button"
                className="hud-mini-btn"
                onClick={() => engineRef.current?.useBandage()}
                disabled={hud.bandages <= 0 || hud.health >= 100}
              >
                [H] Bandage ({hud.bandages})
              </button>
              {!isTouchDevice && (
                <button
                  type="button"
                  className="hud-mini-btn"
                  onClick={() => engineRef.current?.shootGun()}
                  disabled={hud.gunAmmo <= 0}
                  title="Aim at the ghost and fire once"
                >
                  [G] Shot ({hud.gunAmmo})
                </button>
              )}
              <span className="hud-stance-tag">
                {hud.isHiding ? 'HIDING' : hud.isCrouching ? 'CROUCH' : 'STAND'}
              </span>
            </div>
          </div>

          {/* Bottom Right: Flashlight, Keys, Fragments */}
          <div className="game-hud-bottom-right">
            <button
              type="button"
              className={`hud-torch-pill ${hud.flashlightOn ? 'is-on' : ''}`}
              onClick={() => engineRef.current?.toggleFlashlight()}
            >
              <Flashlight size={14} />
              <span>[F] Torch</span>
              <Battery size={14} />
              <span>{hud.battery}%</span>
            </button>
            <div className="hud-inventory-row">
              <span className="hud-inv-chip">
                <Sparkles size={13} /> Truth: {hud.fragmentsCount}/4
              </span>
              <span className="hud-inv-chip">
                <BookOpen size={13} /> Notes: {hud.notesCount}/4
              </span>
            </div>
            {hud.keys.length > 0 && (
              <div className="hud-keys-row">
                {hud.keys.map((k) => (
                  <span key={k} className="hud-key-badge">
                    <KeyRound size={12} /> {KEY_LABELS[k] || k}
                  </span>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Chapter Transition Banner */}
      {chapterBanner && screen === 'playing' && (
        <div className="chapter-banner-overlay" aria-live="polite">
          <span>{chapterBanner.code}</span>
          <h2>{chapterBanner.title}</h2>
          <p>{chapterBanner.subtitle}</p>
        </div>
      )}

      {/* Journal Note Modal */}
      {activeNote && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card note-modal">
            <span className="modal-eyebrow">{activeNote.chapter} · FIELD NOTE</span>
            <h3>{activeNote.title}</h3>
            <p className="note-body">{activeNote.body}</p>
            <button
              type="button"
              className="game-btn game-btn-primary"
              onClick={() => {
                setActiveNote(null);
                engineRef.current?.setPaused(false);
                engineRef.current?.requestPointerLock();
              }}
            >
              Close & Resume
            </button>
          </div>
        </div>
      )}

      {/* Chapter 5 Mirror Altar Final Choice Modal */}
      {mirrorChoice && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card mirror-modal">
            <span className="modal-eyebrow">CHAPTER V · THE CURSED MIRROR ALTAR</span>
            <h3>Face the Truth Behind the Glass</h3>
            <p>
              The Shadow pauses beside the obsidian mirror. Inside the glass, you recognize the
              silhouette of your missing brother Aarav. You carry{' '}
              <strong>{mirrorChoice.fragmentsCount} / 4</strong> Truth Fragments.
            </p>
            <div className="mirror-choices">
              <button
                type="button"
                className="game-btn game-btn-primary"
                disabled={mirrorChoice.fragmentsCount < 3}
                onClick={() => {
                  setMirrorChoice(null);
                  engineRef.current?.triggerEnding('cycle-broken');
                }}
              >
                <Sparkles size={15} />
                {mirrorChoice.fragmentsCount >= 3
                  ? 'Purify the Mirror & Free Aarav (True Ending)'
                  : `Purify Mirror (Requires 3 Truth Fragments · You have ${mirrorChoice.fragmentsCount})`}
              </button>

              <button
                type="button"
                className="game-btn game-btn-secondary"
                onClick={() => {
                  setMirrorChoice(null);
                  engineRef.current?.triggerEnding('alone-in-mist');
                }}
              >
                Flee Through the North Gate (Survivor Ending)
              </button>

              <button
                type="button"
                className="game-btn game-btn-danger"
                onClick={() => {
                  setMirrorChoice(null);
                  engineRef.current?.triggerEnding('claimed-by-dark');
                }}
              >
                Step Into the Glass (Dark Ending)
              </button>

              <button
                type="button"
                className="game-btn game-btn-ghost"
                onClick={() => {
                  setMirrorChoice(null);
                  engineRef.current?.setPaused(false);
                  engineRef.current?.requestPointerLock();
                }}
              >
                Step Back & Keep Exploring
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN TITLE SCREEN */}
      {screen === 'menu' && (
        <div className="game-menu-overlay">
          <div className="game-menu-card">
            <span className="game-eyebrow">PRANORMAL · 3D &amp; 2D SURVIVAL HORROR</span>
            <h1 className="game-title">THE BOY</h1>
            <p className="game-lead">
              Alone inside an abandoned Indian Haveli after dusk. Something tall follows one step
              behind your flashlight. Play in immersive 3D Third-Person or classic 2D Top-Down
              Horror, solve the ritual cipher, hide in the dark, and uncover the truth.
            </p>

            <div className="game-mode-switcher" role="group" aria-label="Select game perspective mode">
              <button
                type="button"
                className={`mode-switch-btn ${gameMode === '3d' ? 'is-active' : ''}`}
                onClick={() => setGameMode('3d')}
              >
                <strong>3D Third-Person</strong>
                <small>Three.js · Dynamic 3D Torch &amp; Camera</small>
              </button>
              <button
                type="button"
                className={`mode-switch-btn ${gameMode === '2d' ? 'is-active' : ''}`}
                onClick={() => setGameMode('2d')}
              >
                <strong>2D Top-Down</strong>
                <small>Canvas 2D · Flashlight Cone &amp; Stealth</small>
              </button>
            </div>

            <div className="game-menu-actions">
              {savedProgress && (
                <button
                  type="button"
                  className="game-btn game-btn-primary"
                  onClick={() => launchSession({ initialSave: savedProgress })}
                >
                  <Play size={16} />
                  <span>
                    Continue Checkpoint (Ch. {savedProgress.chapter} ·{' '}
                    {savedProgress.fragments?.length || 0}/4 Truth)
                  </span>
                </button>
              )}

              <button
                type="button"
                className={`game-btn ${savedProgress ? 'game-btn-secondary' : 'game-btn-primary'}`}
                onClick={() => {
                  clearSavedProgress();
                  setSavedProgress(null);
                  launchSession({ startChapter: 1 });
                }}
              >
                <Play size={16} />
                <span>New Story (Chapter I)</span>
              </button>

              <button
                type="button"
                className="game-btn game-btn-secondary"
                onClick={() => setChapterSelectOpen((p) => !p)}
              >
                <Compass size={16} />
                <span>Select Chapter (1–5)</span>
              </button>

              <div className="game-menu-subrow">
                <button
                  type="button"
                  className="game-btn game-btn-ghost"
                  onClick={() => setSettingsOpen(true)}
                >
                  <Settings size={15} />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  className="game-btn game-btn-ghost"
                  onClick={() => setControlsOpen((p) => !p)}
                >
                  <Eye size={15} />
                  <span>Controls</span>
                </button>
                <Link to="/" className="game-btn game-btn-ghost">
                  <ArrowLeft size={15} />
                  <span>Exit to Archive</span>
                </Link>
              </div>
            </div>

            {chapterSelectOpen && (
              <div className="chapter-select-grid">
                {CHAPTERS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className="chapter-select-item"
                    onClick={() => launchSession({ startChapter: ch.id })}
                  >
                    <span>{ch.code}</span>
                    <strong>{ch.title}</strong>
                    <small>{ch.subtitle}</small>
                  </button>
                ))}
              </div>
            )}

            {controlsOpen && (
              <div className="controls-cheat-sheet">
                <div><strong>W A S D / Arrows</strong> — Move</div>
                <div><strong>Mouse</strong> — Look (Click canvas to lock cursor, or drag)</div>
                <div><strong>Ctrl + W / Shift</strong> — Fast Run (uses Stamina, makes noise)</div>
                <div><strong>Space</strong> — Jump</div>
                <div><strong>C</strong> — Crouch (quiet footsteps)</div>
                <div><strong>F</strong> — Toggle Flashlight</div>
                <div><strong>E</strong> — Interact / Open Doors / Hide in Wardrobes / Solve</div>
                <div><strong>H</strong> — Use First Aid Bandage</div>
                                <div><strong>G</strong> — Fire the one-shot gun</div>
                <div><strong>V</strong> — Switch Camera Angle</div>
                <div><strong>Esc</strong> — Pause & Settings</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PAUSE MENU */}
      {screen === 'paused' && !settingsOpen && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card pause-modal">
            <span className="modal-eyebrow">PAUSED · {currentChapterObj.code}</span>
            <h3>{currentChapterObj.title}</h3>
            <div className="pause-actions">
              <button type="button" className="game-btn game-btn-primary" onClick={resumeGame}>
                <Play size={15} /> Resume Game
              </button>
              <button type="button" className="game-btn game-btn-secondary" onClick={handleManualSave}>
                <Save size={15} /> Save Checkpoint
              </button>
              <button
                type="button"
                className="game-btn game-btn-secondary"
                onClick={() => {
                  const nextMode = gameMode === '3d' ? '2d' : '3d';
                  const snap = {
                    chapter: hud.chapter,
                    health: hud.health,
                    stamina: hud.stamina,
                    battery: hud.battery,
                    flashlightOn: hud.flashlightOn,
                    keys: hud.keys,
                    bandages: hud.bandages,
                  };
                  engineRef.current?.saveCheckpoint();
                  const saved = loadSavedProgress() || snap;
                  launchSession({ initialSave: saved, modeOverride: nextMode });
                }}
              >
                <Compass size={15} /> Switch to {gameMode === '3d' ? '2D Top-Down' : '3D Third-Person'}
              </button>
              {savedProgress && (
                <button
                  type="button"
                  className="game-btn game-btn-secondary"
                  onClick={() => launchSession({ initialSave: savedProgress })}
                >
                  <RotateCcw size={15} /> Load Last Checkpoint
                </button>
              )}
              <button
                type="button"
                className="game-btn game-btn-secondary"
                onClick={() => setSettingsOpen(true)}
              >
                <Settings size={15} /> Graphics, Audio & Controls
              </button>
              <button type="button" className="game-btn game-btn-ghost" onClick={quitToMenu}>
                Return to Game Title
              </button>
              <Link to="/" className="game-btn game-btn-ghost">
                <ArrowLeft size={15} /> Back to Paranormal India
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {settingsOpen && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card settings-modal" role="dialog" aria-label="Game Settings">
            <div className="settings-head">
              <div>
                <span className="modal-eyebrow">SYSTEM CONFIGURATION</span>
                <h3>Graphics, Audio & Sensitivity</h3>
              </div>
              <button
                type="button"
                className="hud-icon-btn"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
              >
                <X size={16} />
              </button>
            </div>

            <div className="settings-grid">
              <div className="setting-group">
                <label>Graphics Quality</label>
                <div className="setting-pills">
                  {['low', 'medium', 'high'].map((q) => (
                    <button
                      key={q}
                      type="button"
                      className={`setting-pill ${settings.graphicsQuality === q ? 'is-active' : ''}`}
                      onClick={() => updateSetting('graphicsQuality', q)}
                    >
                      {q.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-group">
                <label>Camera Perspective</label>
                <div className="setting-pills">
                  {[
                    ['shoulder', 'Over-Shoulder'],
                    ['wide', 'Wide Follow'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`setting-pill ${settings.cameraMode === id ? 'is-active' : ''}`}
                      onClick={() => updateSetting('cameraMode', id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-group">
                <label>Master Volume ({Math.round(settings.masterVolume * 100)}%)</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.masterVolume}
                  onChange={(e) => updateSetting('masterVolume', parseFloat(e.target.value))}
                />
              </div>

              <div className="setting-group">
                <label>Ambience Volume ({Math.round(settings.ambienceVolume * 100)}%)</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.ambienceVolume}
                  onChange={(e) => updateSetting('ambienceVolume', parseFloat(e.target.value))}
                />
              </div>

              <div className="setting-group">
                <label>SFX & Footsteps ({Math.round(settings.sfxVolume * 100)}%)</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.sfxVolume}
                  onChange={(e) => updateSetting('sfxVolume', parseFloat(e.target.value))}
                />
              </div>

              <div className="setting-group">
                <label>Mouse Sensitivity ({settings.mouseSensitivity.toFixed(1)}x)</label>
                <input
                  type="range"
                  min="0.3"
                  max="2.5"
                  step="0.1"
                  value={settings.mouseSensitivity}
                  onChange={(e) => updateSetting('mouseSensitivity', parseFloat(e.target.value))}
                />
              </div>

              <div className="setting-group">
                <label>Field of View ({settings.fov}°)</label>
                <input
                  type="range"
                  min="55"
                  max="85"
                  step="1"
                  value={settings.fov}
                  onChange={(e) => updateSetting('fov', parseInt(e.target.value, 10))}
                />
              </div>

              <div className="setting-group">
                <label>Scene Brightness ({Math.round((settings.brightness || 1.15) * 100)}%)</label>
                <input
                  type="range"
                  min="0.7"
                  max="1.8"
                  step="0.05"
                  value={settings.brightness ?? 1.15}
                  onChange={(e) => updateSetting('brightness', parseFloat(e.target.value))}
                />
              </div>

              <div className="setting-toggles">
                <button
                  type="button"
                  className={`setting-pill ${settings.muted ? 'is-active' : ''}`}
                  onClick={() => updateSetting('muted', !settings.muted)}
                >
                  {settings.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  <span>{settings.muted ? 'Audio Muted' : 'Audio Active'}</span>
                </button>

                <label className="setting-check">
                  <input
                    type="checkbox"
                    checked={settings.invertY}
                    onChange={(e) => updateSetting('invertY', e.target.checked)}
                  />
                  <span>Invert Mouse Y</span>
                </label>

                <label className="setting-check">
                  <input
                    type="checkbox"
                    checked={settings.reduceFlicker}
                    onChange={(e) => updateSetting('reduceFlicker', e.target.checked)}
                  />
                  <span>Reduce Lightning / Light Flicker</span>
                </label>

                <label className="setting-check">
                  <input
                    type="checkbox"
                    checked={settings.showHints}
                    onChange={(e) => updateSetting('showHints', e.target.checked)}
                  />
                  <span>Show Objective Hints</span>
                </label>
              </div>
            </div>

            <div className="settings-footer">
              <button type="button" className="game-btn game-btn-ghost" onClick={resetSettings}>
                Reset Defaults
              </button>
              <button
                type="button"
                className="game-btn game-btn-primary"
                onClick={() => setSettingsOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER SCREEN */}
      {screen === 'gameover' && (
        <div className="game-modal-backdrop is-blood">
          <div className="game-modal-card gameover-modal">
            <span className="modal-eyebrow">YOU WERE CAUGHT IN THE DARK</span>
            <h2>THE SHADOW CLAIMED YOU</h2>
            <p>
              Never let your guard down when the heartbeat quickens. Hide inside wooden wardrobes
              or cut your flashlight when the Shadow stalks nearby.
            </p>
            <div className="pause-actions">
              {savedProgress && (
                <button
                  type="button"
                  className="game-btn game-btn-primary"
                  onClick={() => launchSession({ initialSave: savedProgress })}
                >
                  <RotateCcw size={15} /> Reload Last Checkpoint (Ch. {savedProgress.chapter})
                </button>
              )}
              <button
                type="button"
                className="game-btn game-btn-secondary"
                onClick={() => launchSession({ startChapter: hud.chapter })}
              >
                Restart Chapter {hud.chapter}
              </button>
              <button type="button" className="game-btn game-btn-ghost" onClick={quitToMenu}>
                Title Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ENDING EPILOGUE SCREEN */}
      {screen === 'ending' && endingResult && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card ending-modal">
            <span className="modal-eyebrow">{endingResult.ending.badge}</span>
            <h2>{endingResult.ending.title}</h2>
            <h4>{endingResult.ending.subtitle}</h4>
            <p className="ending-epilogue">{endingResult.ending.epilogue}</p>

            <div className="ending-stats">
              <div>
                <span>Time</span>
                <strong>
                  {Math.floor(endingResult.stats.playTimeSec / 60)}m{' '}
                  {endingResult.stats.playTimeSec % 60}s
                </strong>
              </div>
              <div>
                <span>Truth Fragments</span>
                <strong>{endingResult.stats.fragmentsCount} / 4</strong>
              </div>
              <div>
                <span>Notes Read</span>
                <strong>{endingResult.stats.notesCount} / 4</strong>
              </div>
              <div>
                <span>Hits Taken</span>
                <strong>{endingResult.stats.hitsTaken}</strong>
              </div>
            </div>

            <div className="pause-actions">
              <button
                type="button"
                className="game-btn game-btn-primary"
                onClick={() => launchSession({ startChapter: 1 })}
              >
                <RotateCcw size={15} /> Play Again
              </button>
              <button type="button" className="game-btn game-btn-secondary" onClick={quitToMenu}>
                Title / Chapter Select
              </button>
              <Link to="/" className="game-btn game-btn-ghost">
                <ArrowLeft size={15} /> Return to Paranormal India
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GamePage;
