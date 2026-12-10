import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Radio, Volume2, VolumeX, X } from 'lucide-react';
import { useHorror } from '../context/HorrorContext.jsx';
import { useEvidence } from '../context/EvidenceCollectionContext.jsx';
import { horrorAudio } from '../utils/horrorAudio.js';
import './SpiritRadio.css';

const EVP_STATIONS = [
  {
    freq: 89.4,
    evidenceId: 'ev-dumas-evp-894',
    location: 'Dumas Beach',
    transcript: '“...tide comes in... do not walk past the black sand after midnight...”',
  },
  {
    freq: 94.2,
    evidenceId: 'ev-lambidehar-evp-942',
    location: 'Lambi Dehar Mines',
    transcript: '“...shift bell stopped in 1990... can you hear the echo in shaft three?...”',
  },
  {
    freq: 98.7,
    evidenceId: 'ev-shaniwar-evp-987',
    location: 'Shaniwar Wada',
    transcript: '“...courtyard gates are sealed... footsteps near the fountain...”',
  },
  {
    freq: 103.5,
    evidenceId: 'ev-dowhill-evp-1035',
    location: 'Dow Hill',
    transcript: '“...between the pine trunks... someone is standing on the timber trail...”',
  },
];

export function SpiritRadio({ inline = false }) {
  const { radioOpen, setRadioOpen, muted, reducedMotionOverride } = useHorror();
  const { collectEvidence, isCollected } = useEvidence();
  const [freq, setFreq] = useState(88.1);
  const [radioAudioOn, setRadioAudioOn] = useState(false);
  const canvasRef = useRef(null);

  const isVisible = inline || radioOpen;

  const nearestStation = useMemo(() => {
    let best = null;
    let minDiff = Infinity;
    for (const st of EVP_STATIONS) {
      const diff = Math.abs(st.freq - freq);
      if (diff < minDiff) {
        minDiff = diff;
        best = st;
      }
    }
    const strength = minDiff <= 1.2 ? Math.max(0, 1 - minDiff / 1.2) : 0;
    return { station: best, diff: minDiff, strength };
  }, [freq]);

  const isLocked = nearestStation.diff <= 0.15;

  // Unlock Audio Evidence when locked onto an EVP frequency
  useEffect(() => {
    if (isVisible && isLocked && nearestStation.station) {
      collectEvidence(nearestStation.station.evidenceId);
    }
  }, [isVisible, isLocked, nearestStation.station, collectEvidence]);

  // Manage Web Audio static & carrier synthesis
  useEffect(() => {
    if (!isVisible || !radioAudioOn || muted) {
      horrorAudio.stopRadioStatic();
      return undefined;
    }
    horrorAudio.startRadioStatic();
    horrorAudio.updateRadioFrequency(freq, nearestStation.strength);
    return () => {
      horrorAudio.stopRadioStatic();
    };
  }, [isVisible, radioAudioOn, muted]);

  useEffect(() => {
    if (isVisible && radioAudioOn && !muted) {
      horrorAudio.updateRadioFrequency(freq, nearestStation.strength);
    }
  }, [isVisible, radioAudioOn, muted, freq, nearestStation.strength]);

  // Escape key closes modal mode
  useEffect(() => {
    if (inline || !radioOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setRadioOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inline, radioOpen, setRadioOpen]);

  // Waveform animation
  useEffect(() => {
    if (!isVisible) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let rafId = null;
    let phase = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = isLocked ? '#C1121F' : '#91A58C';
      ctx.lineWidth = 1.5;
      ctx.beginPath();

      const amp = isLocked ? 22 : 6 + nearestStation.strength * 14;
      for (let x = 0; x < w; x += 3) {
        const noise = (Math.random() - 0.5) * (isLocked ? 8 : 16);
        const wave = Math.sin(x * 0.045 + phase) * amp;
        const y = h / 2 + wave + (reducedMotionOverride ? 0 : noise);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (!reducedMotionOverride) {
        phase += isLocked ? 0.16 : 0.08;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isVisible, isLocked, nearestStation.strength, reducedMotionOverride]);

  if (!isVisible) return null;

  const content = (
    <div className="spirit-radio-unit" role="region" aria-label="Spirit Radio EVP Frequency Scanner">
      <div className="sr-header">
        <span className="sr-header-title">
          <Radio size={14} />
          <span>FIELD EVP SCANNER · BAND II</span>
        </span>
        {!inline && (
          <button
            type="button"
            className="sr-close-btn"
            onClick={() => setRadioOpen(false)}
            aria-label="Close Spirit Radio"
          >
            <X size={13} /> CLOSE
          </button>
        )}
      </div>

      <div className="sr-display-screen">
        <div className="sr-freq-row">
          <div className="sr-freq-readout">
            {freq.toFixed(1)}
            <small>MHz</small>
          </div>
          <span className={`sr-signal-badge ${isLocked ? 'is-locked' : ''}`}>
            {isLocked
              ? `SIGNAL LOCKED · ${nearestStation.station.location.toUpperCase()}`
              : nearestStation.strength > 0.3
                ? 'CARRIER DETECTED'
                : 'STATIC / NO CARRIER'}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          className="sr-waveform-canvas"
          width={480}
          height={68}
          aria-hidden="true"
        />

        <div className="sr-meter-row">
          <span>SIGNAL</span>
          <div className="sr-meter-bars" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => {
              const threshold = (i + 1) / 14;
              const lit = nearestStation.strength >= threshold;
              return (
                <span
                  key={i}
                  className={`sr-meter-bar ${lit ? (i > 10 ? 'is-hot' : 'is-lit') : ''}`}
                />
              );
            })}
          </div>
          <span>{Math.round(nearestStation.strength * 100)}%</span>
        </div>
      </div>

      <div className="sr-tuner-box">
        <input
          type="range"
          min="87.5"
          max="108.0"
          step="0.1"
          value={freq}
          onChange={(e) => setFreq(parseFloat(e.target.value))}
          className="sr-slider"
          aria-label="Tune Spirit Radio frequency in MHz"
        />

        <div className="sr-markers" role="group" aria-label="Known anomalous frequencies">
          {EVP_STATIONS.map((st) => (
            <button
              key={st.freq}
              type="button"
              className={`sr-marker-btn ${Math.abs(freq - st.freq) < 0.15 ? 'is-active' : ''}`}
              onClick={() => setFreq(st.freq)}
            >
              {st.freq.toFixed(1)} MHz {isCollected(st.evidenceId) ? '✓' : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="sr-transmission-log" aria-live="polite">
        <span>{isLocked ? 'FICTIONAL EVP TRANSCRIPTION' : 'MONITORING'}</span>
        {isLocked
          ? nearestStation.station.transcript
          : 'Sweep the frequency dial or select a marked band to intercept archived transmissions.'}
      </div>

      <div className="sr-controls-row">
        <button
          type="button"
          className={`sr-audio-btn ${radioAudioOn ? 'is-on' : ''}`}
          onClick={() => setRadioAudioOn((p) => !p)}
          aria-pressed={radioAudioOn}
        >
          {radioAudioOn && !muted ? <Volume2 size={14} /> : <VolumeX size={14} />}
          <span>{radioAudioOn ? 'RADIO AUDIO: ON' : 'ENABLE RADIO AUDIO'}</span>
        </button>
        <span className="sr-disclaimer">FICTIONAL SYNTHESIZED AUDIO · NO MICROPHONE ACCESS</span>
      </div>
    </div>
  );

  if (inline) return content;

  return (
    <div className="spirit-radio-backdrop" role="dialog" aria-modal="true" aria-label="Spirit Radio">
      {content}
    </div>
  );
}

export default SpiritRadio;
