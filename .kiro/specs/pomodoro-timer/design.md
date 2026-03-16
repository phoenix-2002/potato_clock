# Design Document: Anime-Style Pomodoro Timer

## Overview

This design document specifies the technical architecture for an anime-style Pomodoro timer application for Ubuntu. The application implements the Pomodoro Technique with customizable work/break intervals, task management, session tracking, and productivity statistics, all presented through an anime-inspired interface using a Morandi color palette.

### Core Features

- Configurable Pomodoro timer with work sessions and breaks
- Audible and visual alarm notifications with snooze capability
- Task management with urgent tagging and Pomodoro count tracking
- Session history recording and statistics visualization
- Mini mode for compact floating window display
- Bilingual support (Simplified Chinese and English)
- Ubuntu platform integration

### Technology Stack

- **Framework**: Electron (for cross-platform desktop with web technologies)
- **UI Library**: React with TypeScript
- **Styling**: CSS-in-JS (styled-components) for anime-style theming
- **State Management**: Zustand (lightweight state management)
- **Data Persistence**: electron-store (JSON-based local storage)
- **Charts**: Chart.js with react-chartjs-2 for statistics visualization
- **Audio**: Web Audio API for alarm sounds
- **Notifications**: Electron notification API with Ubuntu integration
- **Internationalization**: i18next for bilingual support

## Architecture

### System Architecture

The application follows a layered architecture pattern:

```
┌─────────────────────────────────────────────────────────┐
│                    Presentation Layer                    │
│  (React Components, Anime-styled UI, i18n)              │
└─────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────────────────────────────────────┐
│                   Application Layer                      │
│  (State Management, Business Logic, Event Handlers)     │
└─────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────────────────────────────────────┐
│                     Service Layer                        │
│  (Timer, Alarm, Task, Session, Statistics Services)     │
└─────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────────────────────────────────────┐
│                   Infrastructure Layer                   │
│  (Storage, Audio, Notifications, System Integration)    │
└─────────────────────────────────────────────────────────┘
```

### Component Architecture

```mermaid
graph TB
    App[App Container]
    
    App --> TimerView[Timer View]
    App --> TaskView[Task Manager View]
    App --> StatsView[Statistics Dashboard]
    App --> SettingsView[Settings View]
    App --> MiniMode[Mini Mode Window]
    
    TimerView --> TimerDisplay[Timer Display]
    TimerView --> TimerControls[Timer Controls]
    TimerView --> ProgressRing[Anime Progress Ring]
    
    TaskView --> TaskList[Task List]
    TaskView --> TaskItem[Task Item]
    TaskView --> UrgentSection[Urgent Tasks Section]
    
    StatsView --> SessionHistory[Session History]
    StatsView --> Charts[Chart Components]
    StatsView --> SummaryCards[Summary Cards]
    
    TimerDisplay --> TimerService[Timer Service]
    TimerControls --> TimerService
    TaskList --> TaskService[Task Service]
    StatsView --> SessionService[Session Tracker Service]
    
    TimerService --> AlarmService[Alarm Service]
    TimerService --> StorageService[Storage Service]
    TaskService --> StorageService
    SessionService --> StorageService
    
    AlarmService --> AudioManager[Audio Manager]
    AlarmService --> NotificationManager[Notification Manager]
    
    App --> I18nProvider[i18n Provider]
    App --> ThemeProvider[Theme Provider - Morandi Palette]
```

### Data Flow

1. **Timer Flow**: User initiates timer → TimerService manages countdown → AlarmService triggers on completion → SessionService records history
2. **Task Flow**: User creates/edits task → TaskService validates and persists → UI updates reactively
3. **Statistics Flow**: SessionService aggregates data → Statistics Dashboard queries and visualizes
4. **Settings Flow**: User modifies settings → Immediate persistence → Services reload configuration

## Components and Interfaces

### Core Services

#### TimerService

Manages Pomodoro timer state and countdown logic.

```typescript
interface TimerService {
  // State
  currentSession: SessionType; // 'work' | 'shortBreak' | 'longBreak'
  remainingTime: number; // seconds
  isRunning: boolean;
  isPaused: boolean;
  
  // Configuration
  durations: {
    work: number; // minutes (1-120)
    shortBreak: number; // minutes (1-30)
    longBreak: number; // minutes (1-60)
  };
  
  // Operations
  start(): void;
  pause(): void;
  resume(): void;
  reset(): void;
  skip(): void;
  
  // Configuration
  setDuration(sessionType: SessionType, minutes: number): void;
  
  // Events
  onTick(callback: (remaining: number) => void): void;
  onComplete(callback: (sessionType: SessionType) => void): void;
}
```

