/**
 * @jest-environment jsdom
 */

import AlarmService from '../AlarmService';
import AudioManager from '../AudioManager';
import NotificationManager from '../NotificationManager';

/**
 * Unit Tests for AlarmService Integration
 * 
 * These tests validate the integration between AlarmService, AudioManager,
 * and NotificationManager.
 * 
 * **Validates: Requirements 4.1, 6.1, 6.2**
 */

describe('AlarmService Integration Unit Tests', () => {
  let alarmService: AlarmService;
  let mockAudioManager: jest.Mocked<AudioManager>;
  let mockNotificationManager: jest.Mocked<NotificationManager>;

  beforeEach(() => {
    // Create mock managers
    mockAudioManager = {
      play: jest.fn(),
      stop: jest.fn(),
      isValidAudioFile: jest.fn().mockReturnValue(true),
      getSupportedFormats: jest.fn().mockReturnValue(['wav', 'mp3', 'ogg']),
      isAudioAvailable: jest.fn().mockReturnValue(true),
    } as any;

    mockNotificationManager = {
      show: jest.fn().mockReturnValue('notification-id-123'),
      dismiss: jest.fn(),
      dismissAll: jest.fn(),
      isUbuntuNotificationSupported: jest.fn().mockReturnValue(true),
      respectSystemSettings: jest.fn(),
    } as any;

    alarmService = new AlarmService(mockAudioManager, mockNotificationManager);
  });

  afterEach(() => {
    alarmService.stopAlarm();
    jest.clearAllMocks();
  });

  describe('Alarm Trigger on Timer Completion', () => {
    /**
     * Test alarm trigger on timer completion
     * 
     * When a timer completes, the alarm should:
     * 1. Play audio (if enabled)
     * 2. Show notification with session information
     * 
     * **Validates: Requirements 4.1, 5.1**
     */
    it('should trigger alarm with audio and notification on timer completion', () => {
      alarmService.audioEnabled = true;
      alarmService.playAlarm('work');

      // Verify audio was played
      expect(mockAudioManager.play).toHaveBeenCalledWith(
        expect.any(String),
        alarmService.volume
      );

      // Verify notification was shown
      expect(mockNotificationManager.show).toHaveBeenCalledWith(
        expect.stringContaining('Work Session'),
        expect.stringContaining('Next:')
      );
    });

    it('should use default audio file when not customized', () => {
      alarmService.audioFile = 'default';
      alarmService.playAlarm('work');

      expect(mockAudioManager.play).toHaveBeenCalledWith(
        '/assets/sounds/default-alarm.mp3',
        expect.any(Number)
      );
    });

    it('should use custom audio file when set', () => {
      alarmService.setAudioFile('/custom/alarm.wav');
      alarmService.playAlarm('work');

      expect(mockAudioManager.play).toHaveBeenCalledWith(
        '/custom/alarm.wav',
        expect.any(Number)
      );
    });

    it('should use configured volume', () => {
      alarmService.setVolume(85);
      alarmService.playAlarm('work');

      expect(mockAudioManager.play).toHaveBeenCalledWith(
        expect.any(String),
        85
      );
    });

    it('should handle audio playback errors gracefully', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockAudioManager.play.mockImplementation(() => {
        throw new Error('Audio playback failed');
      });

      // Should not throw
      expect(() => {
        alarmService.playAlarm('work');
      }).not.toThrow();

      // Notification should still be shown
      expect(mockNotificationManager.show).toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Snooze Count Reset Between Sessions', () => {
    /**
     * Test snooze count reset between sessions
     * 
     * When starting a new session, the snooze count should be reset to 0,
     * allowing the user to snooze again up to 3 times.
     * 
     * **Validates: Requirements 6.1, 6.2**
     */
    it('should reset snooze count when starting new session', () => {
      // Use up snoozes in first session
      expect(alarmService.snooze()).toBe(true);
      expect(alarmService.snooze()).toBe(true);
      expect(alarmService.snooze()).toBe(true);
      expect(alarmService.snooze()).toBe(false); // Limit reached

      // Start new session (reset snooze count)
      alarmService.resetSnoozeCount();

      // Should be able to snooze again
      expect(alarmService.snooze()).toBe(true);
      expect(alarmService.snooze()).toBe(true);
      expect(alarmService.snooze()).toBe(true);
      expect(alarmService.snooze()).toBe(false); // Limit reached again
    });

    it('should track snooze count independently per session', () => {
      // Session 1
      alarmService.snooze();
      expect(alarmService.snoozeCount).toBe(1);

      alarmService.resetSnoozeCount();
      expect(alarmService.snoozeCount).toBe(0);

      // Session 2
      alarmService.snooze();
      alarmService.snooze();
      expect(alarmService.snoozeCount).toBe(2);

      alarmService.resetSnoozeCount();
      expect(alarmService.snoozeCount).toBe(0);
    });
  });

  describe('Session Type Transitions', () => {
    it('should show correct next session after work', () => {
      alarmService.playAlarm('work');

      expect(mockNotificationManager.show).toHaveBeenCalledWith(
        'Work Session Complete!',
        expect.stringContaining('Short Break')
      );
    });

    it('should show correct next session after short break', () => {
      alarmService.playAlarm('shortBreak');

      expect(mockNotificationManager.show).toHaveBeenCalledWith(
        'Short Break Complete!',
        'Next: Work Session'
      );
    });

    it('should show correct next session after long break', () => {
      alarmService.playAlarm('longBreak');

      expect(mockNotificationManager.show).toHaveBeenCalledWith(
        'Long Break Complete!',
        'Next: Work Session'
      );
    });
  });

  describe('Notification Management', () => {
    it('should store notification ID', () => {
      mockNotificationManager.show.mockReturnValue('test-notification-id');
      
      alarmService.playAlarm('work');

      // Dismiss should use the stored ID
      alarmService.dismissNotification();
      
      expect(mockNotificationManager.dismiss).toHaveBeenCalledWith('test-notification-id');
    });

    it('should stop audio when dismissing notification', () => {
      alarmService.playAlarm('work');
      alarmService.dismissNotification();

      expect(mockAudioManager.stop).toHaveBeenCalled();
    });

    it('should clear notification ID after dismissal', () => {
      alarmService.playAlarm('work');
      alarmService.dismissNotification();

      // Dismissing again should not cause errors
      expect(() => {
        alarmService.dismissNotification();
      }).not.toThrow();
    });
  });

  describe('Audio Toggle', () => {
    it('should enable audio when toggled on', () => {
      alarmService.toggleAudio(true);
      expect(alarmService.audioEnabled).toBe(true);

      alarmService.playAlarm('work');
      expect(mockAudioManager.play).toHaveBeenCalled();
    });

    it('should disable audio when toggled off', () => {
      alarmService.toggleAudio(false);
      expect(alarmService.audioEnabled).toBe(false);

      alarmService.playAlarm('work');
      expect(mockAudioManager.play).not.toHaveBeenCalled();
    });

    it('should persist audio enabled state', () => {
      alarmService.toggleAudio(false);
      
      // Play multiple alarms
      alarmService.playAlarm('work');
      alarmService.playAlarm('shortBreak');
      alarmService.playAlarm('longBreak');

      // Audio should never be played
      expect(mockAudioManager.play).not.toHaveBeenCalled();
    });
  });

  describe('Volume Configuration', () => {
    it('should accept valid volume values', () => {
      expect(alarmService.setVolume(0)).toBe(true);
      expect(alarmService.setVolume(50)).toBe(true);
      expect(alarmService.setVolume(100)).toBe(true);
    });

    it('should reject invalid volume values', () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      expect(alarmService.setVolume(-1)).toBe(false);
      expect(alarmService.setVolume(101)).toBe(false);

      expect(consoleWarnSpy).toHaveBeenCalledWith('Volume must be between 0 and 100');

      consoleWarnSpy.mockRestore();
    });

    it('should not change volume on invalid input', () => {
      const initialVolume = alarmService.volume;
      
      alarmService.setVolume(-10);
      expect(alarmService.volume).toBe(initialVolume);

      alarmService.setVolume(150);
      expect(alarmService.volume).toBe(initialVolume);
    });
  });

  describe('Audio File Configuration', () => {
    it('should accept valid audio file', () => {
      const result = alarmService.setAudioFile('/sounds/custom.mp3');
      expect(result).toBe(true);
      expect(alarmService.audioFile).toBe('/sounds/custom.mp3');
    });

    it('should reject invalid audio file', () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      mockAudioManager.isValidAudioFile.mockReturnValue(false);
      
      const result = alarmService.setAudioFile('/sounds/invalid.txt');
      expect(result).toBe(false);

      expect(consoleWarnSpy).toHaveBeenCalledWith('Invalid audio file format');

      consoleWarnSpy.mockRestore();
    });

    it('should not change audio file on invalid input', () => {
      const initialFile = alarmService.audioFile;
      
      mockAudioManager.isValidAudioFile.mockReturnValue(false);
      alarmService.setAudioFile('/invalid.txt');
      
      expect(alarmService.audioFile).toBe(initialFile);
    });
  });

  describe('Default Values', () => {
    it('should initialize with audio enabled', () => {
      expect(alarmService.audioEnabled).toBe(true);
    });

    it('should initialize with default audio file', () => {
      expect(alarmService.audioFile).toBe('default');
    });

    it('should initialize with default volume (70)', () => {
      expect(alarmService.volume).toBe(70);
    });

    it('should initialize with zero snooze count', () => {
      expect(alarmService.snoozeCount).toBe(0);
    });

    it('should initialize with max snoozes of 3', () => {
      expect(alarmService.maxSnoozes).toBe(3);
    });
  });

  describe('Snooze Warning', () => {
    it('should log warning when snooze limit reached', () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Use up all snoozes
      alarmService.snooze();
      alarmService.snooze();
      alarmService.snooze();

      consoleWarnSpy.mockClear();

      // Try to snooze again
      alarmService.snooze();

      expect(consoleWarnSpy).toHaveBeenCalledWith('Snooze limit reached');

      consoleWarnSpy.mockRestore();
    });
  });
});
