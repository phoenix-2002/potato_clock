/**
 * @jest-environment jsdom
 */

import fc from 'fast-check';
import AudioManager from '../AudioManager';

/**
 * Property-Based Tests for AudioManager
 * 
 * These tests validate universal correctness properties for audio management.
 */

describe('AudioManager Property Tests', () => {
  let audioManager: AudioManager;

  beforeEach(() => {
    audioManager = new AudioManager();
  });

  afterEach(() => {
    audioManager.stop();
  });

  /**
   * Property 12: Audio Format Validation
   * 
   * For any file path, the alarm system should accept it as a custom audio file 
   * if and only if the file extension is one of: .wav, .mp3, or .ogg.
   * 
   * **Validates: Requirements 4.3**
   */
  it('Property 12: Audio Format Validation', () => {
    // Feature: pomodoro-timer, Property 12: Audio Format Validation

    // Generate various file paths with different extensions
    const validExtensions = ['wav', 'mp3', 'ogg'];
    const invalidExtensions = ['txt', 'pdf', 'jpg', 'png', 'mp4', 'avi', 'doc', 'exe'];

    // Arbitrary for file names
    const fileNameArb = fc.string({ minLength: 1, maxLength: 50 }).filter(s => !s.includes('.'));

    // Arbitrary for valid audio files
    const validAudioFileArb = fc.record({
      fileName: fileNameArb,
      extension: fc.constantFrom(...validExtensions),
    }).map(({ fileName, extension }) => `${fileName}.${extension}`);

    // Arbitrary for invalid audio files
    const invalidAudioFileArb = fc.record({
      fileName: fileNameArb,
      extension: fc.constantFrom(...invalidExtensions),
    }).map(({ fileName, extension }) => `${fileName}.${extension}`);

    // Test valid audio files
    fc.assert(
      fc.property(validAudioFileArb, (filePath) => {
        const result = audioManager.isValidAudioFile(filePath);
        expect(result).toBe(true);
      }),
      { numRuns: 100 }
    );

    // Test invalid audio files
    fc.assert(
      fc.property(invalidAudioFileArb, (filePath) => {
        const result = audioManager.isValidAudioFile(filePath);
        expect(result).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13: Volume Range Validation
   * 
   * For any volume value, setting the alarm volume should succeed if and only if 
   * the value is between 0 and 100 inclusive.
   * 
   * **Validates: Requirements 4.4**
   */
  it('Property 13: Volume Range Validation', () => {
    // Feature: pomodoro-timer, Property 13: Volume Range Validation

    // Generate volume values both inside and outside valid range
    const volumeArb = fc.integer({ min: -100, max: 200 });

    fc.assert(
      fc.property(volumeArb, (volume) => {
        const isValid = volume >= 0 && volume <= 100;

        // Mock Audio to avoid actual playback
        const mockAudio = {
          play: jest.fn().mockResolvedValue(undefined),
          pause: jest.fn(),
          volume: 0,
          currentTime: 0,
        };
        global.Audio = jest.fn(() => mockAudio as any) as any;

        // Try to play with the volume
        audioManager.play('/test.mp3', volume);

        if (isValid) {
          // Volume should be normalized to 0-1 range
          const expectedVolume = volume / 100;
          expect(mockAudio.volume).toBe(expectedVolume);
        } else {
          // Volume should be clamped to valid range
          const clampedVolume = Math.max(0, Math.min(100, volume)) / 100;
          expect(mockAudio.volume).toBe(clampedVolume);
        }
      }),
      { numRuns: 100 }
    );
  });

  describe('Edge Cases', () => {
    it('should handle empty file path', () => {
      expect(audioManager.isValidAudioFile('')).toBe(false);
    });

    it('should handle null file path', () => {
      expect(audioManager.isValidAudioFile(null as any)).toBe(false);
    });

    it('should handle undefined file path', () => {
      expect(audioManager.isValidAudioFile(undefined as any)).toBe(false);
    });

    it('should handle file path without extension', () => {
      expect(audioManager.isValidAudioFile('audiofile')).toBe(false);
    });

    it('should handle file path with multiple dots', () => {
      expect(audioManager.isValidAudioFile('my.audio.file.mp3')).toBe(true);
      expect(audioManager.isValidAudioFile('my.audio.file.txt')).toBe(false);
    });

    it('should handle uppercase extensions', () => {
      expect(audioManager.isValidAudioFile('audio.MP3')).toBe(true);
      expect(audioManager.isValidAudioFile('audio.WAV')).toBe(true);
      expect(audioManager.isValidAudioFile('audio.OGG')).toBe(true);
    });

    it('should handle mixed case extensions', () => {
      expect(audioManager.isValidAudioFile('audio.Mp3')).toBe(true);
      expect(audioManager.isValidAudioFile('audio.WaV')).toBe(true);
    });

    it('should return supported formats list', () => {
      const formats = audioManager.getSupportedFormats();
      expect(formats).toEqual(['wav', 'mp3', 'ogg']);
    });

    it('should not modify original supported formats array', () => {
      const formats1 = audioManager.getSupportedFormats();
      formats1.push('aac');
      
      const formats2 = audioManager.getSupportedFormats();
      expect(formats2).toEqual(['wav', 'mp3', 'ogg']);
    });
  });

  describe('Volume Clamping', () => {
    it('should clamp negative volume to 0', () => {
      const mockAudio = {
        play: jest.fn().mockResolvedValue(undefined),
        pause: jest.fn(),
        volume: 0,
        currentTime: 0,
      };
      global.Audio = jest.fn(() => mockAudio as any) as any;

      audioManager.play('/test.mp3', -50);
      expect(mockAudio.volume).toBe(0);
    });

    it('should clamp volume above 100 to 1', () => {
      const mockAudio = {
        play: jest.fn().mockResolvedValue(undefined),
        pause: jest.fn(),
        volume: 0,
        currentTime: 0,
      };
      global.Audio = jest.fn(() => mockAudio as any) as any;

      audioManager.play('/test.mp3', 150);
      expect(mockAudio.volume).toBe(1);
    });

    it('should accept volume at 0', () => {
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

    it('should accept volume at 100', () => {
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
});
