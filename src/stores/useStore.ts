import { create } from 'zustand';
import { AppState, SessionType, Task, AppSettings } from '@/types';
import TimerService from '@/services/TimerService';
import TaskService from '@/services/TaskService';
import SessionService from '@/services/SessionService';
import AlarmService from '@/services/AlarmService';
import { storageService } from '@/services/StorageService';

// Create service instances
const timerService = new TimerService();
const taskService = new TaskService();
const sessionService = new SessionService();
const alarmService = new AlarmService();

interface StoreActions {
  // Timer actions
  startTimer: () => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: () => void;
  skipTimer: () => void;
  setTimerDuration: (sessionType: SessionType, minutes: number) => void;
  updateTimerTick: (remainingTime: number) => void;
  
  // Task actions
  createTask: (description: string) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskComplete: (id: string) => void;
  toggleTaskUrgent: (id: string) => void;
  reorderTasks: (taskIds: string[]) => void;
  selectTask: (id: string) => void;
  clearTaskSelection: () => void;
  
  // Session actions
  recordSession: (sessionType: SessionType, duration: number, taskId: string | null) => void;
  
  // UI actions
  setCurrentView: (view: 'timer' | 'tasks' | 'statistics' | 'settings') => void;
  toggleMiniMode: () => void;
  setMiniModePosition: (x: number, y: number) => void;
  
  // Settings actions
  updateSettings: (settings: Partial<AppSettings>) => void;
  setLanguage: (language: 'zh-CN' | 'en') => void;
  setAlarmVolume: (volume: number) => void;
  toggleAlarmAudio: (enabled: boolean) => void;
  setAlarmAudioFile: (filePath: string) => void;
}

type Store = AppState & StoreActions;

