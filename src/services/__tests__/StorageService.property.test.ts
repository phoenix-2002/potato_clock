/**
 * @jest-environment node
 */

import fc from 'fast-check';
import StorageService from '../StorageService';
import { AppSettings } from '@/types';

/**
 * Property-Based Tests for StorageService
 * 
 * These tests validate universal correctness properties across all valid inputs
 * using fast-check for property-based testing.
 */

describe('StorageService Property Tests', () => {
  let storageService: StorageService;

  beforeEach(() => {
    // Create a fresh instance for each test
    storageService = new StorageService();
    // Clear any existing data
    storageService.clear();
  });

  afterEach(() => {
    // Clean up after each test
    storageService.clear();
  });

  /**
   * Property 2: Settings Persistence Round-Trip
   * 
   * For any valid timer duration configuration, after saving the settings and 
   * simulating an application restart, the loaded settings should match the 
   * saved settings exactly.
   * 
   * **Validates: Requirements 1.5**
   */
  it('Property 2: Settings Persistence Round-Trip', () => {
    // Feature: pomodoro-timer, Property 2: Settings Persistence Round-Trip

    // Define arbitraries for valid settings values
    const audioEnabledArb = fc.boolean();
    const audioFileArb = fc.oneof(
      fc.constant('default'),
      fc.string({ minLength: 1, maxLength: 100 })
    );
    const volumeArb = fc.integer({ min: 0, max: 100 });
    const languageArb = fc.oneof(
      fc.constant('zh-CN' as const),
      fc.constant('en' as const)
    );
    const themeArb = fc.constant('morandi' as const);
    
    // Timer duration arbitraries with valid ranges per Requirement 1.2, 1.3, 1.4
    const workDurationArb = fc.integer({ min: 1, max: 120 });
    const shortBreakDurationArb = fc.integer({ min: 1, max: 30 });
    const longBreakDurationArb = fc.integer({ min: 1, max: 60 });

    // Combine into a settings arbitrary
    const settingsArb = fc.record({
      alarm: fc.record({
        audioEnabled: audioEnabledArb,
        audioFile: audioFileArb,
        volume: volumeArb,
      }),
      language: languageArb,
      theme: themeArb,
      timerDurations: fc.record({
        work: workDurationArb,
        shortBreak: shortBreakDurationArb,
        longBreak: longBreakDurationArb,
      }),
    });

    fc.assert(
      fc.property(settingsArb, (settings: AppSettings) => {
        // Save the settings
        storageService.saveSettings(settings);

        // Simulate application restart by creating a new StorageService instance
        // that reads from the same storage location
        const newStorageService = new StorageService();

        // Load the settings
        const loadedSettings = newStorageService.getSettings();

        // Verify exact match for all settings including timer durations
        expect(loadedSettings).toEqual(settings);
        expect(loadedSettings.alarm.audioEnabled).toBe(settings.alarm.audioEnabled);
        expect(loadedSettings.alarm.audioFile).toBe(settings.alarm.audioFile);
        expect(loadedSettings.alarm.volume).toBe(settings.alarm.volume);
        expect(loadedSettings.language).toBe(settings.language);
        expect(loadedSettings.theme).toBe(settings.theme);
        expect(loadedSettings.timerDurations.work).toBe(settings.timerDurations.work);
        expect(loadedSettings.timerDurations.shortBreak).toBe(settings.timerDurations.shortBreak);
        expect(loadedSettings.timerDurations.longBreak).toBe(settings.timerDurations.longBreak);

        // Clean up the new instance
        newStorageService.clear();
      }),
      { numRuns: 100 }
    );
  });
});