#### AlarmService

Handles audible and visual notifications with snooze functionality.

```typescript
interface AlarmService {
  // Configuration
  audioEnabled: boolean;
  audioFile: string; // path to audio file
  volume: number; // 0-100
  
  // State
  snoozeCount: number; // current snooze count for session
  maxSnoozes: number; // 3
  
  // Operations
  playAlarm(sessionType: SessionType): void;
  stopAlarm(): void;
  showNotification(completedSession: SessionType, nextSession: SessionType): void;
  dismissNotification(): void;
  snooze(): boolean; // returns false if limit reached
  resetSnoozeCount(): void;
  
  // Configuration
  setAudioFile(filePath: string): void;
  setVolume(volume: number): void;
  toggleAudio(enabled: boolean): void;
}
```

#### TaskService

Manages task creation, editing, completion, and Pomodoro count tracking.

```typescript
interface Task {
  id: string;
  description: string; // max 500 chars
  completed: boolean;
  urgent: boolean;
  pomodoroCount: number;
  order: number;
  createdAt: Date;
  completedAt?: Date;
}

interface TaskService {
  // State
  tasks: Task[];
  selectedTaskId: string | null;
  
  // CRUD Operations
  createTask(description: string): Task;
  updateTask(id: string, updates: Partial<Task>): void;
  deleteTask(id: string): void;
  
  // Task Operations
  toggleComplete(id: string): void;
  toggleUrgent(id: string): void;
  reorderTasks(taskIds: string[]): void;
  setPomodoroCount(id: string, count: number): void;
  incrementPomodoroCount(id: string): void;
  
  // Selection
  selectTask(id: string): void;
  getSelectedTask(): Task | null;
  
  // Queries
  getTasks(): Task[];
  getUrgentTasks(): Task[];
  getCompletedTasks(): Task[];
}
```

#### SessionService

Records and tracks Pomodoro session history.

```typescript
interface SessionRecord {
  id: string;
  sessionType: SessionType;
  duration: number; // actual duration in minutes
  taskId: string | null;
  timestamp: Date;
}

interface SessionService {
  // Recording
  recordSession(sessionType: SessionType, duration: number, taskId: string | null): void;
  
  // Queries
  getSessionsByDate(date: Date): SessionRecord[];
  getSessionsByDateRange(startDate: Date, endDate: Date): SessionRecord[];
  getDailyFocusTime(date: Date): number; // minutes
  getWeeklyFocusTime(weekStart: Date): number; // minutes
  
  // Statistics
  getCompletedTasksCount(startDate: Date, endDate: Date): number;
  getCompletionRate(startDate: Date, endDate: Date): number; // percentage
  
  // Cleanup
  pruneOldSessions(daysToKeep: number): void; // default 90
}
```

#### StatisticsService

Aggregates and prepares data for visualization.

```typescript
interface DailyStats {
  date: Date;
  focusTime: number; // minutes
  pomodoroCount: number;
  tasksCompleted: number;
}

interface WeeklyStats {
  weekStart: Date;
  totalFocusTime: number;
  totalPomodoros: number;
  totalTasksCompleted: number;
  dailyBreakdown: DailyStats[];
}

interface StatisticsService {
  // Aggregation
  getDailyStats(date: Date): DailyStats;
  getWeeklyStats(weekStart: Date): WeeklyStats;
  getLast7DaysStats(): DailyStats[];
  
  // Current Week Summary
  getCurrentWeekSummary(): {
    totalFocusTime: number;
    totalTasksCompleted: number;
  };
}
```

### Infrastructure Services

#### StorageService

Handles data persistence using electron-store.

```typescript
interface StorageService {
  // Generic storage
  get<T>(key: string): T | null;
  set<T>(key: string, value: T): void;
  delete(key: string): void;
  
  // Specific data access
  getTasks(): Task[];
  saveTasks(tasks: Task[]): void;
  
  getSessions(): SessionRecord[];
  saveSessions(sessions: SessionRecord[]): void;
  
  getSettings(): AppSettings;
  saveSettings(settings: AppSettings): void;
  
  // Error handling
  isAvailable(): boolean;
  handleCorruption(): void;
}
```

