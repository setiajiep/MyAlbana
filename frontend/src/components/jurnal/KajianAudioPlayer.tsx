import { useEffect, useRef, useState } from 'react';
import { Headphones, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/media';
import { formatAudioDuration } from '../../utils/audio';

export interface KajianTrack {
    id: number;
    title: string;
    subtitle: string;
    url: string;
    duration?: number | null;
}

interface KajianAudioPlayerProps {
    track: KajianTrack;
    isPlaying: boolean;
    onPlayStateChange: (playing: boolean) => void;
    onClose: () => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;
const SPEED_STORAGE_KEY = 'myalbana_audio_speed';

function getInitialSpeed(): number {
    try {
        const saved = Number(localStorage.getItem(SPEED_STORAGE_KEY));
        if (SPEED_OPTIONS.includes(saved as (typeof SPEED_OPTIONS)[number])) {
            return saved;
        }
    } catch { /* ignore storage errors */ }
    return 1;
}

export function KajianAudioPlayer({ track, isPlaying, onPlayStateChange, onClose }: KajianAudioPlayerProps) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(track.duration || 0);
    const [speed, setSpeed] = useState<number>(getInitialSpeed);
    const [error, setError] = useState<string | null>(null);
    const [buffering, setBuffering] = useState(true);
    const [prevTrackId, setPrevTrackId] = useState(track.id);

    if (prevTrackId !== track.id) {
        setPrevTrackId(track.id);
        setCurrentTime(0);
        setDuration(track.duration || 0);
        setError(null);
        setBuffering(true);
    }

    const resolvedUrl = resolveMediaUrl(track.url) || '';

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;
        el.playbackRate = speed;
        if ('preservesPitch' in el) {
            el.preservesPitch = true;
        }
    }, [speed, track.id]);

    useEffect(() => {
        const el = audioRef.current;
        if (!el || !resolvedUrl) return;
        if (isPlaying) {
            el.play().catch(() => {
                onPlayStateChange(false);
            });
        } else {
            el.pause();
        }
    }, [isPlaying, resolvedUrl, track.id, onPlayStateChange]);

    const handleTogglePlay = () => {
        const el = audioRef.current;
        if (!el) return;
        if (el.paused) {
            el.play().then(() => {
                setError(null);
                onPlayStateChange(true);
            }).catch(() => {
                setError('Gagal memutar rekaman. Coba ulangi beberapa saat lagi.');
                onPlayStateChange(false);
            });
        } else {
            el.pause();
            onPlayStateChange(false);
        }
    };

    const handleSeek = (value: number) => {
        const el = audioRef.current;
        if (!el) return;
        el.currentTime = value;
        setCurrentTime(value);
    };

    const handleSkip = (delta: number) => {
        const el = audioRef.current;
        if (!el) return;
        const maxTime = duration || el.duration || 0;
        const next = Math.max(0, Math.min(maxTime || Infinity, el.currentTime + delta));
        el.currentTime = next;
        setCurrentTime(next);
    };

    const handleSelectSpeed = (nextSpeed: number) => {
        setSpeed(nextSpeed);
        try {
            localStorage.setItem(SPEED_STORAGE_KEY, String(nextSpeed));
        } catch { /* ignore storage errors */ }
    };

    const effectiveDuration = duration || track.duration || 0;

    return (
        <div className="kajian-player-dock" role="region" aria-label="Pemutar rekaman kajian">
            <audio
                ref={audioRef}
                key={resolvedUrl}
                src={resolvedUrl}
                preload="metadata"
                onLoadedMetadata={(e) => {
                    const el = e.currentTarget;
                    if (Number.isFinite(el.duration) && el.duration > 0) {
                        setDuration(el.duration);
                    }
                    el.playbackRate = speed;
                    setBuffering(false);
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onWaiting={() => setBuffering(true)}
                onCanPlay={() => setBuffering(false)}
                onPlaying={() => {
                    setBuffering(false);
                    setError(null);
                    onPlayStateChange(true);
                }}
                onPause={() => onPlayStateChange(false)}
                onEnded={() => {
                    onPlayStateChange(false);
                    setCurrentTime(0);
                }}
                onError={() => {
                    setBuffering(false);
                    setError('Rekaman tidak dapat diputar.');
                    onPlayStateChange(false);
                }}
            />

            <div className="kajian-player-top">
                <div className="kajian-player-info">
                    <div className="kajian-player-icon" aria-hidden="true">
                        <Headphones size={18} />
                    </div>
                    <div className="kajian-player-text">
                        <div className="kajian-player-title">{track.title}</div>
                        <div className="kajian-player-subtitle">
                            {error ? error : buffering ? 'Memuat rekaman...' : track.subtitle}
                        </div>
                    </div>
                </div>

                <div className="kajian-player-actions">
                    <button
                        type="button"
                        className="kajian-ctrl-btn"
                        onClick={() => handleSkip(-15)}
                        aria-label="Mundur 15 detik"
                        title="Mundur 15 detik"
                    >
                        <RotateCcw size={16} />
                        <span className="kajian-skip-label">15</span>
                    </button>
                    <button
                        type="button"
                        className="kajian-play-btn"
                        onClick={handleTogglePlay}
                        aria-label={isPlaying ? 'Jeda rekaman' : 'Putar rekaman'}
                    >
                        {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: 2 }} />}
                    </button>
                    <button
                        type="button"
                        className="kajian-ctrl-btn"
                        onClick={() => handleSkip(15)}
                        aria-label="Maju 15 detik"
                        title="Maju 15 detik"
                    >
                        <RotateCw size={16} />
                        <span className="kajian-skip-label">15</span>
                    </button>
                    <button
                        type="button"
                        className="kajian-ctrl-btn"
                        onClick={onClose}
                        aria-label="Tutup pemutar"
                        title="Tutup pemutar"
                    >
                        <X size={18} />
                    </button>
                </div>
            </div>

            <div className="kajian-player-bottom">
                <div className="kajian-seek-row">
                    <span className="kajian-time">{formatAudioDuration(currentTime)}</span>
                    <input
                        type="range"
                        min={0}
                        max={effectiveDuration || 100}
                        step={1}
                        value={Math.min(currentTime, effectiveDuration || 100)}
                        onChange={(e) => handleSeek(Number(e.target.value))}
                        className="kajian-seek"
                        aria-label="Posisi rekaman"
                        disabled={!effectiveDuration}
                    />
                    <span className="kajian-time">{formatAudioDuration(effectiveDuration)}</span>
                </div>

                <div className="kajian-speed-row" role="group" aria-label="Kecepatan putar">
                    {SPEED_OPTIONS.map((opt) => (
                        <button
                            key={opt}
                            type="button"
                            className={`kajian-speed-pill${speed === opt ? ' active' : ''}`}
                            aria-pressed={speed === opt}
                            onClick={() => handleSelectSpeed(opt)}
                        >
                            {opt}×
                        </button>
                    ))}
                </div>
            </div>

            <style>{`
                .kajian-player-dock {
                    position: fixed;
                    left: 16px;
                    right: 16px;
                    bottom: 16px;
                    z-index: 90;
                    max-width: 820px;
                    margin: 0 auto;
                    padding: 12px 16px;
                    border-radius: 16px;
                    background: var(--surface);
                    border: 1px solid var(--border);
                    box-shadow: var(--shadow-lg);
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }
                @media (max-width: 1024px) {
                    .kajian-player-dock {
                        left: 10px;
                        right: 10px;
                        bottom: calc(var(--bottom-nav-height) + var(--safe-bottom) + 8px);
                        padding: 12px;
                    }
                }
                .kajian-player-top {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                }
                .kajian-player-info {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-width: 0;
                    flex: 1;
                }
                .kajian-player-icon {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    background: var(--primary-glow);
                    color: var(--primary);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }
                .kajian-player-text {
                    min-width: 0;
                }
                .kajian-player-title {
                    font-size: 13.5px;
                    font-weight: 700;
                    color: var(--text-primary);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .kajian-player-subtitle {
                    font-size: 12px;
                    color: var(--text-secondary);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .kajian-player-actions {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    flex-shrink: 0;
                }
                .kajian-ctrl-btn {
                    position: relative;
                    width: 40px;
                    height: 40px;
                    border-radius: 10px;
                    color: var(--text-secondary);
                    background: transparent;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    transition: background-color 0.15s ease, color 0.15s ease, transform 0.1s ease;
                }
                .kajian-ctrl-btn:hover {
                    background: var(--surface-hover);
                    color: var(--text-primary);
                }
                .kajian-ctrl-btn:focus-visible,
                .kajian-play-btn:focus-visible,
                .kajian-speed-pill:focus-visible {
                    outline: 2px solid var(--primary);
                    outline-offset: 2px;
                }
                .kajian-ctrl-btn:active,
                .kajian-play-btn:active,
                .kajian-speed-pill:active {
                    transform: scale(0.95);
                }
                .kajian-skip-label {
                    position: absolute;
                    font-size: 8px;
                    font-weight: 800;
                    bottom: 6px;
                    line-height: 1;
                }
                .kajian-play-btn {
                    width: 44px;
                    height: 44px;
                    border-radius: 999px;
                    background: var(--primary);
                    color: var(--ivory);
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    transition: background-color 0.15s ease, transform 0.1s ease;
                }
                .kajian-play-btn:hover {
                    background: var(--primary-light);
                }
                .kajian-player-bottom {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 10px;
                }
                .kajian-seek-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex: 1 1 220px;
                }
                .kajian-time {
                    font-size: 11.5px;
                    font-weight: 600;
                    color: var(--text-secondary);
                    font-variant-numeric: tabular-nums;
                    min-width: 38px;
                    text-align: center;
                }
                .kajian-seek {
                    flex: 1;
                    accent-color: var(--primary);
                    cursor: pointer;
                    height: 6px;
                }
                .kajian-seek:disabled {
                    opacity: 0.45;
                    cursor: not-allowed;
                }
                .kajian-speed-row {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    overflow-x: auto;
                }
                .kajian-speed-pill {
                    min-height: 30px;
                    padding: 0 8px;
                    border-radius: 8px;
                    border: 1px solid var(--border);
                    background: var(--surface-hover);
                    color: var(--text-secondary);
                    font-size: 11.5px;
                    font-weight: 700;
                    font-variant-numeric: tabular-nums;
                    cursor: pointer;
                    white-space: nowrap;
                    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.1s ease;
                }
                .kajian-speed-pill.active {
                    background: var(--primary-glow);
                    border-color: var(--primary);
                    color: var(--primary);
                }
            `}</style>
        </div>
    );
}
