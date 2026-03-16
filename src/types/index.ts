// Core type definitions for the Pomodoro Timer application

export type SessionType = 'work' | 'shortBreak' | 'longBreak';

export interface Task {
  id: string;
  description: string;
  completed: boolean;
  urgent: boolean;
  pomodoroCount: number;
  order: number;
  createdAt: Date;
  completedAt?: Date;
}

export interface SessionRecord {
  id: string;
  sessionType: SessionType;
  duration: number; // in minutes
  taskId: string | null;
  timestamp: Date;
}

export interface TimerDurations {
  work: number;
  shortBreak: number;
  longBreak: number;
}

export interface AlarmSettings {
  audioEnabled: boolean;
  audioFile: string;
  volume: number; // 0-100
}

export interface AppSettings {
  alarm: AlarmSettings;
  language: 'zh-CN' | 'en';
  theme: 'morandi';
  timerDurations: TimerDurations;
}

export interface TimerState {
  currentSession: SessionType;
  remainingTime: number; // in seconds
  isRunning: boolean;
  isPaused: boolean;
  durations: TimerDurations;
}

export interface TaskState {
  items: Task[];
  selectedTaskId: string | null;
}

export interface SessionState {
  records: SessionRecord[];
}

export interface UIState {
  currentView: 'timer' | 'tasks' | 'statistics' | 'settings';
  isMiniMode: boolean;
  miniModePosition: { x: number; y: number };
}

export interface AppState {
  timer: TimerState;
  tasks: TaskState;
  sessions: SessionState;
  ui: UIState;
  settings: AppSettings;
}

// Morandi Color Palette
export const MorandiPalette = {
  dustyPink: '#D4A5A5',
  sageGreen: '#A8B5A0',
  mutedBlue: '#9EADC8',
  warmBeige: '#C9B8A8',
  softGray: '#B8B8B8',
  background: '#F5F1ED',
  text: '#5A5A5A',
  textLight: '#8A8A8A',
} as const;