#### AudioManager

Manages audio playback for alarms.

```typescript
interface AudioManager {
  // Playback
  play(filePath: string, volume: number): void;
  stop(): void;
  
  // Validation
  isValidAudioFile(filePath: string): boolean;
  getSupportedFormats(): string[]; // ['wav', 'mp3', 'ogg']
}
```

#### NotificationManager

Handles system notifications with Ubuntu integration.

```typescript
interface NotificationManager {
  // Display
  show(title: string, body: string, actions?: NotificationAction[]): void;
  dismiss(notificationId: string): void;
  
  // Ubuntu integration
  isUbuntuNotificationSupported(): boolean;
  respectSystemSettings(): void;
}
```

#### I18nService

Manages internationalization and language switching.

```typescript
interface I18nService {
  // Language
  currentLanguage: 'zh-CN' | 'en';
  
  // Operations
  setLanguage(lang: 'zh-CN' | 'en'): void;
  translate(key: string, params?: Record<string, any>): string;
  
  // Initialization
  detectSystemLocale(): 'zh-CN' | 'en';
  loadTranslations(lang: 'zh-CN' | 'en'): void;
}
```

### UI Components

#### Main Application Views

1. **TimerView**: Displays countdown, progress ring, session type, and control buttons
2. **TaskManagerView**: Shows task list with create/edit/delete/reorder capabilities
3. **StatisticsDashboardView**: Displays charts and summary cards
4. **SettingsView**: Provides configuration for timer durations, alarm settings, and language
5. **MiniModeWindow**: Compact floating window with timer and session type only

#### Reusable Components

1. **AnimeProgressRing**: Circular progress indicator with Morandi colors
2. **TaskItem**: Individual task with checkbox, description, urgent badge, Pomodoro count
3. **NotificationPopup**: Custom styled notification with dismiss and snooze actions
4. **ChartCard**: Wrapper for Chart.js charts with Morandi styling
5. **SettingsPanel**: Collapsible settings section with form controls

## Data Models

### Application State

```typescript
interface AppState {
  // Timer state
  timer: {
    currentSession: SessionType;
    remainingTime: number;
    isRunning: boolean;
    isPaused: boolean;
    durations: {
      work: number;
      shortBreak: number;
      longBreak: number;
    };
  };
  
  // Task state
  tasks: {
    items: Task[];
    selectedTaskId: string | null;
  };
  
  // Session state
  sessions: {
    records: SessionRecord[];
  };
  
  // UI state
  ui: {
    currentView: 'timer' | 'tasks' | 'statistics' | 'settings';
    isMiniMode: boolean;
    miniModePosition: { x: number; y: number };
  };
  
  // Settings
  settings: AppSettings;
}

interface AppSettings {
  // Alarm settings
  alarm: {
    audioEnabled: boolean;
    audioFile: string;
    volume: number;
  };
  
  // Language
  language: 'zh-CN' | 'en';
  
  // Theme (future extensibility)
  theme: 'morandi';
}
```

### Persistence Schema

Data is stored in JSON format using electron-store:

```typescript
// ~/.config/pomodoro-timer/config.json
{
  "tasks": Task[],
  "sessions": SessionRecord[],
  "settings": AppSettings,
  "version": "1.0.0"
}
```

### Session Types

```typescript
type SessionType = 'work' | 'shortBreak' | 'longBreak';
```

### Morandi Color Palette

