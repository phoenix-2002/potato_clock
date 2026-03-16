/**
 * @jest-environment jsdom
 */

import NotificationManager from '../NotificationManager';

/**
 * Unit Tests for NotificationManager Error Handling
 * 
 * These tests validate error handling scenarios including notification API
 * unavailability and permission denied.
 * 
 * **Validates: Requirements 17.2**
 */

describe('NotificationManager Error Handling Unit Tests', () => {
  let notificationManager: NotificationManager;

  beforeEach(() => {
    notificationManager = new NotificationManager();
  });

  afterEach(() => {
    notificationManager.dismissAll();
    jest.restoreAllMocks();
  });

  describe('Notification API Unavailability', () => {
    /**
     * Test notification API unavailability fallback
     * 
     * When the Notification API is not available, the manager should:
     * 1. Detect the unavailability
     * 2. Fall back to in-app modal notification
     * 3. Dispatch a custom event
     * 4. Not throw an exception
     * 
     * **Validates: Requirements 17.2**
     */
    it('should fall back to in-app notification when API is unavailable', () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

      // Remove Notification API
      const originalNotification = (global as any).Notification;
      delete (global as any).Notification;

      const manager = new NotificationManager();

      // Should not throw
      expect(() => {
        manager.show('Test Title', 'Test Body');
      }).not.toThrow();

      expect(consoleWarnSpy).toHaveBeenCalledWith('Notifications not supported');
      expect(consoleLogSpy).toHaveBeenCalledWith(
        'Fallback notification:',
        'Test Title',
        'Test Body'
      );

      // Restore
      (global as any).Notification = originalNotification;
      consoleWarnSpy.mockRestore();
      consoleLogSpy.mockRestore();
    });

    it('should dispatch fallback-notification event', (done) => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

      // Remove Notification API
      const originalNotification = (global as any).Notification;
      delete (global as any).Notification;

      const manager = new NotificationManager();

      // Listen for fallback event
      window.addEventListener('fallback-notification', ((event: CustomEvent) => {
        expect(event.detail.title).toBe('Test Title');
        expect(event.detail.body).toBe('Test Body');
        
        // Restore
        (global as any).Notification = originalNotification;
        consoleWarnSpy.mockRestore();
        consoleLogSpy.mockRestore();
        done();
      }) as EventListener);

      manager.show('Test Title', 'Test Body');
    });
  });

  describe('Permission Denied', () => {
    /**
     * Test permission denied handling
     * 
     * When notification permission is denied, the manager should:
     * 1. Detect the denial
     * 2. Fall back to in-app modal notification
     * 3. Not throw an exception
     * 
     * **Validates: Requirements 17.2**
     */
    it('should fall back when permission is denied', () => {
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

      global.Notification = {
        permission: 'denied',
        requestPermission: jest.fn().mockResolvedValue('denied'),
      } as any;

      // Should not throw
      expect(() => {
        notificationManager.show('Test Title', 'Test Body');
      }).not.toThrow();

      expect(consoleLogSpy).toHaveBeenCalledWith(
        'Fallback notification:',
        'Test Title',
        'Test Body'
      );

      consoleLogSpy.mockRestore();
    });

    it('should request permission when default', async () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null,
      };

      const requestPermissionMock = jest.fn().mockResolvedValue('granted');
      const NotificationConstructorMock = jest.fn(() => mockNotification);

      global.Notification = NotificationConstructorMock as any;
      (global.Notification as any).permission = 'default';
      global.Notification.requestPermission = requestPermissionMock;

      notificationManager.show('Test Title', 'Test Body');

      // Wait for permission request
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(requestPermissionMock).toHaveBeenCalled();
    });

    it('should show notification after permission granted', async () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null,
      };

      const NotificationConstructorMock = jest.fn(() => mockNotification);

      global.Notification = NotificationConstructorMock as any;
      (global.Notification as any).permission = 'default';
      global.Notification.requestPermission = jest.fn().mockResolvedValue('granted');

      notificationManager.show('Test Title', 'Test Body');

      // Wait for permission request and notification creation
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(NotificationConstructorMock).toHaveBeenCalledWith(
        'Test Title',
        expect.objectContaining({
          body: 'Test Body',
        })
      );
    });
  });

  describe('Notification Creation Errors', () => {
    it('should handle notification constructor error', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

      global.Notification = jest.fn(() => {
        throw new Error('Notification creation failed');
      }) as any;
      (global.Notification as any).permission = 'granted';

      // Should not throw
      expect(() => {
        notificationManager.show('Test Title', 'Test Body');
      }).not.toThrow();

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error creating notification:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
      consoleLogSpy.mockRestore();
    });

    it('should handle show method error', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

      // Make Notification throw during permission check
      Object.defineProperty(global, 'Notification', {
        get: () => {
          throw new Error('Notification API error');
        },
        configurable: true,
      });

      // Should not throw
      expect(() => {
        notificationManager.show('Test Title', 'Test Body');
      }).not.toThrow();

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error showing notification:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
      consoleLogSpy.mockRestore();
    });
  });

  describe('Ubuntu Integration', () => {
    it('should detect Ubuntu notification support', () => {
      global.Notification = {
        permission: 'granted',
      } as any;

      // Mock Linux platform
      Object.defineProperty(navigator, 'platform', {
        value: 'Linux x86_64',
        configurable: true,
      });

      expect(notificationManager.isUbuntuNotificationSupported()).toBe(true);
    });

    it('should return false when not on Linux', () => {
      global.Notification = {
        permission: 'granted',
      } as any;

      // Mock non-Linux platform
      Object.defineProperty(navigator, 'platform', {
        value: 'Win32',
        configurable: true,
      });

      expect(notificationManager.isUbuntuNotificationSupported()).toBe(false);
    });

    it('should return false when permission denied', () => {
      global.Notification = {
        permission: 'denied',
      } as any;

      Object.defineProperty(navigator, 'platform', {
        value: 'Linux x86_64',
        configurable: true,
      });

      expect(notificationManager.isUbuntuNotificationSupported()).toBe(false);
    });

    it('should warn when notifications are disabled in system settings', () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      global.Notification = {
        permission: 'denied',
      } as any;

      notificationManager.respectSystemSettings();

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Notifications are disabled in system settings'
      );

      consoleWarnSpy.mockRestore();
    });
  });

  describe('Notification Lifecycle', () => {
    it('should handle notification click', () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null as any,
        onclose: null,
      };

      global.Notification = jest.fn(() => mockNotification) as any;
      (global.Notification as any).permission = 'granted';

      const focusSpy = jest.spyOn(window, 'focus').mockImplementation();

      const id = notificationManager.show('Test Title', 'Test Body');

      // Simulate click
      if (mockNotification.onclick) {
        mockNotification.onclick(new Event('click'));
      }

      expect(focusSpy).toHaveBeenCalled();

      focusSpy.mockRestore();
    });

    it('should clean up on notification close', () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null as any,
      };

      global.Notification = jest.fn(() => mockNotification) as any;
      (global.Notification as any).permission = 'granted';

      const id = notificationManager.show('Test Title', 'Test Body');

      // Simulate close
      if (mockNotification.onclose) {
        mockNotification.onclose(new Event('close'));
      }

      // Try to dismiss again - should not throw
      expect(() => {
        notificationManager.dismiss(id);
      }).not.toThrow();
    });

    it('should auto-dismiss after timeout', (done) => {
      jest.useFakeTimers();

      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null,
      };

      global.Notification = jest.fn(() => mockNotification) as any;
      (global.Notification as any).permission = 'granted';

      notificationManager.show('Test Title', 'Test Body');

      // Fast-forward time
      jest.advanceTimersByTime(10000);

      expect(mockNotification.close).toHaveBeenCalled();

      jest.useRealTimers();
      done();
    });
  });

  describe('Notification Options', () => {
    it('should include icon in notification options', () => {
      const NotificationConstructorMock = jest.fn(() => ({
        close: jest.fn(),
        onclick: null,
        onclose: null,
      }));

      global.Notification = NotificationConstructorMock as any;
      (global.Notification as any).permission = 'granted';

      notificationManager.show('Test Title', 'Test Body');

      expect(NotificationConstructorMock).toHaveBeenCalledWith(
        'Test Title',
        expect.objectContaining({
          icon: '/icon.png',
        })
      );
    });

    it('should set requireInteraction to true', () => {
      const NotificationConstructorMock = jest.fn(() => ({
        close: jest.fn(),
        onclick: null,
        onclose: null,
      }));

      global.Notification = NotificationConstructorMock as any;
      (global.Notification as any).permission = 'granted';

      notificationManager.show('Test Title', 'Test Body');

      expect(NotificationConstructorMock).toHaveBeenCalledWith(
        'Test Title',
        expect.objectContaining({
          requireInteraction: true,
        })
      );
    });
  });
});