export const useStore = create<Store>((set, get) => {
  // Load initial settings
  const settings = storageService.getSettings();
  
  // Apply timer durations from settings
  timerService.setDuration('work', settings.timerDurations.work);
  timerService.setDuration('shortBreak', settings.timerDurations.shortBreak);
  timerService.setDuration('longBreak', settings.timerDurations.longBreak);
  
  // Apply alarm settings
  alarmService.toggleAudio(settings.alarm.audioEnabled);
  alarmService.setVolume(settings.alarm.volume);
  alarmService.setAudioFile(settings.alarm.audioFile);

  // Set up timer callbacks
  timerService.onTick((remainingTime) => {
    get().updateTimerTick(remainingTime);
  });

  timerService.onComplete((sessionType) => {
    // Play alarm
    alarmService.playAlarm(sessionType);
    
    // Record session if it was a work session
    if (sessionType === 'work') {
      const selectedTask = taskService.getSelectedTask();
      const duration = get().timer.durations.work;
      
      get().recordSession(sessionType, duration, selectedTask?.id || null);
      
      // Increment Pomodoro count for selected task
      if (selectedTask) {
        taskService.incrementPomodoroCount(selectedTask.id);
        set(() => ({
          tasks: {
            items: taskService.getTasks(),
            selectedTaskId: taskService.selectedTaskId,
          },
        }));
      }
    }
    
    // Reset snooze count for new session
    alarmService.resetSnoozeCount();
    
    // Update timer state
    set(state => ({
      timer: {
        ...state.timer,
        currentSession: timerService.currentSession,
        remainingTime: timerService.remainingTime,
        isRunning: timerService.isRunning,
        isPaused: timerService.isPaused,
      },
    }));
  });

  return {
    // Initial state
    timer: {
      currentSession: timerService.currentSession,
      remainingTime: timerService.remainingTime,
      isRunning: timerService.isRunning,
      isPaused: timerService.isPaused,
      durations: timerService.durations,
    },
    tasks: {
      items: taskService.getTasks(),
      selectedTaskId: taskService.selectedTaskId,
    },
    sessions: {
      records: sessionService.sessions,
    },
    ui: {
      currentView: 'timer',
      isMiniMode: false,
      miniModePosition: { x: 0, y: 0 },
    },
    settings,

    // Timer actions
    startTimer: () => {
      timerService.start();
      set(state => ({
        timer: {
          ...state.timer,
          isRunning: true,
          isPaused: false,
          remainingTime: timerService.remainingTime,
        },
      }));
    },

    pauseTimer: () => {
      timerService.pause();
      set(state => ({
        timer: {
          ...state.timer,
          isPaused: true,
        },
      }));
    },

    resumeTimer: () => {
      timerService.resume();
      set(state => ({
        timer: {
          ...state.timer,
          isPaused: false,
        },
      }));
    },

    resetTimer: () => {
      timerService.reset();
      set(state => ({
        timer: {
          ...state.timer,
          remainingTime: timerService.remainingTime,
          isRunning: false,
          isPaused: false,
        },
      }));
    },

    skipTimer: () => {
      timerService.skip();
      set(state => ({
        timer: {
          ...state.timer,
          currentSession: timerService.currentSession,
          remainingTime: timerService.remainingTime,
          isRunning: false,
          isPaused: false,
        },
      }));
    },

    setTimerDuration: (sessionType, minutes) => {
      timerService.setDuration(sessionType, minutes);
      set(state => ({
        timer: {
          ...state.timer,
          durations: { ...timerService.durations },
          remainingTime: timerService.remainingTime,
        },
      }));
      
      // Save to settings
      const currentSettings = get().settings;
      const updatedSettings = {
        ...currentSettings,
        timerDurations: {
          ...currentSettings.timerDurations,
          [sessionType]: minutes,
        },
      };
      storageService.saveSettings(updatedSettings);
      set({ settings: updatedSettings });
    },

    updateTimerTick: (remainingTime) => {
      set(state => ({
        timer: {
          ...state.timer,
          remainingTime,
        },
      }));
    },

    // Task actions
    createTask: (description) => {
      taskService.createTask(description);
      set(() => ({
        tasks: {
          items: taskService.getTasks(),
          selectedTaskId: taskService.selectedTaskId,
        },
      }));
    },

    updateTask: (id, updates) => {
      taskService.updateTask(id, updates);
      set(state => ({
        tasks: {
          ...state.tasks,
          items: taskService.getTasks(),
        },
      }));
    },

    deleteTask: (id) => {
      taskService.deleteTask(id);
      set(state => ({
        tasks: {
          ...state.tasks,
          items: taskService.getTasks(),
          selectedTaskId: taskService.selectedTaskId,
        },
      }));
    },

    toggleTaskComplete: (id) => {
      taskService.toggleComplete(id);
      set(state => ({
        tasks: {
          ...state.tasks,
          items: taskService.getTasks(),
        },
      }));
    },

    toggleTaskUrgent: (id) => {
      taskService.toggleUrgent(id);
      set(state => ({
        tasks: {
          ...state.tasks,
          items: taskService.getTasks(),
        },
      }));
    },

    reorderTasks: (taskIds) => {
      taskService.reorderTasks(taskIds);
      set(state => ({
        tasks: {
          ...state.tasks,
          items: taskService.getTasks(),
        },
      }));
    },

    selectTask: (id) => {
      taskService.selectTask(id);
      set(state => ({
        tasks: {
          ...state.tasks,
          selectedTaskId: id,
        },
      }));
    },

    clearTaskSelection: () => {
      taskService.clearSelection();
      set(state => ({
        tasks: {
          ...state.tasks,
          selectedTaskId: null,
        },
      }));
    },

    // Session actions
    recordSession: (sessionType, duration, taskId) => {
      sessionService.recordSession(sessionType, duration, taskId);
      set(state => ({
        sessions: {
          records: sessionService.sessions,
        },
      }));
    },

    // UI actions
    setCurrentView: (view) => {
      set(state => ({
        ui: {
          ...state.ui,
          currentView: view,
        },
      }));
    },

    toggleMiniMode: () => {
      set(() => ({
        ui: {
          currentView: 'timer',
          isMiniMode: true,
          miniModePosition: { x: 0, y: 0 },
        },
      }));
    },

    setMiniModePosition: (x, y) => {
      set(() => ({
        ui: {
          currentView: 'timer',
          isMiniMode: false,
          miniModePosition: { x, y },
        },
      }));
    },

    // Settings actions
    updateSettings: (updates) => {
      const currentSettings = get().settings;
      const updatedSettings = { ...currentSettings, ...updates };
      storageService.saveSettings(updatedSettings);
      set({ settings: updatedSettings });
    },

    setLanguage: (language) => {
      const currentSettings = get().settings;
      const updatedSettings = { ...currentSettings, language };
      storageService.saveSettings(updatedSettings);
      set({ settings: updatedSettings });
    },

    setAlarmVolume: (volume) => {
      alarmService.setVolume(volume);
      const currentSettings = get().settings;
      const updatedSettings = {
        ...currentSettings,
        alarm: { ...currentSettings.alarm, volume },
      };
      storageService.saveSettings(updatedSettings);
      set({ settings: updatedSettings });
    },

    toggleAlarmAudio: (enabled) => {
      alarmService.toggleAudio(enabled);
      const currentSettings = get().settings;
      const updatedSettings = {
        ...currentSettings,
        alarm: { ...currentSettings.alarm, audioEnabled: enabled },
      };
      storageService.saveSettings(updatedSettings);
      set({ settings: updatedSettings });
    },

    setAlarmAudioFile: (filePath) => {
      if (alarmService.setAudioFile(filePath)) {
        const currentSettings = get().settings;
        const updatedSettings = {
          ...currentSettings,
          alarm: { ...currentSettings.alarm, audioFile: filePath },
        };
        storageService.saveSettings(updatedSettings);
        set({ settings: updatedSettings });
      }
    },
  };
});

export default useStore;
