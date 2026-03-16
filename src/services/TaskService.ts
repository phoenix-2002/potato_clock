import { Task } from '@/types';
import { storageService } from './StorageService';

class TaskService {
  // State
  tasks: Task[] = [];
  selectedTaskId: string | null = null;

  constructor() {
    // Load tasks from storage on initialization
    this.loadTasks();
  }

  /**
   * Load tasks from storage
   */
  private loadTasks(): void {
    this.tasks = storageService.getTasks();
  }

  /**
   * Save tasks to storage
   */
  private saveTasks(): void {
    storageService.saveTasks(this.tasks);
  }

  /**
   * Create a new task
   */
  createTask(description: string): Task {
    // Validate description length
    if (!description || description.length === 0 || description.length > 500) {
      throw new Error('Task description must be between 1 and 500 characters');
    }

    const task: Task = {
      id: this.generateId(),
      description: description.trim(),
      completed: false,
      urgent: false,
      pomodoroCount: 0,
      order: this.tasks.length,
      createdAt: new Date(),
    };

    this.tasks.push(task);
    this.saveTasks();

    return task;
  }

  /**
   * Update a task
   */
  updateTask(id: string, updates: Partial<Task>): void {
    const taskIndex = this.tasks.findIndex(t => t.id === id);
    
    if (taskIndex === -1) {
      throw new Error(`Task with id ${id} not found`);
    }

    // Validate description if being updated
    if (updates.description !== undefined) {
      if (updates.description.length === 0 || updates.description.length > 500) {
        throw new Error('Task description must be between 1 and 500 characters');
      }
      updates.description = updates.description.trim();
    }

    // Apply updates
    this.tasks[taskIndex] = {
      ...this.tasks[taskIndex],
      ...updates,
    };

    this.saveTasks();
  }

  /**
   * Delete a task
   */
  deleteTask(id: string): void {
    const initialLength = this.tasks.length;
    this.tasks = this.tasks.filter(t => t.id !== id);

    if (this.tasks.length === initialLength) {
      throw new Error(`Task with id ${id} not found`);
    }

    // Clear selection if deleted task was selected
    if (this.selectedTaskId === id) {
      this.selectedTaskId = null;
    }

    // Reorder remaining tasks
    this.tasks.forEach((task, index) => {
      task.order = index;
    });

    this.saveTasks();
  }

  /**
   * Toggle task completion status
   */
  toggleComplete(id: string): void {
    const task = this.tasks.find(t => t.id === id);
    
    if (!task) {
      throw new Error(`Task with id ${id} not found`);
    }

    task.completed = !task.completed;
    
    if (task.completed) {
      task.completedAt = new Date();
    } else {
      task.completedAt = undefined;
    }

    this.saveTasks();
  }

  /**
   * Toggle task urgent status
   */
  toggleUrgent(id: string): void {
    const task = this.tasks.find(t => t.id === id);
    
    if (!task) {
      throw new Error(`Task with id ${id} not found`);
    }

    task.urgent = !task.urgent;

    // If marking as urgent, move to top
    if (task.urgent) {
      this.moveTaskToTop(id);
    }

    this.saveTasks();
  }

  /**
   * Move task to top of list
   */
  private moveTaskToTop(id: string): void {
    const taskIndex = this.tasks.findIndex(t => t.id === id);
    
    if (taskIndex === -1) {
      return;
    }

    // Remove task from current position
    const [task] = this.tasks.splice(taskIndex, 1);
    
    // Insert at beginning
    this.tasks.unshift(task);

    // Update order for all tasks
    this.tasks.forEach((t, index) => {
      t.order = index;
    });
  }

  /**
   * Reorder tasks
   */
  reorderTasks(taskIds: string[]): void {
    // Validate that all task IDs exist
    const allIdsExist = taskIds.every(id => 
      this.tasks.some(t => t.id === id)
    );

    if (!allIdsExist) {
      throw new Error('Invalid task IDs in reorder operation');
    }

    // Validate that all tasks are included
    if (taskIds.length !== this.tasks.length) {
      throw new Error('All tasks must be included in reorder operation');
    }

    // Create new order
    const reorderedTasks: Task[] = [];
    
    taskIds.forEach((id, index) => {
      const task = this.tasks.find(t => t.id === id);
      if (task) {
        task.order = index;
        reorderedTasks.push(task);
      }
    });

    this.tasks = reorderedTasks;
    this.saveTasks();
  }

  /**
   * Set Pomodoro count for a task
   */
  setPomodoroCount(id: string, count: number): void {
    const task = this.tasks.find(t => t.id === id);
    
    if (!task) {
      throw new Error(`Task with id ${id} not found`);
    }

    if (count < 0) {
      throw new Error('Pomodoro count cannot be negative');
    }

    task.pomodoroCount = count;
    this.saveTasks();
  }

  /**
   * Increment Pomodoro count for a task
   */
  incrementPomodoroCount(id: string): void {
    const task = this.tasks.find(t => t.id === id);
    
    if (!task) {
      throw new Error(`Task with id ${id} not found`);
    }

    task.pomodoroCount++;
    this.saveTasks();
  }

  /**
   * Select a task
   */
  selectTask(id: string): void {
    const task = this.tasks.find(t => t.id === id);
    
    if (!task) {
      throw new Error(`Task with id ${id} not found`);
    }

    this.selectedTaskId = id;
  }

  /**
   * Clear task selection
   */
  clearSelection(): void {
    this.selectedTaskId = null;
  }

  /**
   * Get selected task
   */
  getSelectedTask(): Task | null {
    if (!this.selectedTaskId) {
      return null;
    }

    return this.tasks.find(t => t.id === this.selectedTaskId) || null;
  }

  /**
   * Get all tasks
   */
  getTasks(): Task[] {
    return [...this.tasks].sort((a, b) => a.order - b.order);
  }

  /**
   * Get urgent tasks
   */
  getUrgentTasks(): Task[] {
    return this.tasks
      .filter(t => t.urgent)
      .sort((a, b) => a.order - b.order);
  }

  /**
   * Get completed tasks
   */
  getCompletedTasks(): Task[] {
    return this.tasks
      .filter(t => t.completed)
      .sort((a, b) => a.order - b.order);
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear all tasks (for testing)
   */
  clearAllTasks(): void {
    this.tasks = [];
    this.selectedTaskId = null;
    this.saveTasks();
  }
}

// Export singleton instance
export const taskService = new TaskService();
export default TaskService;