```typescript
const MorandiPalette = {
  dustyPink: '#D4A5A5',
  sageGreen: '#A8B5A0',
  mutedBlue: '#9EADC8',
  warmBeige: '#C9B8A8',
  softGray: '#B8B8B8',
  background: '#F5F1ED',
  text: '#5A5A5A',
  textLight: '#8A8A8A',
};
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Duration Range Validation

*For any* session type (work, short break, long break) and any duration value, setting the duration should succeed if and only if the value is within the valid range for that session type (work: 1-120 minutes, short break: 1-30 minutes, long break: 1-60 minutes).

**Validates: Requirements 1.2, 1.3, 1.4**

### Property 2: Settings Persistence Round-Trip

*For any* valid timer duration configuration, after saving the settings and simulating an application restart, the loaded settings should match the saved settings exactly.

**Validates: Requirements 1.5**

### Property 3: Time Format Display

*For any* remaining time value in seconds, the formatted display string should match the MM:SS pattern where MM is zero-padded minutes and SS is zero-padded seconds.

**Validates: Requirements 2.1**

### Property 4: Countdown Decrement

*For any* running timer, after one second elapses, the remaining time should decrease by exactly one second.

**Validates: Requirements 2.2**

### Property 5: Progress Calculation

*For any* timer with a configured duration and elapsed time, the progress percentage should equal (elapsed / total) × 100, rounded to appropriate precision.

**Validates: Requirements 2.3**

### Property 6: Timer Start Initialization

*For any* configured session duration, starting the timer should set the remaining time to exactly that duration in seconds.

**Validates: Requirements 3.1**

### Property 7: Pause Preserves Time

*For any* running timer, pausing should stop the countdown such that the remaining time does not change while paused.

**Validates: Requirements 3.2**

### Property 8: Pause-Resume Round-Trip

*For any* timer state, the sequence start → run → pause → resume should result in the countdown continuing from the exact time when pause was initiated.

**Validates: Requirements 3.3**

### Property 9: Reset Restores Initial State

*For any* timer in any state (running, paused, or completed), resetting should restore the remaining time to the configured duration and set the timer to stopped state.

**Validates: Requirements 3.4**

### Property 10: Skip Transitions Session Type

*For any* current session type, skipping should immediately transition to the next session type in the Pomodoro cycle (work → short break → work → ... → long break).

**Validates: Requirements 3.5**

### Property 11: Timer Completion Triggers Alarm

*For any* timer that reaches zero remaining time, the alarm system should be triggered exactly once.

**Validates: Requirements 4.1, 5.1**

### Property 12: Audio Format Validation

*For any* file path, the alarm system should accept it as a custom audio file if and only if the file extension is one of: .wav, .mp3, or .ogg.

**Validates: Requirements 4.3**

### Property 13: Volume Range Validation

*For any* volume value, setting the alarm volume should succeed if and only if the value is between 0 and 100 inclusive.

**Validates: Requirements 4.4**

### Property 14: Audio Disable Prevents Playback

*For any* alarm trigger event, when audio is disabled, the audio playback function should not be invoked.

**Validates: Requirements 4.5**

### Property 15: Notification Content Completeness

*For any* completed session, the notification should contain both the completed session type and the next session type in the Pomodoro cycle.

**Validates: Requirements 5.2, 5.3**

### Property 16: Notification Dismissal

*For any* displayed notification, invoking the dismiss action should remove the notification from the display.

**Validates: Requirements 5.5**

### Property 17: Snooze Timer Reset

*For any* alarm notification, activating snooze should dismiss the notification and restart the timer with exactly 5 minutes (300 seconds) remaining.

**Validates: Requirements 6.2**

### Property 18: Snooze Limit Enforcement

*For any* session, the snooze action should be available for the first 3 activations and should be blocked on the 4th and subsequent attempts within the same session.

**Validates: Requirements 6.3, 6.4**

### Property 19: Task Description Length Validation

*For any* task description string, creating or updating a task should succeed if and only if the description length is between 1 and 500 characters inclusive.

**Validates: Requirements 7.1**

### Property 20: Task Mutations Reflected in State

*For any* task and any valid mutation (edit description, delete, reorder), applying the mutation should result in the task list reflecting the change immediately.

**Validates: Requirements 7.2, 7.3, 7.4**

### Property 21: Task Completion Persistence Round-Trip

*For any* set of tasks with completion statuses, after persisting and simulating an application restart, the loaded tasks should have identical completion statuses.

**Validates: Requirements 8.5**

### Property 22: Completion Toggle Round-Trip

*For any* task, the sequence mark-complete → unmark-complete should restore the task to its original incomplete state.

**Validates: Requirements 8.4**

### Property 23: Urgent Tasks Filtering

*For any* collection of tasks with mixed urgent flags, querying for urgent tasks should return exactly those tasks where the urgent flag is true.

**Validates: Requirements 9.3**

### Property 24: Urgent Flag Toggle

*For any* task, toggling the urgent flag should change its value, and toggling again should restore the original value.

**Validates: Requirements 9.1, 9.4**

### Property 25: Urgent Tasks Auto-Reorder

*For any* task list, when a task is marked as urgent, that task should move to position 0 (top of the list).

**Validates: Requirements 9.5**

### Property 26: Task Selection

*For any* task ID, selecting that task should set it as the currently selected task, retrievable by the getSelectedTask query.

**Validates: Requirements 10.1**

### Property 27: Pomodoro Count Increment

*For any* task with an initial Pomodoro count, completing a work session associated with that task should increase the count by exactly 1.

**Validates: Requirements 10.2**

### Property 28: Pomodoro Count Manual Adjustment

*For any* task and any non-negative integer, setting the Pomodoro count to that value should result in the task having exactly that count.

**Validates: Requirements 10.4**

### Property 29: Task Association Persistence Round-Trip

*For any* task with an associated Pomodoro count, after persisting and simulating an application restart, the loaded task should have the same Pomodoro count.

**Validates: Requirements 10.5**

### Property 30: Session Recording Completeness

*For any* completed work session, the recorded session should contain the completion timestamp, actual duration, and associated task ID (or null if no task was selected).

**Validates: Requirements 12.1**

### Property 31: Session Retention Period

*For any* session with a timestamp less than 90 days old, the session should be retained in storage and not pruned.

**Validates: Requirements 12.2**

### Property 32: Session Date Range Queries

*For any* date range, querying sessions should return exactly those sessions whose timestamps fall within the range (inclusive).

**Validates: Requirements 12.3, 12.4**

### Property 33: Focus Time Aggregation

*For any* collection of sessions within a time period, the calculated total focus time should equal the sum of all work session durations in that period.

**Validates: Requirements 12.5**

### Property 34: Task Completion Counting

*For any* date range, the count of completed tasks should equal the number of tasks with completion timestamps within that range.

**Validates: Requirements 13.1, 13.2**

### Property 35: Completion Rate Calculation

*For any* collection of tasks, the completion rate should equal (number of completed tasks / total number of tasks) × 100, or 0 if there are no tasks.

**Validates: Requirements 13.3**

### Property 36: Statistics Real-Time Update

*For any* task completion event, the statistics should reflect the updated completion count immediately (within the same event loop tick).

**Validates: Requirements 13.5**

### Property 37: Chart Data Aggregation

*For any* 7-day period, the chart data should contain exactly 7 data points, one for each day, with each point containing the aggregated focus time and Pomodoro count for that day.

**Validates: Requirements 14.1, 14.2**

### Property 38: Current Week Summary Aggregation

*For any* current week, the summary should contain the sum of all focus time and the count of all completed tasks within the week boundaries.

**Validates: Requirements 14.3, 14.4**

### Property 39: Mini Mode Toggle

*For any* application state, toggling mini mode should change the isMiniMode flag, and toggling again should restore the original state.

**Validates: Requirements 15.1**

### Property 40: Mini Mode Window Dimensions

*For any* mini mode activation, the window dimensions should be at most 300 pixels wide and 150 pixels high.

**Validates: Requirements 15.3**

### Property 41: Mini Mode Position Persistence

*For any* window position while in mini mode, the position should be stored and the window should remain at that position until moved again.

**Validates: Requirements 15.5**

### Property 42: Mini Mode Round-Trip

*For any* application state, the sequence enter-mini-mode → exit-mini-mode should restore the full application window.

**Validates: Requirements 15.6**

### Property 43: Data Persistence Timing

*For any* data mutation (task CRUD, settings change, session completion), the change should be persisted to storage within 1 second of the mutation.

**Validates: Requirements 16.1, 16.2, 16.3**

### Property 44: Application Startup Loading Time

*For any* application startup with valid persisted data, all data should be loaded from storage and the application should be ready within 3 seconds.

**Validates: Requirements 16.4**

### Property 45: Storage Corruption Handling

*For any* corrupted or unavailable storage state, the application should initialize with default settings and display an error notification to the user.

**Validates: Requirements 16.5**

### Property 46: Ubuntu Notification Integration

*For any* notification event, the notification should be sent through the Ubuntu system notification API.

**Validates: Requirements 17.2**

### Property 47: System Volume Respect

*For any* alarm playback, the effective volume should be the product of the application volume setting and the system volume setting.

**Validates: Requirements 17.5**

### Property 48: Language Switching Completeness

*For any* language selection (Chinese or English), all UI text elements should be displayed in the selected language within 500ms of the selection.

**Validates: Requirements 18.3**

### Property 49: Locale Detection

*For any* first-time application startup, if the system locale is zh_CN, the default language should be Chinese; otherwise, it should be English.

**Validates: Requirements 18.4**

### Property 50: Language Preference Persistence Round-Trip

*For any* language selection, after persisting and simulating an application restart, the loaded language preference should match the selected language.

**Validates: Requirements 18.5, 18.6**

### Property 51: Translation Coverage Completeness

*For any* translation key used in the application (static or dynamic), both Chinese and English translations should exist in the translation files.

**Validates: Requirements 18.7, 18.8**


## Error Handling

### Storage Errors

**Corruption Detection**:
- On startup, validate storage file structure and JSON integrity
- If validation fails, backup corrupted file with timestamp
- Initialize with default settings and notify user

**Write Failures**:
- Implement retry logic with exponential backoff (3 attempts)
- If all retries fail, queue changes in memory
- Display persistent warning banner to user
- Attempt to flush queue on next successful write

**Read Failures**:
- Log error details for debugging
- Fall back to default settings
- Notify user of data loss risk

### Audio Errors

**File Not Found**:
- Validate audio file existence before playback
- If custom file missing, fall back to default sound
- Notify user that custom sound is unavailable

**Playback Failures**:
- Catch and log audio API errors
- Display visual notification even if audio fails
- Allow user to test audio in settings

**Format Validation**:
- Check file extension before accepting custom audio
- Reject unsupported formats with clear error message
- Provide list of supported formats (.wav, .mp3, .ogg)

### Timer Errors

**Invalid Duration Input**:
- Validate duration ranges before accepting
- Display inline validation error with allowed range
- Prevent form submission until valid

**State Inconsistency**:
- Implement state machine with valid transitions only
- Log unexpected state transitions
- Reset to safe state (stopped) if inconsistency detected

### Task Errors

**Description Length Validation**:
- Enforce 500 character limit on input
- Display character counter (e.g., "245/500")
- Prevent submission when limit exceeded

**Deletion Confirmation**:
- Require confirmation for task deletion
- Provide undo capability (5-second window)
- Preserve deleted tasks in trash for 30 days

### Notification Errors

**System Notification Unavailable**:
- Detect notification API availability on startup
- Fall back to in-app modal notifications
- Log warning for debugging

**Permission Denied**:
- Request notification permissions on first use
- Provide clear instructions if denied
- Offer settings link to enable permissions

### Internationalization Errors

**Missing Translations**:
- Implement fallback to English for missing keys
- Log missing translation keys for developer attention
- Display key name in development mode

**Locale Detection Failure**:
- Default to English if locale cannot be determined
- Allow manual language selection in settings

### Network Errors (Future Extensibility)

While the current version uses local storage only, the architecture should accommodate future cloud sync:

- Implement offline-first approach
- Queue sync operations when offline
- Resolve conflicts with "last write wins" strategy
- Notify user of sync status

## Testing Strategy

### Overview

The testing strategy employs a dual approach combining property-based testing for universal correctness guarantees and unit testing for specific examples and edge cases. This comprehensive approach ensures both broad input coverage and targeted validation of critical scenarios.

### Property-Based Testing

**Framework**: fast-check (JavaScript/TypeScript property-based testing library)

**Configuration**:
- Minimum 100 iterations per property test
- Seed-based reproducibility for failed tests
- Shrinking enabled to find minimal failing cases

**Test Organization**:
- Each correctness property maps to exactly one property-based test
- Tests are tagged with comments referencing design properties
- Tag format: `// Feature: pomodoro-timer, Property {number}: {property_text}`

