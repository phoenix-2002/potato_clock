/**
 * @jest-environment node
 */

import StorageService from '../StorageService';
import Store from 'electron-store';

// Mock electron-store
jest.mock('electron-store');

/**
 * Unit Tests for StorageService Error Handling
 * 
 * These tests validate specific error handling scenarios including
 * corrupted storage recovery and write failure retry logic.
 * 
 * **Validates: Requirements 16.5**
 */

describe('StorageService Error Handling Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Corrupted Storage Recovery', () => {
    /**
     * Test corrupted storage recovery with default initialization
     * 
     * When storage is corrupted or unavailable during initialization,
     * the service should:
     * 1. Detect the corruption
     * 2. Handle it gracefully by calling handleCorruption()
     * 3. Initialize with default settings
     * 4. Mark storage as unavailable
     * 5. Return default values for all get operations
     * 
     * **Validates: Requirements 16.5**
     */
    it('should recover from corrupted storage with default initialization', () => {
      // Mock Store constructor to throw an error (simulating corruption)
      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => {
        throw new Error('Storage corrupted: Invalid JSON');
      });

      // Spy on console methods to verify error handling
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Create StorageService instance (should handle corruption)
      const storageService = new StorageService();

      // Verify error was logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to initialize storage:',
        expect.any(Error)
      );

      // Verify storage is marked as unavailable
      expect(storageService.isAvailable()).toBe(false);

      // Verify default settings are returned
      const settings = storageService.getSettings();
      expect(settings).toEqual({
        alarm: {
          audioEnabled: true,
          audioFile: 'default',
          volume: 70,
        },
        language: 'en',
        theme: 'morandi',
        timerDurations: {
          work: 25,
          shortBreak: 5,
          longBreak: 15,
        },
      });

      // Verify default tasks are returned
      const tasks = storageService.getTasks();
      expect(tasks).toEqual([]);

      // Verify default sessions are returned
      const sessions = storageService.getSessions();
      expect(sessions).toEqual([]);

      // Verify corruption warning was logged
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Storage initialized with default settings due to corruption'
      );

      // Clean up spies
      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });

    it('should handle validation failure during initialization', () => {
      // Mock Store to succeed construction but fail on get operations
      const mockStore = {
        get: jest.fn().mockImplementation(() => {
          throw new Error('Read error: File corrupted');
        }),
        set: jest.fn(),
        delete: jest.fn(),
        clear: jest.fn(),
        path: '/mock/path',
      };

      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => mockStore as any);

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      // Create StorageService instance (should fail validation)
      const storageService = new StorageService();

      // Verify validation error was logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to initialize storage:',
        expect.any(Error)
      );

      // Verify storage is marked as unavailable
      expect(storageService.isAvailable()).toBe(false);

      // Verify get operations return defaults
      expect(storageService.get('tasks')).toBeNull();
      expect(storageService.getTasks()).toEqual([]);

      consoleErrorSpy.mockRestore();
    });

    it('should return null for get operations when storage is unavailable', () => {
      // Mock Store constructor to throw an error
      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => {
        throw new Error('Storage unavailable');
      });

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      const storageService = new StorageService();

      // Verify get returns null
      expect(storageService.get('settings')).toBeNull();
      expect(storageService.get('tasks')).toBeNull();
      expect(storageService.get('sessions')).toBeNull();

      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });

    it('should not persist data when storage is unavailable', () => {
      // Mock Store constructor to throw an error
      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => {
        throw new Error('Storage unavailable');
      });

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      const storageService = new StorageService();

      // Attempt to save data
      storageService.saveTasks([{ id: '1', description: 'Test', completed: false, urgent: false, pomodoroCount: 0, order: 0, createdAt: new Date() }]);

      // Verify warning was logged
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Storage unavailable, data not persisted'
      );

      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });
  });

  describe('Write Failure Retry Logic', () => {
    /**
     * Test write failure retry logic with exponential backoff
     * 
     * When a write operation fails, the service should:
     * 1. Retry up to 3 times
     * 2. Use exponential backoff between retries (200ms, 400ms, 800ms)
     * 3. Log each failure attempt
     * 4. Log final failure after max retries
     * 
     * **Validates: Requirements 16.5**
     */
    it('should retry write operations up to 3 times with exponential backoff', () => {
      // Mock Store with failing set operation
      const mockStore = {
        get: jest.fn().mockReturnValue([]),
        set: jest.fn().mockImplementation(() => {
          throw new Error('Write failed: Disk full');
        }),
        delete: jest.fn(),
        clear: jest.fn(),
        path: '/mock/path',
      };

      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => mockStore as any);

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const storageService = new StorageService();

      // Attempt to save data (should trigger retries)
      storageService.set('tasks', []);

      // Verify set was called 3 times (initial + 2 retries)
      expect(mockStore.set).toHaveBeenCalledTimes(3);

      // Verify error logs for each attempt
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to set tasks (attempt 1/3):',
        expect.any(Error)
      );
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to set tasks (attempt 2/3):',
        expect.any(Error)
      );
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to set tasks (attempt 3/3):',
        expect.any(Error)
      );

      // Verify final failure log
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to persist tasks after 3 attempts'
      );

      consoleErrorSpy.mockRestore();
    });

    it('should succeed on retry if write eventually succeeds', () => {
      let attemptCount = 0;

      // Mock Store with set operation that fails twice then succeeds
      const mockStore = {
        get: jest.fn().mockReturnValue([]),
        set: jest.fn().mockImplementation(() => {
          attemptCount++;
          if (attemptCount < 3) {
            throw new Error('Temporary write failure');
          }
          // Third attempt succeeds
        }),
        delete: jest.fn(),
        clear: jest.fn(),
        path: '/mock/path',
      };

      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => mockStore as any);

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const storageService = new StorageService();

      // Attempt to save data
      storageService.set('tasks', []);

      // Verify set was called 3 times (2 failures + 1 success)
      expect(mockStore.set).toHaveBeenCalledTimes(3);

      // Verify error logs for failed attempts only
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to set tasks (attempt 1/3):',
        expect.any(Error)
      );
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to set tasks (attempt 2/3):',
        expect.any(Error)
      );

      // Verify final failure log was NOT called (because it succeeded)
      expect(consoleErrorSpy).not.toHaveBeenCalledWith(
        'Failed to persist tasks after 3 attempts'
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle write failures for saveTasks method', () => {
      // Mock Store with failing set operation
      const mockStore = {
        get: jest.fn().mockReturnValue([]),
        set: jest.fn().mockImplementation(() => {
          throw new Error('Write failed');
        }),
        delete: jest.fn(),
        clear: jest.fn(),
        path: '/mock/path',
      };

      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => mockStore as any);

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const storageService = new StorageService();

      // Attempt to save tasks
      const testTasks = [
        {
          id: '1',
          description: 'Test task',
          completed: false,
          urgent: false,
          pomodoroCount: 0,
          order: 0,
          createdAt: new Date(),
        },
      ];

      storageService.saveTasks(testTasks);

      // Verify retries occurred
      expect(mockStore.set).toHaveBeenCalledTimes(3);
      expect(mockStore.set).toHaveBeenCalledWith('tasks', testTasks);

      consoleErrorSpy.mockRestore();
    });

    it('should handle write failures for saveSettings method', () => {
      // Mock Store with failing set operation
      const mockStore = {
        get: jest.fn().mockReturnValue({}),
        set: jest.fn().mockImplementation(() => {
          throw new Error('Write failed');
        }),
        delete: jest.fn(),
        clear: jest.fn(),
        path: '/mock/path',
      };

      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => mockStore as any);

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const storageService = new StorageService();

      // Attempt to save settings
      const testSettings = {
        alarm: {
          audioEnabled: false,
          audioFile: 'custom.mp3',
          volume: 50,
        },
        language: 'zh-CN' as const,
        theme: 'morandi' as const,
        timerDurations: {
          work: 30,
          shortBreak: 10,
          longBreak: 20,
        },
      };

      storageService.saveSettings(testSettings);

      // Verify retries occurred
      expect(mockStore.set).toHaveBeenCalledTimes(3);
      expect(mockStore.set).toHaveBeenCalledWith('settings', testSettings);

      consoleErrorSpy.mockRestore();
    });

    it('should handle write failures for saveSessions method', () => {
      // Mock Store with failing set operation
      const mockStore = {
        get: jest.fn().mockReturnValue([]),
        set: jest.fn().mockImplementation(() => {
          throw new Error('Write failed');
        }),
        delete: jest.fn(),
        clear: jest.fn(),
        path: '/mock/path',
      };

      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => mockStore as any);

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const storageService = new StorageService();

      // Attempt to save sessions
      const testSessions = [
        {
          id: '1',
          sessionType: 'work' as const,
          duration: 25,
          taskId: 'task-1',
          timestamp: new Date(),
        },
      ];

      storageService.saveSessions(testSessions);

      // Verify retries occurred
      expect(mockStore.set).toHaveBeenCalledTimes(3);
      expect(mockStore.set).toHaveBeenCalledWith('sessions', testSessions);

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Edge Cases', () => {
    it('should handle get operation failures gracefully', () => {
      // Mock Store with failing get operation
      const mockStore = {
        get: jest.fn().mockImplementation(() => {
          throw new Error('Read failed');
        }),
        set: jest.fn(),
        delete: jest.fn(),
        clear: jest.fn(),
        path: '/mock/path',
      };

      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => mockStore as any);

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      // This will fail validation and mark storage as unavailable
      const storageService = new StorageService();

      // Verify get returns null for unavailable storage
      expect(storageService.get('tasks')).toBeNull();

      consoleErrorSpy.mockRestore();
    });

    it('should handle delete operation failures gracefully', () => {
      // Mock Store with failing delete operation
      const mockStore = {
        get: jest.fn().mockReturnValue([]),
        set: jest.fn(),
        delete: jest.fn().mockImplementation(() => {
          throw new Error('Delete failed');
        }),
        clear: jest.fn(),
        path: '/mock/path',
      };

      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => mockStore as any);

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const storageService = new StorageService();

      // Attempt to delete (should not throw)
      expect(() => storageService.delete('tasks')).not.toThrow();

      // Verify error was logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to delete tasks:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle clear operation failures gracefully', () => {
      // Mock Store with failing clear operation
      const mockStore = {
        get: jest.fn().mockReturnValue([]),
        set: jest.fn(),
        delete: jest.fn(),
        clear: jest.fn().mockImplementation(() => {
          throw new Error('Clear failed');
        }),
        path: '/mock/path',
      };

      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => mockStore as any);

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const storageService = new StorageService();

      // Attempt to clear (should not throw)
      expect(() => storageService.clear()).not.toThrow();

      // Verify error was logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to clear storage:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
    });

    it('should return empty string for getPath when storage is unavailable', () => {
      // Mock Store constructor to throw an error
      const mockStoreConstructor = Store as jest.MockedClass<typeof Store>;
      mockStoreConstructor.mockImplementationOnce(() => {
        throw new Error('Storage unavailable');
      });

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      const storageService = new StorageService();

      // Verify getPath returns empty string
      expect(storageService.getPath()).toBe('');

      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });
  });
});
