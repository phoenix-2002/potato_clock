import Store from 'electron-store';
import { Task, SessionRecord, AppSettings } from '@/types';

interface StorageSchema {
  tasks: Task[];
  sessions: SessionRecord[];
  settings: AppSettings;
  version: string;
}

class StorageService {
  private store: Store<StorageSchema> | null = null;
  private isStoreAvailable: boolean = true;

  constructor() {
    try {
      this.store = new Store<StorageSchema>({
        name: 'pomodoro-timer-data',
        defaults: {
          tasks: [],
          sessions: [],
          settings: {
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
          },
          version: '1.0.0',
        },
      });

      // Validate store integrity on initialization
      this.validateStore();
    } catch (error) {
      console.error('Failed to initialize storage:', error);
      this.isStoreAvailable = false;
      this.handleCorruption();
    }
  }

  /**
   * Validate store data integrity
   */
  private validateStore(): void {
    if (!this.store) {
      throw new Error('Store not initialized');
    }

    try {
      // Try to read all keys to ensure store is accessible
      this.store.get('tasks');
      this.store.get('sessions');
      this.store.get('settings');
    } catch (error) {
      console.error('Store validation failed:', error);
      throw error;
    }
  }

  /**
   * Generic get method
   */
  get<K extends keyof StorageSchema>(key: K): StorageSchema[K] | null {
    if (!this.isStoreAvailable || !this.store) {
      return null;
    }

    try {
      return this.store.get(key);
    } catch (error) {
      console.error(`Failed to get ${key}:`, error);
      return null;
    }
  }

  /**
   * Generic set method with retry logic
   */
  set<K extends keyof StorageSchema>(key: K, value: StorageSchema[K]): void {
    if (!this.isStoreAvailable || !this.store) {
      console.warn('Storage unavailable, data not persisted');
      return;
    }

    const maxRetries = 3;
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        this.store.set(key, value);
        return;
      } catch (error) {
        attempt++;
        console.error(`Failed to set ${key} (attempt ${attempt}/${maxRetries}):`, error);
        
        if (attempt >= maxRetries) {
          console.error(`Failed to persist ${key} after ${maxRetries} attempts`);
          // In a real app, we would queue this for later retry
          // and show a warning to the user
        } else {
          // Exponential backoff
          const delay = Math.pow(2, attempt) * 100;
          this.sleep(delay);
        }
      }
    }
  }

  /**
   * Delete a key from storage
   */
  delete<K extends keyof StorageSchema>(key: K): void {
    if (!this.isStoreAvailable || !this.store) {
      return;
    }

    try {
      this.store.delete(key);
    } catch (error) {
      console.error(`Failed to delete ${key}:`, error);
    }
  }

  /**
   * Get all tasks
   */
  getTasks(): Task[] {
    const tasks = this.get('tasks');
    return tasks || [];
  }

  /**
   * Save tasks
   */
  saveTasks(tasks: Task[]): void {
    this.set('tasks', tasks);
  }

  /**
   * Get all sessions
   */
  getSessions(): SessionRecord[] {
    const sessions = this.get('sessions');
    return sessions || [];
  }

  /**
   * Save sessions
   */
  saveSessions(sessions: SessionRecord[]): void {
    this.set('sessions', sessions);
  }

  /**
   * Get settings
   */
  getSettings(): AppSettings {
    const settings = this.get('settings');
    return settings || {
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
    };
  }

  /**
   * Save settings
   */
  saveSettings(settings: AppSettings): void {
    this.set('settings', settings);
  }

  /**
   * Check if storage is available
   */
  isAvailable(): boolean {
    return this.isStoreAvailable;
  }

  /**
   * Handle storage corruption
   */
  handleCorruption(): void {
    console.error('Storage corrupted or unavailable');
    
    try {
      // Try to backup corrupted file
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupPath = `pomodoro-timer-data-backup-${timestamp}`;
      console.log(`Attempting to backup corrupted data to ${backupPath}`);
      
      // In a real implementation, we would copy the corrupted file
      // For now, we just log the intent
      
      // Initialize with defaults
      this.isStoreAvailable = false;
      
      // Notify user (in a real app, this would trigger a UI notification)
      console.warn('Storage initialized with default settings due to corruption');
    } catch (error) {
      console.error('Failed to handle corruption:', error);
    }
  }

  /**
   * Clear all data (for testing purposes)
   */
  clear(): void {
    if (!this.isStoreAvailable || !this.store) {
      return;
    }

    try {
      this.store.clear();
    } catch (error) {
      console.error('Failed to clear storage:', error);
    }
  }

  /**
   * Get the storage file path
   */
  getPath(): string {
    if (!this.isStoreAvailable || !this.store) {
      return '';
    }

    return this.store.path;
  }

  /**
   * Simple sleep utility for retry backoff
   */
  private sleep(ms: number): void {
    const start = Date.now();
    while (Date.now() - start < ms) {
      // Busy wait (not ideal, but works for small delays)
    }
  }
}

// Export singleton instance
export const storageService = new StorageService();
export default StorageService;
