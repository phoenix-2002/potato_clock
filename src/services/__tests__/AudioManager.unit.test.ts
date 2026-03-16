/**
 * @jest-environment jsdom
 */

import AudioManager from '../AudioManager';

/**
 * Unit Tests for AudioManager Error Handling
 * 
 * These tests validate error handling scenarios including file not found,
 * playback failures, and format validation.
 * 
 * **Validates: Requirements 4.2**
 */

describe('AudioManager Error Handling Unit Tests', () => {
  let audioManager: AudioManager;

  beforeEach(() => {
    audioManager = new AudioManager();
  });

  afterEach(() => {
    audioManager.stop();
    jest.restoreAllMocks();
  });

  describe('Playback Error Handling', () => {
    /**
     * Test playback failure handling
     * 
     * When audio playback fails, the manager should:
     * 1. Catch the error
     * 2. Log the error
     * 3. Not throw an exception
     * 
     * **Validates: Requirements 4.2**
     */
    it('should handle playback failure gracefully', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      // Mock Audio to throw error on play
      const mockAudio = {
        play: jest.fn().mockRejectedValue(new Error('Playback failed')),
        pause: jest.fn(),
        volume: 0,
        currentTime: 0,
      };
      global.Audio = jest.fn(() => mockAudio as any) as any;

      // Should not throw
      expect(() => {
        audioManager.play('/test.mp3', 50);
      }).not.toThrow();

      consoleErrorSpy.mockRestore();
    });

    it('should log error when playback fails', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const mockAudio = {
        play: jest.fn().mockRejectedValue(new Error('Audio format not supported')),
        pause: jest.fn(),
        volume: 0,
        currentTime: 0,
      };
      global.Audio = jest.fn(() => mockAudio as any) as any;

      audioManager.play('/test.mp3', 50);

      // Wait for promise rejection to be handled
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to play audio:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle Audio constructor error', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      // Mock Audio constructor to throw
      global.Audio = jest.fn(() => {
        throw new Error('Audio not supported');
      }) as any;

      // Should not throw
      expect(() => {
        audioManager.play('/test.mp3', 50);
      }).not.toThrow();

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error in AudioManager.play:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Stop Error Handling', () => {
    it('should handle stop error gracefully', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      // Create audio that throws on pause
      const mockAudio = {
        play: jest.fn().mockResolvedValue(undefined),
        pause: jest.fn(() => {
          throw new Error('Cannot pause');
        }),
        volume: 0,
        currentTime: 0,
      };
      global.Audio = jest.fn(() => mockAudio as any) as any;

      audioManager.play('/test.mp3', 50);

      // Should not throw
      expect(() => {
        audioManager.stop();
      }).not.toThrow();

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error stopping audio:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle stop when no audio is playing', () => {
      // Should not throw
      expect(() => {
        audioManager.stop();
      }).not.toThrow();
    });
  });

  describe('Audio Availability', () => {
    it('should detect when Audio is available', () => {
      global.Audio = jest.fn() as any;
      expect(audioManager.isAudioAvailable()).toBe(true);
    });

    it('should detect when Audio is not available', () => {
      const originalAudio = global.Audio;
      delete (global as any).Audio;

      const manager = new AudioManager();
      expect(manager.isAudioAvailable()).toBe(false);

      global.Audio = originalAudio;
    });
  });

  describe('Multiple Playback', () => {
    it('should stop previous audio when playing new audio', () => {
      const mockAudio1 = {
        play: jest.fn().mockResolvedValue(undefined),
        pause: jest.fn(),
        volume: 0,
        currentTime: 0,
      };

      const mockAudio2 = {
        play: jest.fn().mockResolvedValue(undefined),
        pause: jest.fn(),
        volume: 0,
        currentTime: 0,
      };

      let callCount = 0;
      global.Audio = jest.fn(() => {
        callCount++;
        return (callCount === 1 ? mockAudio1 : mockAudio2) as any;
      }) as any;

      // Play first audio
      audioManager.play('/test1.mp3', 50);

      // Play second audio
      audioManager.play('/test2.mp3', 50);

      // First audio should be stopped
      expect(mockAudio1.pause).toHaveBeenCalled();
      expect(mockAudio1.currentTime).toBe(0);
    });
  });

  describe('Volume Normalization', () => {
    it('should normalize volume from 0-100 to 0-1', () => {
      const mockAudio = {
        play: jest.fn().mockResolvedValue(undefined),
        pause: jest.fn(),
        volume: 0,
        currentTime: 0,
      };
      global.Audio = jest.fn(() => mockAudio as any) as any;

      audioManager.play('/test.mp3', 75);
      expect(mockAudio.volume).toBe(0.75);
    });

    it('should handle volume of 0', () => {
      const mockAudio = {
        play: jest.fn().mockResolvedValue(undefined),
        pause: jest.fn(),
        volume: 0,
        currentTime: 0,
      };
      global.Audio = jest.fn(() => mockAudio as any) as any;

      audioManager.play('/test.mp3', 0);
      expect(mockAudio.volume).toBe(0);
    });

    it('should handle volume of 100', () => {
      const mockAudio = {
        play: jest.fn().mockResolvedValue(undefined),
        pause: jest.fn(),
        volume: 0,
        currentTime: 0,
      };
      global.Audio = jest.fn(() => mockAudio as any) as any;

      audioManager.play('/test.mp3', 100);
      expect(mockAudio.volume).toBe(1);
    });
  });

  describe('File Path Validation', () => {
    it('should accept valid WAV file', () => {
      expect(audioManager.isValidAudioFile('alarm.wav')).toBe(true);
    });

    it('should accept valid MP3 file', () => {
      expect(audioManager.isValidAudioFile('alarm.mp3')).toBe(true);
    });

    it('should accept valid OGG file', () => {
      expect(audioManager.isValidAudioFile('alarm.ogg')).toBe(true);
    });

    it('should reject invalid file format', () => {
      expect(audioManager.isValidAudioFile('alarm.txt')).toBe(false);
    });

    it('should reject file without extension', () => {
      expect(audioManager.isValidAudioFile('alarm')).toBe(false);
    });

    it('should handle file paths with directories', () => {
      expect(audioManager.isValidAudioFile('/assets/sounds/alarm.mp3')).toBe(true);
      expect(audioManager.isValidAudioFile('/assets/sounds/alarm.txt')).toBe(false);
    });
  });

  describe('Supported Formats', () => {
    it('should return array of supported formats', () => {
      const formats = audioManager.getSupportedFormats();
      expect(Array.isArray(formats)).toBe(true);
      expect(formats.length).toBe(3);
    });

    it('should include wav, mp3, and ogg', () => {
      const formats = audioManager.getSupportedFormats();
      expect(formats).toContain('wav');
      expect(formats).toContain('mp3');
      expect(formats).toContain('ogg');
    });
  });
});
