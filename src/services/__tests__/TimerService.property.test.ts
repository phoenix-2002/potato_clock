/**
 * @jest-environment node
 */

import fc from 'fast-check';
import TimerService from '../TimerService';
import { SessionType } from '@/types';

/**
 * Property-Based Tests for TimerService
 * 
 * These tests validate universal correctness properties across all valid inputs
 * using fast-check for property-based testing.
 */

describe('TimerService Property Tests', () => {
  let timerService: TimerService;

  beforeEach(() => {
    // Create a fresh instance for each test
    timerService = new TimerService();
  });

  afterEach(() => {
    // Clean up any running timers
    timerService.destroy();
  });

  /**
   * Property 1: Duration Range Validation
   * 
   * For any session type (work, short break, long break) and any duration value, 
   * setting the duration should succeed if and only if the value is within the 
   * valid range for that session type (work: 1-120 minutes, short break: 1-30 
   * minutes, long break: 1-60 minutes).
   * 
   * **Validates: Requirements 1.2, 1.3, 1.4**
   */
  it('Property 1: Duration Range Validation', () => {
    // Feature: pomodoro-timer, Property 1: Duration Range Validation

    // Define valid ranges for each session type
    const ranges: Record<SessionType, { min: number; max: number }> = {
      work: { min: 1, max: 120 },
      shortBreak: { min: 1, max: 30 },
      longBreak: { min: 1, max: 60 },
    };

    // Test all session types with various duration values
    const sessionTypeArb = fc.oneof(
      fc.constant('work' as const),
      fc.constant('shortBreak' as const),
      fc.constant('longBreak' as const)
    );

    // Generate durations both inside and outside valid ranges
    const durationArb = fc.integer({ min: -10, max: 200 });

    fc.assert(
      fc.property(sessionTypeArb, durationArb, (sessionType, duration) => {
        const timer = new TimerService();
        const range = ranges[sessionType];
        const shouldSucceed = duration >= range.min && duration <= range.max;

        const result = timer.setDuration(sessionType, duration);

        // Verify result matches expected success/failure
        expect(result).toBe(shouldSucceed);

        // If successful, verify the duration was actually set
        if (shouldSucceed) {
          expect(timer.durations[sessionType]).toBe(duration);
        } else {
          // If failed, duration should remain unchanged
          const defaultDurations = { work: 25, shortBreak: 5, longBreak: 15 };
          expect(timer.durations[sessionType]).toBe(defaultDurations[sessionType]);
        }

        timer.destroy();
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Property 6: Timer Start Initialization
   * 
   * For any configured session duration, starting the timer should set the 
   * remaining time to exactly that duration in seconds.
   * 
   * **Validates: Requirements 3.1**
   */
  it('Property 6: Timer Start Initialization', () => {
    // Feature: pomodoro-timer, Property 6: Timer Start Initialization

    // Create a combined arbitrary that generates session type and valid duration together
    const sessionAndDurationArb = fc.oneof(
      fc.record({
        sessionType: fc.constant('work' as const),
        duration: fc.integer({ min: 1, max: 120 }),
      }),
      fc.record({
        sessionType: fc.constant('shortBreak' as const),
        duration: fc.integer({ min: 1, max: 30 }),
      }),
      fc.record({
        sessionType: fc.constant('longBreak' as const),
        duration: fc.integer({ min: 1, max: 60 }),
      })
    );

    fc.assert(
      fc.property(sessionAndDurationArb, ({ sessionType, duration }) => {
        const timer = new TimerService();
        
        // Set the duration for the current session type
        timer.currentSession = sessionType;
        timer.setDuration(sessionType, duration);
        
        // Start the timer
        timer.start();
        
        // Verify remaining time is set to duration in seconds
        expect(timer.remainingTime).toBe(duration * 60);
        expect(timer.isRunning).toBe(true);
        expect(timer.isPaused).toBe(false);

        timer.destroy();
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7: Pause Preserves Time
   * 
   * For any running timer, pausing should stop the countdown such that the 
   * remaining time does not change while paused.
   * 
   * **Validates: Requirements 3.2**
   */
  it('Property 7: Pause Preserves Time', async () => {
    // Feature: pomodoro-timer, Property 7: Pause Preserves Time

    const durationArb = fc.integer({ min: 1, max: 120 });

    await fc.assert(
      fc.asyncProperty(durationArb, async (duration) => {
        const timer = new TimerService();
        
        // Set duration and start timer
        timer.setDuration('work', duration);
        timer.start();
        
        // Wait a bit for countdown to progress
        await new Promise(resolve => setTimeout(resolve, 50));
        
        // Pause the timer
        timer.pause();
        const timeAtPause = timer.remainingTime;
        
        // Verify timer is paused
        expect(timer.isPaused).toBe(true);
        expect(timer.isRunning).toBe(true); // Still "running" but paused
        
        // Wait and verify time doesn't change
        await new Promise(resolve => setTimeout(resolve, 100));
        
        expect(timer.remainingTime).toBe(timeAtPause);

        timer.destroy();
      }),
      { numRuns: 100 }
    );
  }, 30000);

  /**
   * Property 8: Pause-Resume Round-Trip
   * 
   * For any timer state, the sequence start → run → pause → resume should 
   * result in the countdown continuing from the exact time when pause was initiated.
   * 
   * **Validates: Requirements 3.3**
   */
  it('Property 8: Pause-Resume Round-Trip', async () => {
    // Feature: pomodoro-timer, Property 8: Pause-Resume Round-Trip

    const durationArb = fc.integer({ min: 2, max: 120 });

    await fc.assert(
      fc.asyncProperty(durationArb, async (duration) => {
        const timer = new TimerService();
        
        // Start timer
        timer.setDuration('work', duration);
        timer.start();
        
        // Let it run briefly
        await new Promise(resolve => setTimeout(resolve, 50));
        
        // Pause and record time
        timer.pause();
        const timeAtPause = timer.remainingTime;
        
        // Wait while paused (verify time doesn't change)
        await new Promise(resolve => setTimeout(resolve, 50));
        
        // Verify time is still preserved while paused
        expect(timer.remainingTime).toBe(timeAtPause);
        
        // Resume
        timer.resume();
        
        // Verify state after resume
        expect(timer.isPaused).toBe(false);
        expect(timer.isRunning).toBe(true);
        
        // The time should be approximately the same (might have ticked once)
        // Allow for one tick difference due to timing
        expect(Math.abs(timer.remainingTime - timeAtPause)).toBeLessThanOrEqual(1);
        
        // Wait for at least one tick and verify countdown continues
        await new Promise(resolve => setTimeout(resolve, 1050));
        
        // Time should have decreased from pause point (at least 1 second)
        expect(timer.remainingTime).toBeLessThan(timeAtPause);

        timer.destroy();
      }),
      { numRuns: 100 }
    );
  }, 150000);

  /**
   * Property 9: Reset Restores Initial State
   * 
   * For any timer in any state (running, paused, or completed), resetting should 
   * restore the remaining time to the configured duration and set the timer to 
   * stopped state.
   * 
   * **Validates: Requirements 3.4**
   */
  it('Property 9: Reset Restores Initial State', async () => {
    // Feature: pomodoro-timer, Property 9: Reset Restores Initial State

    // Create a combined arbitrary for session type, duration, and state
    const testCaseArb = fc.oneof(
      fc.record({
        sessionType: fc.constant('work' as const),
        duration: fc.integer({ min: 1, max: 120 }),
        state: fc.oneof(
          fc.constant('not_started' as const),
          fc.constant('running' as const),
          fc.constant('paused' as const)
        ),
      }),
      fc.record({
        sessionType: fc.constant('shortBreak' as const),
        duration: fc.integer({ min: 1, max: 30 }),
        state: fc.oneof(
          fc.constant('not_started' as const),
          fc.constant('running' as const),
          fc.constant('paused' as const)
        ),
      }),
      fc.record({
        sessionType: fc.constant('longBreak' as const),
        duration: fc.integer({ min: 1, max: 60 }),
        state: fc.oneof(
          fc.constant('not_started' as const),
          fc.constant('running' as const),
          fc.constant('paused' as const)
        ),
      })
    );

    await fc.assert(
      fc.asyncProperty(testCaseArb, async ({ sessionType, duration, state }) => {
        const timer = new TimerService();
        
        // Set up the timer
        timer.currentSession = sessionType;
        timer.setDuration(sessionType, duration);
        
        // Put timer in the specified state
        if (state === 'running') {
          timer.start();
          await new Promise(resolve => setTimeout(resolve, 50));
        } else if (state === 'paused') {
          timer.start();
          await new Promise(resolve => setTimeout(resolve, 50));
          timer.pause();
        }
        // 'not_started' requires no action
        
        // Reset the timer
        timer.reset();
        
        // Verify timer is restored to initial state
        expect(timer.remainingTime).toBe(duration * 60);
        expect(timer.isRunning).toBe(false);
        expect(timer.isPaused).toBe(false);

        timer.destroy();
      }),
      { numRuns: 100 }
    );
  }, 30000);

  /**
   * Property 10: Skip Transitions Session Type
   * 
   * For any current session type, skipping should immediately transition to the 
   * next session type in the Pomodoro cycle (work → short break → work → ... → long break).
   * 
   * **Validates: Requirements 3.5**
   */
  it('Property 10: Skip Transitions Session Type', () => {
    // Feature: pomodoro-timer, Property 10: Skip Transitions Session Type

    // Test the Pomodoro cycle transitions
    // The cycle is: work → break (short or long based on count) → work → ...
    // Every 4th work session leads to a long break

    const pomodoroCountArb = fc.integer({ min: 0, max: 20 });

    fc.assert(
      fc.property(pomodoroCountArb, (initialPomodoroCount) => {
        const timer = new TimerService();
        
        // Set up initial pomodoro count by simulating completions
        // We need to access the private pomodoroCount, so we'll simulate the cycle
        
        // Simulate the cycle based on initial count
        for (let i = 0; i < initialPomodoroCount; i++) {
          timer.currentSession = 'work';
          timer.skip(); // This will transition and increment count
          timer.skip(); // Back to work
        }
        
        // Now test skip from work session
        timer.currentSession = 'work';
        timer.skip();
        const afterSkip = timer.currentSession;
        
        // After work, should transition to a break (short or long)
        expect(afterSkip === 'shortBreak' || afterSkip === 'longBreak').toBe(true);
        
        // Test skip from break back to work
        timer.skip();
        expect(timer.currentSession).toBe('work');
        
        // Verify timer is stopped after skip
        expect(timer.isRunning).toBe(false);
        expect(timer.isPaused).toBe(false);

        timer.destroy();
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Property 3: Time Format Display
   *
   * For any remaining time value in seconds, the formatted display string should
   * match the MM:SS pattern where MM is zero-padded minutes and SS is zero-padded seconds.
   *
   * **Validates: Requirements 2.1**
   */
  it('Property 3: Time Format Display', () => {
    // Feature: pomodoro-timer, Property 3: Time Format Display

    // Generate random time values in seconds (0 to 2 hours)
    const timeInSecondsArb = fc.integer({ min: 0, max: 7200 });

    fc.assert(
      fc.property(timeInSecondsArb, (timeInSeconds) => {
        const timer = new TimerService();

        // Set the remaining time directly
        timer.remainingTime = timeInSeconds;

        // Get formatted time
        const formatted = timer.getFormattedTime();

        // Calculate expected format
        const expectedMinutes = Math.floor(timeInSeconds / 60);
        const expectedSeconds = timeInSeconds % 60;
        const expectedFormat = `${String(expectedMinutes).padStart(2, '0')}:${String(expectedSeconds).padStart(2, '0')}`;

        // Verify format matches MM:SS pattern
        expect(formatted).toBe(expectedFormat);

        // Verify pattern structure (2+ digits : 2 digits)
        expect(formatted).toMatch(/^\d{2,}:\d{2}$/);

        timer.destroy();
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Property 4: Countdown Decrement
   *
   * For any running timer, after one second elapses, the remaining time should
   * decrease by exactly one second.
   *
   * **Validates: Requirements 2.2**
   */
  it('Property 4: Countdown Decrement', async () => {
    // Feature: pomodoro-timer, Property 4: Countdown Decrement

    const durationArb = fc.integer({ min: 2, max: 120 });

    await fc.assert(
      fc.asyncProperty(durationArb, async (duration) => {
        const timer = new TimerService();

        // Set duration and start timer
        timer.setDuration('work', duration);
        timer.start();

        const initialTime = timer.remainingTime;

        // Wait for just over one second
        await new Promise(resolve => setTimeout(resolve, 1050));

        const timeAfterOneTick = timer.remainingTime;

        // Verify time decreased by exactly 1 second
        expect(initialTime - timeAfterOneTick).toBe(1);

        timer.destroy();
      }),
      { numRuns: 100 }
    );
  }, 150000);

  /**
   * Property 5: Progress Calculation
   *
   * For any timer with a configured duration and elapsed time, the progress
   * percentage should equal (elapsed / total) × 100, rounded to appropriate precision.
   *
   * **Validates: Requirements 2.3**
   */
  it('Property 5: Progress Calculation', () => {
    // Feature: pomodoro-timer, Property 5: Progress Calculation

    // Create a combined arbitrary for session type, duration, and elapsed time
    const testCaseArb = fc.oneof(
      fc.record({
        sessionType: fc.constant('work' as const),
        duration: fc.integer({ min: 1, max: 120 }),
      }),
      fc.record({
        sessionType: fc.constant('shortBreak' as const),
        duration: fc.integer({ min: 1, max: 30 }),
      }),
      fc.record({
        sessionType: fc.constant('longBreak' as const),
        duration: fc.integer({ min: 1, max: 60 }),
      })
    ).chain(({ sessionType, duration }) => {
      const totalSeconds = duration * 60;
      return fc.record({
        sessionType: fc.constant(sessionType),
        duration: fc.constant(duration),
        elapsedSeconds: fc.integer({ min: 0, max: totalSeconds }),
      });
    });

    fc.assert(
      fc.property(testCaseArb, ({ sessionType, duration, elapsedSeconds }) => {
        const timer = new TimerService();

        // Set up timer with specific session and duration
        timer.currentSession = sessionType;
        timer.setDuration(sessionType, duration);

        // Set remaining time to simulate elapsed time
        const totalSeconds = duration * 60;
        timer.remainingTime = totalSeconds - elapsedSeconds;

        // Get progress
        const progress = timer.getProgress();

        // Calculate expected progress
        const expectedProgress = Math.round((elapsedSeconds / totalSeconds) * 100);

        // Verify progress calculation
        expect(progress).toBe(expectedProgress);

        // Verify progress is in valid range [0, 100]
        expect(progress).toBeGreaterThanOrEqual(0);
        expect(progress).toBeLessThanOrEqual(100);

        timer.destroy();
      }),
      { numRuns: 100 }
    );
  });
});
