/**
 * @jest-environment node
 */

import TimerService from '../TimerService';

/**
 * Unit Tests for TimerService Edge Cases
 * 
 * These tests validate specific examples, edge cases, and boundary values.
 * 
 * **Validates: Requirements 1.1, 1.2, 1.3, 1.4**
 */

describe('TimerService Unit Tests', () => {
  let timerService: TimerService;

  beforeEach(() => {
    timerService = new TimerService();
  });

  afterEach(() => {
    timerService.destroy();
  });

  describe('Default Durations', () => {
    /**
     * Test default timer durations (25/5/15 minutes)
     * 
     * **Validates: Requirements 1.1**
     */
    it('should initialize with default durations', () => {
      expect(timerService.durations.work).toBe(25);
      expect(timerService.durations.shortBreak).toBe(5);
      expect(timerService.durations.longBreak).toBe(15);
    });

    it('should initialize remaining time to work duration', () => {
      expect(timerService.remainingTime).toBe(25 * 60);
    });

    it('should initialize in stopped state', () => {
      expect(timerService.isRunning).toBe(false);
      expect(timerService.isPaused).toBe(false);
    });

    it('should initialize with work session', () => {
      expect(timerService.currentSession).toBe('work');
    });
  });

  describe('Boundary Values', () => {
    /**
     * Test boundary values (1 minute, 120 minutes)
     * 
     * **Validates: Requirements 1.2, 1.3, 1.4**
     */
    it('should accept minimum work duration (1 minute)', () => {
      const result = timerService.setDuration('work', 1);
      expect(result).toBe(true);
      expect(timerService.durations.work).toBe(1);
    });

    it('should accept maximum work duration (120 minutes)', () => {
      const result = timerService.setDuration('work', 120);
      expect(result).toBe(true);
      expect(timerService.durations.work).toBe(120);
    });

    it('should reject work duration below minimum (0 minutes)', () => {
      const result = timerService.setDuration('work', 0);
      expect(result).toBe(false);
      expect(timerService.durations.work).toBe(25); // Should remain default
    });

    it('should reject work duration above maximum (121 minutes)', () => {
      const result = timerService.setDuration('work', 121);
      expect(result).toBe(false);
      expect(timerService.durations.work).toBe(25); // Should remain default
    });

    it('should accept minimum short break duration (1 minute)', () => {
      const result = timerService.setDuration('shortBreak', 1);
      expect(result).toBe(true);
      expect(timerService.durations.shortBreak).toBe(1);
    });

    it('should accept maximum short break duration (30 minutes)', () => {
      const result = timerService.setDuration('shortBreak', 30);
      expect(result).toBe(true);
      expect(timerService.durations.shortBreak).toBe(30);
    });

    it('should reject short break duration above maximum (31 minutes)', () => {
      const result = timerService.setDuration('shortBreak', 31);
      expect(result).toBe(false);
      expect(timerService.durations.shortBreak).toBe(5); // Should remain default
    });

    it('should accept minimum long break duration (1 minute)', () => {
      const result = timerService.setDuration('longBreak', 1);
      expect(result).toBe(true);
      expect(timerService.durations.longBreak).toBe(1);
    });

    it('should accept maximum long break duration (60 minutes)', () => {
      const result = timerService.setDuration('longBreak', 60);
      expect(result).toBe(true);
      expect(timerService.durations.longBreak).toBe(60);
    });

    it('should reject long break duration above maximum (61 minutes)', () => {
      const result = timerService.setDuration('longBreak', 61);
      expect(result).toBe(false);
      expect(timerService.durations.longBreak).toBe(15); // Should remain default
    });
  });

  describe('Timer Completion', () => {
    /**
     * Test timer completion at zero
     * 
     * **Validates: Requirements 3.1**
     */
    it('should trigger completion callback when timer reaches zero', (done) => {
      timerService.setDuration('work', 1); // 1 minute
      timerService.remainingTime = 1; // Set to 1 second for quick test

      timerService.onComplete((sessionType) => {
        expect(sessionType).toBe('work');
        expect(timerService.isRunning).toBe(false);
        done();
      });

      timerService.start();
    }, 3000);

    it('should transition to next session after completion', (done) => {
      timerService.setDuration('work', 1);
      timerService.remainingTime = 1;

      timerService.onComplete((sessionType) => {
        expect(sessionType).toBe('work');
        // After work, should transition to short break
        expect(timerService.currentSession).toBe('shortBreak');
        done();
      });

      timerService.start();
    }, 3000);

    it('should reset remaining time to new session duration after completion', (done) => {
      timerService.setDuration('work', 1);
      timerService.setDuration('shortBreak', 5);
      timerService.remainingTime = 1;

      timerService.onComplete(() => {
        // Should be set to short break duration
        expect(timerService.remainingTime).toBe(5 * 60);
        done();
      });

      timerService.start();
    }, 3000);
  });

  describe('Pomodoro Cycle', () => {
    it('should transition from work to short break', () => {
      timerService.currentSession = 'work';
      timerService.skip();
      expect(timerService.currentSession).toBe('shortBreak');
    });

    it('should transition from short break to work', () => {
      timerService.currentSession = 'shortBreak';
      timerService.skip();
      expect(timerService.currentSession).toBe('work');
    });

    it('should transition from long break to work', () => {
      timerService.currentSession = 'longBreak';
      timerService.skip();
      expect(timerService.currentSession).toBe('work');
    });

    it('should transition to long break after 4 work sessions', (done) => {
      let completionCount = 0;

      timerService.onComplete(() => {
        completionCount++;
        
        if (completionCount === 4) {
          // After 4th work session, should be long break
          expect(timerService.currentSession).toBe('longBreak');
          done();
        } else if (completionCount < 4) {
          // After 1st, 2nd, 3rd work sessions, should be short break
          expect(timerService.currentSession).toBe('shortBreak');
          // Skip break to go back to work
          timerService.skip();
          // Start next work session
          timerService.remainingTime = 1;
          timerService.start();
        }
      });

      // Start first work session
      timerService.remainingTime = 1;
      timerService.start();
    }, 10000);
  });

  describe('Callback Management', () => {
    it('should call all registered tick callbacks', (done) => {
      let callback1Called = false;
      let callback2Called = false;

      timerService.onTick(() => {
        callback1Called = true;
      });

      timerService.onTick(() => {
        callback2Called = true;
        if (callback1Called && callback2Called) {
          done();
        }
      });

      timerService.setDuration('work', 1);
      timerService.start();
    }, 2000);

    it('should call all registered complete callbacks', (done) => {
      let callback1Called = false;
      let callback2Called = false;

      timerService.onComplete(() => {
        callback1Called = true;
      });

      timerService.onComplete(() => {
        callback2Called = true;
        if (callback1Called && callback2Called) {
          done();
        }
      });

      timerService.remainingTime = 1;
      timerService.start();
    }, 3000);

    it('should handle errors in callbacks gracefully', (done) => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      timerService.onTick(() => {
        throw new Error('Callback error');
      });

      timerService.onTick(() => {
        // This callback should still be called despite the error in the first one
        expect(consoleErrorSpy).toHaveBeenCalled();
        consoleErrorSpy.mockRestore();
        done();
      });

      timerService.start();
    }, 2000);
  });

  describe('Time Formatting', () => {
    it('should format zero time correctly', () => {
      timerService.remainingTime = 0;
      expect(timerService.getFormattedTime()).toBe('00:00');
    });

    it('should format single digit minutes and seconds with leading zeros', () => {
      timerService.remainingTime = 5 * 60 + 3; // 5:03
      expect(timerService.getFormattedTime()).toBe('05:03');
    });

    it('should format double digit minutes and seconds', () => {
      timerService.remainingTime = 25 * 60 + 30; // 25:30
      expect(timerService.getFormattedTime()).toBe('25:30');
    });

    it('should format hours correctly (over 60 minutes)', () => {
      timerService.remainingTime = 90 * 60 + 15; // 90:15
      expect(timerService.getFormattedTime()).toBe('90:15');
    });
  });

  describe('Progress Calculation', () => {
    it('should return 0% progress at start', () => {
      timerService.setDuration('work', 25);
      timerService.remainingTime = 25 * 60;
      expect(timerService.getProgress()).toBe(0);
    });

    it('should return 50% progress at halfway', () => {
      timerService.setDuration('work', 20);
      timerService.remainingTime = 10 * 60;
      expect(timerService.getProgress()).toBe(50);
    });

    it('should return 100% progress at completion', () => {
      timerService.setDuration('work', 25);
      timerService.remainingTime = 0;
      expect(timerService.getProgress()).toBe(100);
    });
  });

  describe('State Management', () => {
    it('should not start if already running', () => {
      timerService.start();
      const remainingTime = timerService.remainingTime;
      
      timerService.start(); // Try to start again
      
      expect(timerService.remainingTime).toBe(remainingTime);
    });

    it('should not pause if not running', () => {
      timerService.pause();
      expect(timerService.isPaused).toBe(false);
    });

    it('should not pause if already paused', () => {
      timerService.start();
      timerService.pause();
      
      const isPaused = timerService.isPaused;
      timerService.pause(); // Try to pause again
      
      expect(timerService.isPaused).toBe(isPaused);
    });

    it('should not resume if not paused', () => {
      timerService.resume();
      expect(timerService.isRunning).toBe(false);
    });

    it('should update remaining time when setting duration on stopped timer', () => {
      timerService.currentSession = 'work';
      timerService.setDuration('work', 30);
      expect(timerService.remainingTime).toBe(30 * 60);
    });

    it('should not update remaining time when setting duration on running timer', () => {
      timerService.start();
      const remainingTime = timerService.remainingTime;
      
      timerService.setDuration('work', 30);
      
      expect(timerService.remainingTime).toBe(remainingTime);
    });
  });

  describe('Cleanup', () => {
    it('should stop countdown on destroy', (done) => {
      timerService.start();
      const remainingTime = timerService.remainingTime;
      
      timerService.destroy();
      
      setTimeout(() => {
        // Time should not have changed after destroy
        expect(timerService.remainingTime).toBe(remainingTime);
        done();
      }, 1500);
    });

    it('should clear callbacks on destroy', () => {
      let callbackCalled = false;
      
      timerService.onTick(() => {
        callbackCalled = true;
      });
      
      timerService.destroy();
      timerService.start();
      
      setTimeout(() => {
        expect(callbackCalled).toBe(false);
      }, 1500);
    });
  });
});
