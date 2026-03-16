import AudioManager from './AudioManager';
import NotificationManager from './NotificationManager';
import { SessionType } from '@/types';

class AlarmService {
  // Configuration
  audioEnabled: boolean = true;
  audioFile: string = 'default';
  volume: number = 70;

  // State
  snoozeCount: number = 0;
  maxSnoozes: number = 3;

  // Dependencies
  private audioManager: AudioManager;
  private notificationManager: NotificationManager;
  private currentNotificationId: string | null = null;

  constructor(audioManager?: AudioManager, notificationManager?: NotificationManager) {
    this.audioManager = audioManager || new AudioManager();
    this.notificationManager = notificationManager || new NotificationManager();
  }

  /**
   * Play alarm sound and show notification
   */
  playAlarm(sessionType: SessionType): void {
    // Play audio if enabled
    if (this.audioEnabled) {
      this.playAudio();
    }

    // Determine next session type
    const nextSession = this.getNextSessionType(sessionType);

    // Show notification
    this.showNotification(sessionType, nextSession);
  }

  /**
   * Stop alarm sound
   */
  stopAlarm(): void {
    this.audioManager.stop();
  }

  /**
   * Show notification with session information
   */
  showNotification(completedSession: SessionType, nextSession: SessionType): void {
    const sessionNames: Record<SessionType, string> = {
      work: 'Work Session',
      shortBreak: 'Short Break',
      longBreak: 'Long Break',
    };

    const title = `${sessionNames[completedSession]} Complete!`;
    const body = `Next: ${sessionNames[nextSession]}`;

    this.currentNotificationId = this.notificationManager.show(title, body);
  }

  /**
   * Dismiss current notification
   */
  dismissNotification(): void {
    if (this.currentNotificationId) {
      this.notificationManager.dismiss(this.currentNotificationId);
      this.currentNotificationId = null;
    }
    this.stopAlarm();
  }

  /**
   * Snooze the alarm for 5 minutes
   * Returns false if snooze limit reached
   */
  snooze(): boolean {
    if (this.snoozeCount >= this.maxSnoozes) {
      console.warn('Snooze limit reached');
      return false;
    }

    this.snoozeCount++;
    this.dismissNotification();
    
    // Return true to indicate snooze was successful
    // The caller (TimerService) should restart the timer for 5 minutes
    return true;
  }

  /**
   * Reset snooze count (call when starting a new session)
   */
  resetSnoozeCount(): void {
    this.snoozeCount = 0;
  }

  /**
   * Set custom audio file
   */
  setAudioFile(filePath: string): boolean {
    if (!this.audioManager.isValidAudioFile(filePath)) {
      console.warn('Invalid audio file format');
      return false;
    }

    this.audioFile = filePath;
    return true;
  }

  /**
   * Set volume (0-100)
   */
  setVolume(volume: number): boolean {
    if (volume < 0 || volume > 100) {
      console.warn('Volume must be between 0 and 100');
      return false;
    }

    this.volume = volume;
    return true;
  }

  /**
   * Toggle audio on/off
   */
  toggleAudio(enabled: boolean): void {
    this.audioEnabled = enabled;
  }

  /**
   * Play the configured audio file
   */
  private playAudio(): void {
    try {
      const audioPath = this.audioFile === 'default' 
        ? '/assets/sounds/default-alarm.mp3' 
        : this.audioFile;

      this.audioManager.play(audioPath, this.volume);
    } catch (error) {
      console.error('Failed to play alarm audio:', error);
      // Continue with visual notification even if audio fails
    }
  }

  /**
   * Determine the next session type in the Pomodoro cycle
   */
  private getNextSessionType(currentSession: SessionType): SessionType {
    // This logic should match TimerService's transition logic
    if (currentSession === 'work') {
      // Simplified: alternate between short and long breaks
      // In a real implementation, this would track pomodoro count
      return 'shortBreak';
    } else {
      return 'work';
    }
  }
}

export default AlarmService;
