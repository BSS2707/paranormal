import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { horrorAudio } from '../utils/horrorAudio.js';

const HorrorContext = createContext(null);

const ALERT_MESSAGES = [
  'UNKNOWN PRESENCE DETECTED',
  'DO NOT LOOK BACK',
  'SIGNAL INTERRUPTED',
  'SOMETHING IS WATCHING',
  'LOCATION SCAN COMPLETE',
  'ARCHIVE INTEGRITY COMPROMISED',
];

export const FLASHLIGHT_MODES = [
  { id: 'wide', label: 'Wide Beam', desc: 'Large area, soft falloff' },
  { id: 'focus', label: 'Focus Beam', desc: 'Narrow core, clue discovery' },
  { id: 'unstable', label: 'Unstable Torch', desc: 'Subtle flicker & drift' },
  { id: 'emergency', label: 'Emergency Torch', desc: 'Low output, dim red edge' },
];

export function HorrorProvider({ children }) {
  const [horrorMode, setHorrorMode] = useState(false);
  const [intensity, setIntensity] = useState('Normal'); // 'Normal' | 'Haunted' | 'Extreme'

  // Flashlight 2.0 state
  const [flashlightMode, setFlashlightMode] = useState(false);
  const [flashlightType, setFlashlightType] = useState('wide'); // 'wide' | 'focus' | 'unstable' | 'emergency'
  const [flashlightRadius, setFlashlightRadius] = useState(230); // 130 - 380
  const [flashlightBrightness, setFlashlightBrightness] = useState(0.94); // 0.55 - 1.0
  const [batterySimulation, setBatterySimulation] = useState(true);
  const [batteryLevel, setBatteryLevel] = useState(100);

  // Surveillance & Investigation state
  const [cctvMode, setCctvMode] = useState(false);
  const [investigationTarget, setInvestigationTarget] = useState(null);
  const [videoTarget, setVideoTarget] = useState(null);
  const [radioOpen, setRadioOpen] = useState(false);

  // Audio state
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundPreset, setSoundPreset] = useState('drone');
  const [volume, setVolumeState] = useState(0.35);
  const [muted, setMutedState] = useState(false);

  // Visual & Accessibility toggles
  const [vhsEnabled, setVhsEnabled] = useState(true);
  const [fogEnabled, setFogEnabled] = useState(true);
  const [anomaliesEnabled, setAnomaliesEnabled] = useState(true);
  const [reducedMotionOverride, setReducedMotionOverride] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  // Alerts & Dock
  const [activeAlert, setActiveAlert] = useState(null);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [controlsOpen, setControlsOpen] = useState(false);

  // Sync body classes for global Horror, Flashlight, VHS, Fog, and Reduced Motion styling
  useEffect(() => {
    document.body.classList.toggle('horror-mode-active', horrorMode);
    document.body.classList.toggle('flashlight-active', flashlightMode);
    document.body.classList.toggle('vhs-disabled', !vhsEnabled);
    document.body.classList.toggle('fog-disabled', !fogEnabled);
    document.body.classList.toggle('reduced-motion-active', reducedMotionOverride);
    document.body.dataset.horrorIntensity = intensity.toLowerCase();

    return () => {
      document.body.classList.remove(
        'horror-mode-active',
        'flashlight-active',
        'vhs-disabled',
        'fog-disabled',
        'reduced-motion-active'
      );
      delete document.body.dataset.horrorIntensity;
    };
  }, [horrorMode, intensity, flashlightMode, vhsEnabled, fogEnabled, reducedMotionOverride]);

  // Battery simulation drain & recharge
  useEffect(() => {
    if (!batterySimulation) {
      setBatteryLevel(100);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setBatteryLevel((prev) => {
        if (flashlightMode) {
          const drain =
            flashlightType === 'focus' ? 0.45 : flashlightType === 'emergency' ? 0.15 : 0.28;
          return Math.max(8, Number((prev - drain).toFixed(2)));
        }
        return Math.min(100, Number((prev + 0.8).toFixed(2)));
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [flashlightMode, flashlightType, batterySimulation]);

  // Keyboard shortcut: 'F' toggles flashlight when not typing in an input
  useEffect(() => {
    const onKeyDown = (e) => {
      if (document.body.dataset.inGame === '1') return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          setFlashlightMode((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Manage Web Audio lifecycle
  useEffect(() => {
    if (soundEnabled) {
      horrorAudio.startAmbience(soundPreset);
    } else {
      horrorAudio.stopAll();
    }
  }, [soundEnabled, soundPreset]);

  useEffect(() => {
    return () => {
      horrorAudio.destroy();
    };
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => !prev);
  }, []);

  const setVolume = useCallback((val) => {
    setVolumeState(val);
    horrorAudio.setVolume(val);
  }, []);

  const toggleMute = useCallback(() => {
    setMutedState((prev) => {
      const next = !prev;
      horrorAudio.setMuted(next);
      return next;
    });
  }, []);

  const triggerAlert = useCallback(
    (customMessage) => {
      if (!alertsEnabled) return;
      const msg =
        customMessage || ALERT_MESSAGES[Math.floor(Math.random() * ALERT_MESSAGES.length)];
      setActiveAlert(msg);
      if (soundEnabled && !muted) {
        horrorAudio.playAlertTone();
      }
      window.setTimeout(() => {
        setActiveAlert((current) => (current === msg ? null : current));
      }, 3600);
    },
    [alertsEnabled, soundEnabled, muted]
  );

  // Controlled periodic alerts when Horror Mode is active
  useEffect(() => {
    if (!horrorMode || !alertsEnabled || reducedMotionOverride) return undefined;

    const intervalMs = intensity === 'Extreme' ? 24000 : intensity === 'Haunted' ? 42000 : 65000;
    const timer = window.setInterval(() => {
      triggerAlert();
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [horrorMode, intensity, alertsEnabled, reducedMotionOverride, triggerAlert]);

  const toggleHorrorMode = useCallback(() => {
    setHorrorMode((prev) => {
      const next = !prev;
      if (!next) {
        setFlashlightMode(false);
        setCctvMode(false);
        setActiveAlert(null);
      }
      return next;
    });
  }, []);

  const rechargeBattery = useCallback(() => {
    setBatteryLevel(100);
  }, []);

  const value = {
    horrorMode,
    setHorrorMode,
    toggleHorrorMode,
    intensity,
    setIntensity,
    flashlightMode,
    setFlashlightMode,
    flashlightType,
    setFlashlightType,
    flashlightRadius,
    setFlashlightRadius,
    flashlightBrightness,
    setFlashlightBrightness,
    batterySimulation,
    setBatterySimulation,
    batteryLevel,
    rechargeBattery,
    cctvMode,
    setCctvMode,
    investigationTarget,
    setInvestigationTarget,
    videoTarget,
    setVideoTarget,
    radioOpen,
    setRadioOpen,
    soundEnabled,
    setSoundEnabled,
    toggleSound,
    soundPreset,
    setSoundPreset,
    volume,
    setVolume,
    muted,
    toggleMute,
    vhsEnabled,
    setVhsEnabled,
    fogEnabled,
    setFogEnabled,
    anomaliesEnabled,
    setAnomaliesEnabled,
    reducedMotionOverride,
    setReducedMotionOverride,
    activeAlert,
    triggerAlert,
    alertsEnabled,
    setAlertsEnabled,
    controlsOpen,
    setControlsOpen,
  };

  return <HorrorContext.Provider value={value}>{children}</HorrorContext.Provider>;
}

export function useHorror() {
  const ctx = useContext(HorrorContext);
  if (!ctx) {
    throw new Error('useHorror must be used within a HorrorProvider');
  }
  return ctx;
}
