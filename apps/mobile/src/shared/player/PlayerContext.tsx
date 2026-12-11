import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioStatus,
} from 'expo-audio';
import type { Song } from '@regieart/types';

export interface PlayerState {
  currentSong: Song | null;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  isLoading: boolean;
}

export interface PlayerContextValue extends PlayerState {
  playSong: (song: Song, url: string) => Promise<void>;
  togglePlay: () => Promise<void>;
  seekTo: (positionMs: number) => Promise<void>;
  seekRelative: (deltaSeconds: number) => Promise<void>;
  stop: () => Promise<void>;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const playerRef = useRef<AudioPlayer | null>(null);
  const positionRef = useRef(0);
  const isPlayingRef = useRef(false);
  const [state, setState] = useState<PlayerState>({
    currentSong: null,
    isPlaying: false,
    positionMs: 0,
    durationMs: 0,
    isLoading: false,
  });

  useEffect(() => {
    setAudioModeAsync({
      shouldPlayInBackground: true,
      playsInSilentMode: true,
      interruptionMode: 'duckOthers',
    }).catch(() => {});
    return () => {
      playerRef.current?.remove();
      playerRef.current = null;
    };
  }, []);

  // expo-audio reports times in seconds; the context exposes milliseconds.
  const onPlaybackStatusUpdate = useCallback((status: AudioStatus) => {
    if (!status.isLoaded) return;
    const positionMs = Math.round(status.currentTime * 1000);
    const durationMs = Math.round(status.duration * 1000);
    positionRef.current = positionMs;
    isPlayingRef.current = status.playing;
    setState((prev) => ({
      ...prev,
      isPlaying: status.playing,
      positionMs,
      durationMs: durationMs || prev.durationMs,
      isLoading: status.isBuffering,
    }));
  }, []);

  const playSong = useCallback(
    async (song: Song, url: string) => {
      playerRef.current?.remove();
      playerRef.current = null;

      setState((prev) => ({
        ...prev,
        currentSong: song,
        isLoading: true,
        isPlaying: false,
        positionMs: 0,
      }));

      const player = createAudioPlayer({ uri: url }, { updateInterval: 500 });
      player.addListener('playbackStatusUpdate', onPlaybackStatusUpdate);
      playerRef.current = player;
      player.play();
    },
    [onPlaybackStatusUpdate],
  );

  const togglePlay = useCallback(async () => {
    const player = playerRef.current;
    if (!player) return;
    if (isPlayingRef.current) {
      player.pause();
    } else {
      player.play();
    }
  }, []);

  const seekTo = useCallback(async (ms: number) => {
    await playerRef.current?.seekTo(ms / 1000).catch(() => {});
  }, []);

  const seekRelative = useCallback(async (deltaSeconds: number) => {
    const newPos = Math.max(0, positionRef.current + deltaSeconds * 1000);
    await playerRef.current?.seekTo(newPos / 1000).catch(() => {});
  }, []);

  const stop = useCallback(async () => {
    playerRef.current?.pause();
    playerRef.current?.remove();
    playerRef.current = null;
    setState({
      currentSong: null,
      isPlaying: false,
      positionMs: 0,
      durationMs: 0,
      isLoading: false,
    });
  }, []);

  return (
    <PlayerContext.Provider
      value={{ ...state, playSong, togglePlay, seekTo, seekRelative, stop }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}
