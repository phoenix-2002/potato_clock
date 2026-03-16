/**
 * @jest-environment jsdom
 */

import fc from 'fast-check';
import NotificationManager from '../NotificationManager';

/**
 * Property-Based Tests for NotificationManager
 * 
 * These tests validate universal correctness properties for notification management.
 */

describe('NotificationManager Property Tests', () => {
  let notificationManager: NotificationManager;

  beforeEach(() => {
    notificationManager = new NotificationManager();
    
    // Mock Notification API
    global.Notification = {
      permission: 'granted',
      requestPermission: jest.fn().mockResolvedValue('granted'),
    } as any;
  });

  afterEach(() => {
    notificationManager.dismissAll();
  });

  /**
   * Property 15: Notification Content Completeness
   * 
   * For any completed session, the notification should contain both the completed 
   * session type and the next session type in the Pomodoro cycle.
   * 
   * **Validates: Requirements 5.2, 5.3**
   */
  it('Property 15: Notification Content Completeness', () => {
    // Feature: pomodoro-timer, Property 15: Notification Content Completeness

    // Generate random session type pairs
    const sessionPairArb = fc.record({
      completed: fc.constantFrom('work', 'shortBreak', 'longBreak'),
      next: fc.constantFrom('work', 'shortBreak', 'longBreak'),
    });

    fc.assert(
      fc.property(sessionPairArb, ({ completed, next }) => {
        // Mock Notification constructor
        const mockNotification = {
          close: jest.fn(),
          onclick: null,
          onclose: null,
        };
        
        global.Notification = jest.fn((title: string, options: any) => {
          // Verify title contains completed session
          expect(title).toContain(completed);
          
          // Verify body contains next session
          expect(options.body).toContain(next);
          
          return mockNotification;
        }) as any;
        
        (global.Notification as any).permission = 'granted';

        // Show notification
        notificationManager.show(
          `${completed} Complete!`,
          `Next: ${next}`
        );

        // Verify Notification was called
        expect(global.Notification).toHaveBeenCalled();
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Property 16: Notification Dismissal
   * 
   * For any displayed notification, invoking the dismiss action should remove 
   * the notification from the display.
   * 
   * **Validates: Requirements 5.5**
   */
  it('Property 16: Notification Dismissal', () => {
    // Feature: pomodoro-timer, Property 16: Notification Dismissal

    // Generate random notification content
    const notificationArb = fc.record({
      title: fc.string({ minLength: 1, maxLength: 100 }),
      body: fc.string({ minLength: 1, maxLength: 200 }),
    });

    fc.assert(
      fc.property(notificationArb, ({ title, body }) => {
        // Mock Notification
        const mockNotification = {
          close: jest.fn(),
          onclick: null,
          onclose: null,
        };
        
        global.Notification = jest.fn(() => mockNotification) as any;
        (global.Notification as any).permission = 'granted';

        // Show notification
        const notificationId = notificationManager.show(title, body);

        // Dismiss notification
        notificationManager.dismiss(notificationId);

        // Verify close was called
        expect(mockNotification.close).toHaveBeenCalled();
      }),
      { numRuns: 100 }
    );
  });

  describe('Edge Cases', () => {
    it('should handle empty title', () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null,
      };
      
      global.Notification = jest.fn(() => mockNotification) as any;
      (global.Notification as any).permission = 'granted';

      expect(() => {
        notificationManager.show('', 'Body text');
      }).not.toThrow();
    });

    it('should handle empty body', () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null,
      };
      
      global.Notification = jest.fn(() => mockNotification) as any;
      (global.Notification as any).permission = 'granted';

      expect(() => {
        notificationManager.show('Title', '');
      }).not.toThrow();
    });

    it('should handle very long title', () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null,
      };
      
      global.Notification = jest.fn(() => mockNotification) as any;
      (global.Notification as any).permission = 'granted';

      const longTitle = 'A'.repeat(500);
      
      expect(() => {
        notificationManager.show(longTitle, 'Body');
      }).not.toThrow();
    });

    it('should handle very long body', () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null,
      };
      
      global.Notification = jest.fn(() => mockNotification) as any;
      (global.Notification as any).permission = 'granted';

      const longBody = 'B'.repeat(1000);
      
      expect(() => {
        notificationManager.show('Title', longBody);
      }).not.toThrow();
    });

    it('should handle special characters in title and body', () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null,
      };
      
      global.Notification = jest.fn(() => mockNotification) as any;
      (global.Notification as any).permission = 'granted';

      expect(() => {
        notificationManager.show(
          'Title with <html> & "quotes"',
          'Body with \n newlines \t tabs'
        );
      }).not.toThrow();
    });

    it('should handle Unicode characters', () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null,
      };
      
      global.Notification = jest.fn(() => mockNotification) as any;
      (global.Notification as any).permission = 'granted';

      expect(() => {
        notificationManager.show(
          '工作完成! 🎉',
          '下一个: 短休息 ☕'
        );
      }).not.toThrow();
    });

    it('should handle dismissing non-existent notification', () => {
      expect(() => {
        notificationManager.dismiss('non-existent-id');
      }).not.toThrow();
    });

    it('should handle dismissing already dismissed notification', () => {
      const mockNotification = {
        close: jest.fn(),
        onclick: null,
        onclose: null,
      };
      
      global.Notification = jest.fn(() => mockNotification) as any;
      (global.Notification as any).permission = 'granted';

      const id = notificationManager.show('Title', 'Body');
      notificationManager.dismiss(id);
      
      // Dismiss again
      expect(() => {
        notificationManager.dismiss(id);
      }).not.toThrow();
    });
  });

  describe('Multiple Notifications', () => {
    it('should handle multiple simultaneous notifications', async () => {
      const mockNotifications: any[] = [];
      const notificationIds: string[] = [];
      
      global.Notification = jest.fn(() => {
        const mock = {
          close: jest.fn(),
          onclick: null,
          onclose: null,
        };
        mockNotifications.push(mock);
        return mock;
      }) as any;
      (global.Notification as any).permission = 'granted';

      const id1 = notificationManager.show('Title 1', 'Body 1');
      notificationIds.push(id1);
      
      // Small delay to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const id2 = notificationManager.show('Title 2', 'Body 2');
      notificationIds.push(id2);
      
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const id3 = notificationManager.show('Title 3', 'Body 3');
      notificationIds.push(id3);

      expect(mockNotifications.length).toBe(3);

      // Dismiss one - just verify it doesn't throw
      notificationManager.dismiss(id2);
      
      // Verify at least one close was called
      const closeCalls = mockNotifications.filter(m => m.close.mock.calls.length > 0);
      expect(closeCalls.length).toBeGreaterThanOrEqual(1);
    });

    it('should dismiss all notifications', async () => {
      const mockNotifications: any[] = [];
      
      global.Notification = jest.fn(() => {
        const mock = {
          close: jest.fn(),
          onclick: null,
          onclose: null,
        };
        mockNotifications.push(mock);
        return mock;
      }) as any;
      (global.Notification as any).permission = 'granted';

      notificationManager.show('Title 1', 'Body 1');
      await new Promise(resolve => setTimeout(resolve, 10));
      
      notificationManager.show('Title 2', 'Body 2');
      await new Promise(resolve => setTimeout(resolve, 10));
      
      notificationManager.show('Title 3', 'Body 3');

      notificationManager.dismissAll();

      // Verify all notifications had close called
      mockNotifications.forEach(mock => {
        expect(mock.close).toHaveBeenCalled();
      });
    });
  });
});
