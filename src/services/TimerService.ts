import { SessionType, TimerDurations } from '@/types';

type TimerCallback = (remainingTime: number) => void;
type CompleteCallback = (sessionType: SessionType) => void;

class TimerService {
  // State
  currentSession: SessionType = 'work';
  remainingTime: number = 25 * 60; // seconds
  isRunning: boolean = false;
  isPaused: boolean = false;

  // Configuration
  durations: TimerDurations = {
    work: 25,
    shortBreak: 5,
    longBreak: 15,
  };

  // Private
  private intervalId: NodeJS.Timeout | null = null;
  private tickCallbacks: TimerCallback[] = [];
  private completeCallbacks: CompleteCallback[] = [];
  private pomodoroCount: number = 0; // Track completed work sessions for break logic

  constructor() {
    this.remainingTime = this.durations.work * 60;
  }

  /**
   * Start the timer from configured duration
   */
  start(): void {
    if (this.isRunning) {
      return;
    }

    // Initialize remaining time from current session duration
    this.remainingTime = this.durations[this.currentSession] * 60;
    this.isRunning = true;
    this.isPaused = false;
    this.startCountdown();
  }

  /**
   * Pause the timer, preserving remaining time
   */
  pause(): void {
    if (!this.isRunning || this.isPaused) {
      return;
    }

    this.isPaused = true;
    this.stopCountdown();
  }

  /**
   * Resume the timer from paused state
   */
  resume(): void {
    if (!this.isPaused) {
      return;
    }

    this.isPaused = false;
    this.startCountdown();
  }

  /**
   * Reset the timer to configured duration and stop
   */
  reset(): void {
    this.stopCountdown();
    this.remainingTime = this.durations[this.currentSession] * 60;
    this.isRunning = false;
    this.isPaused = false;
    this.notifyTick();
  }

  /**
   * Skip to next session type immediately
   */
  skip(): void {
    this.stopCountdown();
    this.transitionToNextSession();
    this.isRunning = false;
    this.isPaused = false;
    this.remainingTime = this.durations[this.currentSession] * 60;
    this.notifyTick();
  }

  /**
   * Set duration for a specific session type
   */
  setDuration(sessionType: SessionType, minutes: number): boolean {
    // Validate duration ranges
    const ranges: Record<SessionType, { min: number; max: number }> = {
      work: { min: 1, max: 120 },
      shortBreak: { min: 1, max: 30 },
      longBreak: { min: 1, max: 60 },
    };

    const range = ranges[sessionType];
    if (minutes < range.min || minutes > range.max) {
      console.warn(
        `Invalid duration ${minutes} for ${sessionType}. Must be between ${range.min} and ${range.max}`
      );
      return false;
    }

    this.durations[sessionType] = minutes;

    // Update remaining time if we're currently on this session type and not running
    if (this.currentSession === sessionType && !this.isRunning) {
      this.remainingTime = minutes * 60;
      this.notifyTick();
    }

    return true;
  }

  /**
   * Register callback for tick events (every second)
   */
  onTick(callback: TimerCallback): void {
    this.tickCallbacks.push(callback);
  }

  /**
   * Register callback for completion events
   */
  onComplete(callback: CompleteCallback): void {
    this.completeCallbacks.push(callback);
  }

  /**
   * Get formatted time string (MM:SS)
   */
  getFormattedTime(): string {
    const minutes = Math.floor(this.remainingTime / 60);
    const seconds = this.remainingTime % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  /**
   * Get progress percentage (0-100)
   */
  getProgress(): number {
    const totalSeconds = this.durations[this.currentSession] * 60;
    const elapsedSeconds = totalSeconds - this.remainingTime;
    return Math.round((elapsedSeconds / totalSeconds) * 100);
  }

  /**
   * Start the countdown interval
   */
  private startCountdown(): void {
    if (this.intervalId) {
      return;
    }

    this.intervalId = setInterval(() => {
      if (this.remainingTime > 0) {
        this.remainingTime--;
        this.notifyTick();
      } else {
        this.handleCompletion();
      }
    }, 1000);
  }

  /**
   * Stop the countdown interval
   */
  private stopCountdown(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * Handle timer completion
   */
  private handleCompletion(): void {
    this.stopCountdown();
    const completedSession = this.currentSession;

    // Track work session completions for break logic
    if (completedSession === 'work') {
      this.pomodoroCount++;
    }

    // Notify completion
    this.notifyComplete(completedSession);

    // Transition to next session
    this.transitionToNextSession();

    // Reset state
    this.isRunning = false;
    this.isPaused = false;
    this.remainingTime = this.durations[this.currentSession] * 60;
    this.notifyTick();
  }

  /**
   * Transition to the next session type in the Pomodoro cycle
   */
  private transitionToNextSession(): void {
    if (this.currentSession === 'work') {
      // After work, take a break
      // Every 4 work sessions, take a long break
      if (this.pomodoroCount % 4 === 0) {
        this.currentSession = 'longBreak';
      } else {
        this.currentSession = 'shortBreak';
      }
    } else {
      // After any break, return to work
      this.currentSession = 'work';
    }
  }

  /**
   * Notify all tick callbacks
   */
  private notifyTick(): void {
    this.tickCallbacks.forEach((callback) => {
      try {
        callback(this.remainingTime);
      } catch (error) {
        console.error('Error in tick callback:', error);
      }
    });
  }

  /**
   * Notify all complete callbacks
   */
  private notifyComplete(sessionType: SessionType): void {
    this.completeCallbacks.forEach((callback) => {
      try {
        callback(sessionType);
      } catch (error) {
        console.error('Error in complete callback:', error);
      }
    });
  }

  /**
   * Clean up resources
   */
  destroy(): void {
    this.stopCountdown();
    this.tickCallbacks = [];
    this.completeCallbacks = [];
  }
}

export default TimerService;
