interface NotificationAction {
  type: string;
  text: string;
}

class NotificationManager {
  private activeNotifications: Map<string, Notification> = new Map();

  /**
   * Show a system notification
   */
  show(title: string, body: string, actions?: NotificationAction[]): string {
    const notificationId = `notification-${Date.now()}`;

    try {
      // Check if notifications are supported
      if (!('Notification' in window)) {
        console.warn('Notifications not supported');
        this.showFallbackNotification(title, body);
        return notificationId;
      }

      // Request permission if needed
      if (Notification.permission === 'default') {
        Notification.requestPermission().then((permission) => {
          if (permission === 'granted') {
            this.createNotification(notificationId, title, body, actions);
          } else {
            this.showFallbackNotification(title, body);
          }
        });
      } else if (Notification.permission === 'granted') {
        this.createNotification(notificationId, title, body, actions);
      } else {
        this.showFallbackNotification(title, body);
      }
    } catch (error) {
      console.error('Error showing notification:', error);
      this.showFallbackNotification(title, body);
    }

    return notificationId;
  }

  /**
   * Create and display a notification
   */
  private createNotification(
    id: string,
    title: string,
    body: string,
    _actions?: NotificationAction[]
  ): void {
    try {
      const notification = new Notification(title, {
        body,
        icon: '/icon.png', // Add app icon path
        requireInteraction: true,
      });

      // Store reference
      this.activeNotifications.set(id, notification);

      // Handle click events
      notification.onclick = () => {
        window.focus();
        this.dismiss(id);
      };

      // Clean up when closed
      notification.onclose = () => {
        this.activeNotifications.delete(id);
      };

      // Auto-dismiss after 10 seconds if not requiring interaction
      setTimeout(() => {
        this.dismiss(id);
      }, 10000);
    } catch (error) {
      console.error('Error creating notification:', error);
    }
  }

  /**
   * Dismiss a notification
   */
  dismiss(notificationId: string): void {
    const notification = this.activeNotifications.get(notificationId);
    if (notification) {
      notification.close();
      this.activeNotifications.delete(notificationId);
    }
  }

  /**
   * Dismiss all active notifications
   */
  dismissAll(): void {
    this.activeNotifications.forEach((notification) => {
      notification.close();
    });
    this.activeNotifications.clear();
  }

  /**
   * Check if Ubuntu notifications are supported
   */
  isUbuntuNotificationSupported(): boolean {
    // In Electron, we can check for Linux platform
    return (
      'Notification' in window &&
      Notification.permission !== 'denied' &&
      navigator.platform.toLowerCase().includes('linux')
    );
  }

  /**
   * Respect system notification settings
   */
  respectSystemSettings(): void {
    // In a real implementation, this would check system notification settings
    // For now, we rely on browser/Electron notification permissions
    if (Notification.permission === 'denied') {
      console.warn('Notifications are disabled in system settings');
    }
  }

  /**
   * Fallback notification (in-app modal)
   */
  private showFallbackNotification(title: string, body: string): void {
    // This would trigger an in-app modal notification
    // For now, just log to console
    console.log('Fallback notification:', title, body);
    
    // In a real implementation, this would dispatch an event
    // that the UI layer would listen to and show a modal
    window.dispatchEvent(
      new CustomEvent('fallback-notification', {
        detail: { title, body },
      })
    );
  }
}

export default NotificationManager;