**Example Property Test Structure**:

```typescript
import fc from 'fast-check';

describe('Timer Service Properties', () => {
  it('Property 6: Timer Start Initialization', () => {
    // Feature: pomodoro-timer, Property 6: Timer Start Initialization
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 120 }), // random duration
        (durationMinutes) => {
          const timer = new TimerService();
          timer.setDuration('work', durationMinutes);
          timer.start();
          
          expect(timer.remainingTime).toBe(durationMinutes * 60);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

**Property Test Coverage**:
- Timer operations: start, pause, resume, reset, skip (Properties 6-10)
- Duration validation: range checking for all session types (Property 1)
- Task management: CRUD operations, validation (Properties 19-20)
- Persistence: round-trip properties for all persisted data (Properties 2, 21, 29, 50)
- Statistics: aggregation and calculation correctness (Properties 33-38)
- Alarm system: trigger conditions and snooze logic (Properties 11-18)

### Unit Testing

**Framework**: Jest with React Testing Library

**Focus Areas**:

1. **Specific Examples**:
   - Default timer durations (25/5/15 minutes)
   - Default audio file existence
   - Desktop entry file format
   - Supported language options (Chinese, English)

2. **Edge Cases**:
   - Empty task list operations
   - Zero Pomodoro count
   - Boundary values (1 minute, 120 minutes, 500 characters)
   - First-time application startup
   - Corrupted storage recovery

3. **Integration Points**:
   - Timer service → Alarm service interaction
   - Task service → Session service interaction
   - Storage service → All services integration
   - i18n service → UI component integration

4. **UI Component Testing**:
   - Component rendering with various props
   - User interaction handlers (click, drag, input)
   - Conditional rendering based on state
   - Accessibility compliance (ARIA labels, keyboard navigation)

**Example Unit Test**:

```typescript
describe('TimerService', () => {
  it('should initialize with default durations', () => {
    const timer = new TimerService();
    
    expect(timer.durations.work).toBe(25);
    expect(timer.durations.shortBreak).toBe(5);
    expect(timer.durations.longBreak).toBe(15);
  });
  
  it('should handle empty task list gracefully', () => {
    const taskService = new TaskService();
    
    expect(taskService.getTasks()).toEqual([]);
    expect(taskService.getUrgentTasks()).toEqual([]);
    expect(() => taskService.selectTask('nonexistent')).not.toThrow();
  });
});
```

### Integration Testing

**Scope**: End-to-end workflows spanning multiple services

**Key Scenarios**:
1. Complete Pomodoro cycle: start work → alarm → start break → alarm → repeat
2. Task workflow: create → associate with session → complete session → verify count
3. Statistics workflow: complete sessions → view dashboard → verify charts
4. Settings workflow: change language → verify UI updates → restart → verify persistence
5. Mini mode workflow: toggle mini mode → drag window → toggle back → verify state

**Tools**:
- Electron testing with Spectron
- Automated UI interaction simulation
- Storage state verification

### Performance Testing

**Metrics**:
- Startup time: < 3 seconds with full data load
- Persistence latency: < 1 second for all operations
- Language switching: < 500ms for UI update
- Statistics calculation: < 100ms for 90 days of data

**Load Testing**:
- 1000+ tasks in task list
- 90 days of session history (thousands of records)
- Rapid timer operations (start/pause/reset cycles)

### Accessibility Testing

**Manual Testing**:
- Screen reader compatibility (Orca on Ubuntu)
- Keyboard-only navigation
- High contrast mode support
- Font scaling (up to 200%)

**Automated Testing**:
- axe-core integration for WCAG compliance checks
- Color contrast validation
- ARIA attribute validation

### Platform Testing

**Ubuntu Versions**:
- Ubuntu 20.04 LTS (minimum supported)
- Ubuntu 22.04 LTS (current LTS)
- Ubuntu 23.10 (latest stable)

**Desktop Environments**:
- GNOME (default)
- KDE Plasma
- XFCE

**Test Matrix**:
- System notification integration on each environment
- Window management behavior (mini mode, always-on-top)
- Desktop entry file integration
- System sound settings respect

### Continuous Integration

**Pipeline Stages**:
1. Lint and type checking (TypeScript, ESLint)
2. Unit tests (Jest)
3. Property-based tests (fast-check)
4. Integration tests (Spectron)
5. Build verification (Electron packaging)
6. Performance benchmarks

**Quality Gates**:
- 90% code coverage minimum
- Zero TypeScript errors
- All property tests passing (100 iterations each)
- All unit tests passing
- Performance metrics within thresholds

### Test Data Management

**Generators for Property Tests**:
- Random task descriptions (1-500 chars, various Unicode)
- Random durations within valid ranges
- Random timestamps within 90-day window
- Random session types and sequences
- Random language preferences

**Fixtures for Unit Tests**:
- Sample task lists (empty, single, multiple, urgent mix)
- Sample session histories (daily, weekly, sparse, dense)
- Sample settings configurations
- Sample translation files

### Regression Testing

**Approach**:
- Maintain test suite for all fixed bugs
- Tag tests with issue numbers
- Run full suite on every commit
- Automated visual regression testing for UI components

**Critical Paths**:
- Timer countdown accuracy
- Data persistence reliability
- Alarm trigger consistency
- Statistics calculation correctness

