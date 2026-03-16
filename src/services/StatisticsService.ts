import SessionService from './SessionService';
import TaskService from './TaskService';

export interface DailyStats {
  date: Date;
  focusTime: number; // minutes
  pomodoroCount: number;
  tasksCompleted: number;
}

export interface WeeklyStats {
  weekStart: Date;
  totalFocusTime: number;
  totalPomodoros: number;
  totalTasksCompleted: number;
  dailyBreakdown: DailyStats[];
}

class StatisticsService {
  constructor(
    private sessionService: SessionService,
    private taskService: TaskService
  ) {}

  /**
   * Get daily statistics
   */
  getDailyStats(date: Date): DailyStats {
    const focusTime = this.sessionService.getDailyFocusTime(date);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    
    const pomodoroCount = this.sessionService.getPomodoroCount(date, endOfDay);
    
    // Count tasks completed on this date
    const tasks = this.taskService.getCompletedTasks();
    const tasksCompleted = tasks.filter((task: any) => {
      if (!task.completedAt) return false;
      const completedDate = new Date(task.completedAt);
      return this.isSameDay(completedDate, date);
    }).length;

    return {
      date,
      focusTime,
      pomodoroCount,
      tasksCompleted,
    };
  }

  /**
   * Get weekly statistics
   */
  getWeeklyStats(weekStart: Date): WeeklyStats {
    const dailyBreakdown: DailyStats[] = [];
    let totalFocusTime = 0;
    let totalPomodoros = 0;
    let totalTasksCompleted = 0;

    // Get stats for each day of the week
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + i);

      const dailyStats = this.getDailyStats(date);
      dailyBreakdown.push(dailyStats);

      totalFocusTime += dailyStats.focusTime;
      totalPomodoros += dailyStats.pomodoroCount;
      totalTasksCompleted += dailyStats.tasksCompleted;
    }

    return {
      weekStart,
      totalFocusTime,
      totalPomodoros,
      totalTasksCompleted,
      dailyBreakdown,
    };
  }

  /**
   * Get last 7 days statistics
   */
  getLast7DaysStats(): DailyStats[] {
    const stats: DailyStats[] = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      stats.push(this.getDailyStats(date));
    }

    return stats;
  }

  /**
   * Get current week summary
   */
  getCurrentWeekSummary(): { totalFocusTime: number; totalTasksCompleted: number } {
    const today = new Date();
    const weekStart = this.getWeekStart(today);
    const weekStats = this.getWeeklyStats(weekStart);

    return {
      totalFocusTime: weekStats.totalFocusTime,
      totalTasksCompleted: weekStats.totalTasksCompleted,
    };
  }

  /**
   * Get week start date (Monday)
   */
  private getWeekStart(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  /**
   * Check if two dates are the same day
   */
  private isSameDay(date1: Date, date2: Date): boolean {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  }
}

export default StatisticsService;
