import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Song } from '@/types';

export type RepeatMode = 'off' | 'all' | 'one';

interface PlayerState {
  currentSong: Song | null;
  queue: Song[];
  queueIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  history: Song[];
  likedSongIds: string[];
  playSource: string;
}

const initialState: PlayerState = {
  currentSong: null,
  queue: [],
  queueIndex: 0,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.8,
  isMuted: false,
  isShuffle: false,
  repeatMode: 'off',
  history: [],
  likedSongIds: [],
  playSource: 'browse',
};

const playerSlice = createSlice({
  name: 'player',
  initialState,
  reducers: {
    playSong: (state, action: PayloadAction<{ song: Song; queue?: Song[]; source?: string }>) => {
      const { song, queue, source = 'browse' } = action.payload;
      if (queue) {
        state.queue = queue;
        state.queueIndex = queue.findIndex((s) => s._id === song._id);
      } else if (state.queue.length === 0) {
        state.queue = [song];
        state.queueIndex = 0;
      }
      state.currentSong = song;
      state.isPlaying = true;
      state.playSource = source;
      if (state.currentSong) {
        state.history = [state.currentSong, ...state.history].slice(0, 50);
      }
    },
    togglePlay: (state) => {
      if (state.currentSong) {
        state.isPlaying = !state.isPlaying;
      }
    },
    pause: (state) => {
      state.isPlaying = false;
    },
    resume: (state) => {
      if (state.currentSong) {
        state.isPlaying = true;
      }
    },
    setCurrentTime: (state, action: PayloadAction<number>) => {
      state.currentTime = action.payload;
    },
    setDuration: (state, action: PayloadAction<number>) => {
      state.duration = action.payload;
    },
    setVolume: (state, action: PayloadAction<number>) => {
      state.volume = action.payload;
      state.isMuted = action.payload === 0;
    },
    toggleMute: (state) => {
      state.isMuted = !state.isMuted;
    },
    nextSong: (state) => {
      if (state.queue.length === 0) return;
      if (state.isShuffle) {
        const randomIndex = Math.floor(Math.random() * state.queue.length);
        state.queueIndex = randomIndex;
      } else {
        state.queueIndex = (state.queueIndex + 1) % state.queue.length;
      }
      state.currentSong = state.queue[state.queueIndex];
      state.isPlaying = true;
      state.currentTime = 0;
      if (state.currentSong) {
        state.history = [state.currentSong, ...state.history].slice(0, 50);
      }
    },
    prevSong: (state) => {
      if (state.queue.length === 0) return;
      if (state.currentTime > 3) {
        state.currentTime = 0;
        return;
      }
      state.queueIndex =
        state.queueIndex === 0
          ? state.queue.length - 1
          : state.queueIndex - 1;
      state.currentSong = state.queue[state.queueIndex];
      state.isPlaying = true;
      state.currentTime = 0;
      if (state.currentSong) {
        state.history = [state.currentSong, ...state.history].slice(0, 50);
      }
    },
    toggleShuffle: (state) => {
      state.isShuffle = !state.isShuffle;
    },
    cycleRepeat: (state) => {
      const modes: RepeatMode[] = ['off', 'all', 'one'];
      const currentIdx = modes.indexOf(state.repeatMode);
      state.repeatMode = modes[(currentIdx + 1) % modes.length];
    },
    addToQueue: (state, action: PayloadAction<Song>) => {
      state.queue.push(action.payload);
    },
    removeFromQueue: (state, action: PayloadAction<number>) => {
      state.queue.splice(action.payload, 1);
      if (action.payload < state.queueIndex) {
        state.queueIndex -= 1;
      }
    },
    clearQueue: (state) => {
      state.queue = [];
      state.queueIndex = 0;
    },
    stop: (state) => {
      state.isPlaying = false;
      state.currentSong = null;
      state.currentTime = 0;
    },
  },
});

export const {
  playSong,
  togglePlay,
  pause,
  resume,
  setCurrentTime,
  setDuration,
  setVolume,
  toggleMute,
  nextSong,
  prevSong,
  toggleShuffle,
  cycleRepeat,
  addToQueue,
  removeFromQueue,
  clearQueue,
  stop,
} = playerSlice.actions;

export default playerSlice.reducer;
