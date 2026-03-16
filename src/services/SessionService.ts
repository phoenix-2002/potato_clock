import { SessionRecord, SessionType } from '@/types';
import { storageService } from './StorageService';

class SessionService {
  // State
  sessions: SessionRecord[] = [];

  constructor() {
    // Load sessions from storage on initialization
    this.loadSessions();
  }

  /**
   * Load sessions from storage
   */
  private loadSessions(): void {
    this.sessions = storageService.getSessions();
  }

  /**
   * Save sessions to storage
   */
  private saveSessions(): void {
    storageService.saveSessions(this.sessions);
  }

  /**
   * Record a completed session
   */
  recordSession(sessionType: SessionType, duration: number, taskId: string | null): void {
    const session: SessionRecord = {
      id: this.generateId(),
      sessionType,
      duration,
      taskId,
      timestamp: new Date(),
    };

    this.sessions.push(session);
    this.saveSessions();

    // Prune old sessions (keep last 90 days)
    this.pruneOldSessions(90);
  }

  /**
   * Get sessions by date
   */
  getSessionsByDate(date: Date): SessionRecord[] {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return this.sessions.filter(session => {
      const sessionDate = new Date(session.timestamp);
      return sessionDate >= startOfDay && sessionDate <= endOfDay;
    });
  }

  /**
   * Get sessions by date range
   */
  getSessionsByDateRange(startDate: Date, endDate: Date): SessionRecord[] {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    return this.sessions.filter(session => {
      const sessionDate = new Date(session.timestamp);
      return sessionDate >= start && sessionDate <= end;
    });
  }

  /**
   * Get daily focus time (in minutes)
   */
  getDailyFocusTime(date: Date): number {
    const sessions = this.getSessionsByDate(date);
    
    return sessions
      .filter(s => s.sessionType === 'work')
      .reduce((total, session) => total + session.duration, 0);
  }

  /**
   * Get weekly focus time (in minutes)
   */
  getWeeklyFocusTime(weekStart: Date): number {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const sessions = this.getSessionsByDateRange(weekStart, weekEnd);
    
    return sessions
      .filter(s => s.sessionType === 'work')
      .reduce((total, session) => total + session.duration, 0);
  }

  /**
   * Get completed tasks count in date range
   */
  getCompletedTasksCount(startDate: Date, endDate: Date): number {
    const sessions = this.getSessionsByDateRange(startDate, endDate);
    
    // Count unique task IDs that have completed work sessions
    const uniqueTaskIds = new Set(
      sessions
        .filter(s => s.sessionType === 'work' && s.taskId !== null)
        .map(s => s.taskId)
    );

    return uniqueTaskIds.size;
  }

  /**
   * Get completion rate (percentage)
   */
  getCompletionRate(startDate: Date, endDate: Date): number {
    // This would need to be integrated with TaskService to get total tasks created
    // For now, we'll calculate based on sessions with tasks vs without
    const sessions = this.getSessionsByDateRange(startDate, endDate);
    const workSessions = sessions.filter(s => s.sessionType === 'work');

    if (workSessions.length === 0) {
      return 0;
    }

    const sessionsWithTasks = workSessions.filter(s => s.taskId !== null).length;
    return Math.round((sessionsWithTasks / workSessions.length) * 100);
  }

  /**
   * Prune old sessions
   */
  pruneOldSessions(daysToKeep: number): void {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    cutoffDate.setHours(0, 0, 0, 0);

    const initialLength = this.sessions.length;
    
    this.sessions = this.sessions.filter(session => {
      const sessionDate = new Date(session.timestamp);
      return sessionDate >= cutoffDate;
    });

    // Only save if we actually pruned something
    if (this.sessions.length < initialLength) {
      this.saveSessions();
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear all sessions (for testing)
   */
  clearAllSessions(): void {
    this.sessions = [];
    this.saveSessions();
  }

  /**
   * Get total Pomodoro count for date range
   */
  getPomodoroCount(startDate: Date, endDate: Date): number {
    const sessions = this.getSessionsByDateRange(startDate, endDate);
    return sessions.filter(s => s.sessionType === 'work').length;
  }
}

// Export singleton instance
export const sessionService = new SessionService();
export default SessionService;
