/**
 * @jest-environment jsdom
 */

import fc from 'fast-check';
import AlarmService from '../AlarmService';
import AudioManager from '../AudioManager';
import NotificationManager from '../NotificationManager';
import { SessionType } from '@/types';

/**
 * Property-Based Tests for AlarmService
 * 
 * These tests validate universal correctness properties for alarm behavior.
 */

describe('AlarmService Property Tests', () => {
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
      show: jest.fn().mockReturnValue('notification-id'),
      dismiss: jest.fn(),
      dismissAll: jest.fn(),
      isUbuntuNotificationSupported: jest.fn().mockReturnValue(true),
      respectSystemSettings: jest.fn(),
    } as any;

    alarmService = new AlarmService(mockAudioManager, mockNotificationManager);
  });

  afterEach(() => {
    alarmService.stopAlarm();
  });

  /**
   * Property 14: Audio Disable Prevents Playback
   * 
   * For any alarm trigger event, when audio is disabled, the audio playback 
   * function should not be invoked.
   * 
   * **Validates: Requirements 4.5**
   */
  it('Property 14: Audio Disable Prevents Playback', () => {
    // Feature: pomodoro-timer, Property 14: Audio Disable Prevents Playback

    const sessionTypeArb = fc.constantFrom<SessionType>('work', 'shortBreak', 'longBreak');

    fc.assert(
      fc.property(sessionTypeArb, (sessionType) => {
        // Reset mocks
        mockAudioManager.play.mockClear();
        mockNotificationManager.show.mockClear();

        // Disable audio
        alarmService.toggleAudio(false);

        // Play alarm
        alarmService.playAlarm(sessionType);

        // Verify audio was NOT played
        expect(mockAudioManager.play).not.toHaveBeenCalled();

        // Verify notification was still shown
        expect(mockNotificationManager.show).toHaveBeenCalled();
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Property 17: Snooze Timer Reset
   * 
   * For any alarm notification, activating snooze should dismiss the notification 
   * and restart the timer with exactly 5 minutes (300 seconds) remaining.
   * 
   * Note: This property tests the snooze behavior. The timer restart is handled 
   * by the caller (TimerService).
   * 
   * **Validates: Requirements 6.2**
   */
  it('Property 17: Snooze Timer Reset', () => {
    // Feature: pomodoro-timer, Property 17: Snooze Timer Reset

    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), (initialSnoozeCount) => {
        // Reset service
        alarmService.resetSnoozeCount();
        
        // Set initial snooze count
        for (let i = 0; i < initialSnoozeCount; i++) {
          alarmService.snooze();
        }

        // Reset mocks
        mockNotificationManager.dismiss.mockClear();

        // Snooze
        const result = alarmService.snooze();

        if (initialSnoozeCount < 3) {
          // Should succeed
          expect(result).toBe(true);
          expect(mockNotificationManager.dismiss).toHaveBeenCalled();
        } else {
          // Should fail (limit reached)
          expect(result).toBe(false);
        }
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Property 18: Snooze Limit Enforcement
   * 
   * For any session, the snooze action should be available for the first 3 
   * activations and should be blocked on the 4th and subsequent attempts within 
   * the same session.
   * 
   * **Validates: Requirements 6.3, 6.4**
   */
  it('Property 18: Snooze Limit Enforcement', () => {
    // Feature: pomodoro-timer, Property 18: Snooze Limit Enforcement

    fc.assert(
      fc.property(fc.integer({ min: 1, max: 10 }), (snoozeAttempts) => {
        // Reset snooze count for new session
        alarmService.resetSnoozeCount();

        let successCount = 0;
        let failCount = 0;

        // Attempt to snooze multiple times
        for (let i = 0; i < snoozeAttempts; i++) {
          const result = alarmService.snooze();
          if (result) {
            successCount++;
          } else {
            failCount++;
          }
        }

        // First 3 attempts should succeed
        expect(successCount).toBe(Math.min(3, snoozeAttempts));

        // Attempts beyond 3 should fail
        if (snoozeAttempts > 3) {
          expect(failCount).toBe(snoozeAttempts - 3);
        } else {
          expect(failCount).toBe(0);
        }
      }),
      { numRuns: 100 }
    );
  });

  describe('Audio Configuration', () => {
    it('should accept valid audio file formats', () => {
      const validFormats = ['wav', 'mp3', 'ogg'];
      
      validFormats.forEach(format => {
        const result = alarmService.setAudioFile(`alarm.${format}`);
        expect(result).toBe(true);
        expect(alarmService.audioFile).toBe(`alarm.${format}`);
      });
    });

    it('should reject invalid audio file formats', () => {
      mockAudioManager.isValidAudioFile.mockReturnValue(false);
      
      const result = alarmService.setAudioFile('alarm.txt');
      expect(result).toBe(false);
      expect(alarmService.audioFile).not.toBe('alarm.txt');
    });

    it('should accept volume in valid range (0-100)', () => {
      const validVolumes = [0, 25, 50, 75, 100];
      
      validVolumes.forEach(volume => {
        const result = alarmService.setVolume(volume);
        expect(result).toBe(true);
        expect(alarmService.volume).toBe(volume);
      });
    });

    it('should reject volume below 0', () => {
      const initialVolume = alarmService.volume;
      const result = alarmService.setVolume(-10);
      expect(result).toBe(false);
      expect(alarmService.volume).toBe(initialVolume);
    });

    it('should reject volume above 100', () => {
      const initialVolume = alarmService.volume;
      const result = alarmService.setVolume(150);
      expect(result).toBe(false);
      expect(alarmService.volume).toBe(initialVolume);
    });
  });

  describe('Alarm Behavior', () => {
    it('should play audio when enabled', () => {
      alarmService.toggleAudio(true);
      alarmService.playAlarm('work');
      
      expect(mockAudioManager.play).toHaveBeenCalled();
    });

    it('should not play audio when disabled', () => {
      alarmService.toggleAudio(false);
      alarmService.playAlarm('work');
      
      expect(mockAudioManager.play).not.toHaveBeenCalled();
    });

    it('should always show notification regardless of audio setting', () => {
      // With audio enabled
      alarmService.toggleAudio(true);
      alarmService.playAlarm('work');
      expect(mockNotificationManager.show).toHaveBeenCalled();

      mockNotificationManager.show.mockClear();

      // With audio disabled
      alarmService.toggleAudio(false);
      alarmService.playAlarm('shortBreak');
      expect(mockNotificationManager.show).toHaveBeenCalled();
    });

    it('should stop audio when stopping alarm', () => {
      alarmService.stopAlarm();
      expect(mockAudioManager.stop).toHaveBeenCalled();
    });

    it('should dismiss notification when dismissing alarm', () => {
      alarmService.playAlarm('work');
      alarmService.dismissNotification();
      
      expect(mockNotificationManager.dismiss).toHaveBeenCalled();
    });
  });

  describe('Snooze Behavior', () => {
    it('should reset snooze count', () => {
      // Use up all snoozes
      alarmService.snooze();
      alarmService.snooze();
      alarmService.snooze();
      
      expect(alarmService.snooze()).toBe(false);

      // Reset
      alarmService.resetSnoozeCount();

      // Should be able to snooze again
      expect(alarmService.snooze()).toBe(true);
    });

    it('should track snooze count correctly', () => {
      expect(alarmService.snoozeCount).toBe(0);

      alarmService.snooze();
      expect(alarmService.snoozeCount).toBe(1);

      alarmService.snooze();
      expect(alarmService.snoozeCount).toBe(2);

      alarmService.snooze();
      expect(alarmService.snoozeCount).toBe(3);

      // Fourth attempt should not increment
      alarmService.snooze();
      expect(alarmService.snoozeCount).toBe(3);
    });

    it('should dismiss notification on successful snooze', () => {
      mockNotificationManager.dismiss.mockClear();
      
      const result = alarmService.snooze();
      
      expect(result).toBe(true);
      expect(mockNotificationManager.dismiss).toHaveBeenCalled();
    });

    it('should not dismiss notification when snooze limit reached', () => {
      // Use up all snoozes
      alarmService.snooze();
      alarmService.snooze();
      alarmService.snooze();

      mockNotificationManager.dismiss.mockClear();
      
      const result = alarmService.snooze();
      
      expect(result).toBe(false);
      expect(mockNotificationManager.dismiss).not.toHaveBeenCalled();
    });
  });

  describe('Notification Content', () => {
    it('should include session type in notification title', () => {
      alarmService.playAlarm('work');
      
      expect(mockNotificationManager.show).toHaveBeenCalledWith(
        expect.stringContaining('Work Session'),
        expect.any(String)
      );
    });

    it('should include next session in notification body', () => {
      alarmService.playAlarm('work');
      
      expect(mockNotificationManager.show).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('Next:')
      );
    });
  });
});
