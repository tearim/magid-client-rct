import { useEffect, useRef } from 'react';

const clampVolume = (volume: number) => Math.max(0, Math.min(1, volume));

// Loops `src` as background music for as long as it stays the same; `volume` (0..1) follows without restarting it.
export function useAudio(src: string | undefined, volume: number): void {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!src) return;

    const audio = new Audio(src);
    audio.loop = true;
    audioRef.current = audio;
    // play() rejects where autoplay is blocked, returns nothing in older browsers, and may throw: music is never
    // worth an error.
    try {
      void Promise.resolve(audio.play()).catch(() => {});
    } catch { /* no music */ }

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [src]);

  // After the effect above, so a new track starts at the current volume.
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = clampVolume(volume);
  }, [src, volume]);
}
