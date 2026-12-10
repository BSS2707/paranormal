import React from 'react';
import { FastForward, Pause, Play, Rewind } from 'lucide-react';

export function CCTVPlayback({
  playing,
  onTogglePlay,
  currentTime,
  duration,
  onSeek,
  playbackRate,
  onChangeRate,
  anomalyMarkers = [],
}) {
  const formatTime = (sec) => {
    const s = Math.floor(sec);
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  return (
    <div className="cctv-playback-bar" role="group" aria-label="CCTV Tape Playback Controls">
      <div className="cctv-transport-btns">
        <button
          type="button"
          className="cctv-cam-btn"
          onClick={() => onSeek(Math.max(0, currentTime - 5))}
          aria-label="Rewind 5 seconds"
        >
          <Rewind size={12} /> -5s
        </button>
        <button
          type="button"
          className="cctv-cam-btn is-active"
          onClick={onTogglePlay}
          aria-label={playing ? 'Pause tape' : 'Play tape'}
        >
          {playing ? <Pause size={12} /> : <Play size={12} />}
          <span>{playing ? 'PAUSE' : 'PLAY'}</span>
        </button>
        <button
          type="button"
          className="cctv-cam-btn"
          onClick={() => onSeek(Math.min(duration, currentTime + 5))}
          aria-label="Forward 5 seconds"
        >
          +5s <FastForward size={12} />
        </button>
        <button
          type="button"
          className="cctv-cam-btn"
          onClick={onChangeRate}
          aria-label="Cycle playback speed"
        >
          {playbackRate}x
        </button>
      </div>

      <div className="cctv-timeline-wrap">
        <span className="cctv-timecode">{formatTime(currentTime)}</span>
        <div className="cctv-timeline-track-box">
          <input
            type="range"
            min="0"
            max={duration}
            step="0.5"
            value={currentTime}
            onChange={(e) => onSeek(parseFloat(e.target.value))}
            className="cctv-timeline-slider"
            aria-label="Scrub CCTV recording timeline"
          />
          {anomalyMarkers.map((m) => (
            <button
              key={m.time}
              type="button"
              className="cctv-anomaly-marker"
              style={{ left: `${(m.time / duration) * 100}%` }}
              onClick={() => onSeek(m.time)}
              title={`Jump to anomaly: ${m.label}`}
              aria-label={`Anomaly marker at ${formatTime(m.time)}: ${m.label}`}
            />
          ))}
        </div>
        <span className="cctv-timecode">{formatTime(duration)}</span>
      </div>
    </div>
  );
}

export default CCTVPlayback;
