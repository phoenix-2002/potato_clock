# Implementation Plan: Anime-Style Pomodoro Timer

## Overview

This implementation plan breaks down the anime-style Pomodoro timer application into discrete coding tasks. The application will be built using Electron, React, TypeScript, Zustand for state management, electron-store for persistence, Chart.js for statistics visualization, and i18next for bilingual support. The implementation follows an incremental approach, building core functionality first, then adding features layer by layer, with testing integrated throughout.

## Tasks

- [x] 1. Set up project structure and development environment
  - Initialize Electron + React + TypeScript project with appropriate build configuration
  - Install and configure dependencies: Zustand, electron-store, Chart.js, react-chartjs-2, i18next, styled-components
  - Set up ESLint, TypeScript compiler options, and Jest testing framework with fast-check
  - Create directory structure: src/services, src/components, src/stores, src/types, src/i18n, src/assets
  - Configure Electron main and renderer processes
  - _Requirements: 17.1, 17.4_

- [x] 2. Implement core data models and type definitions
  - Create TypeScript interfaces for Task, SessionRecord, AppSettings, AppState, SessionType
  - Define Morandi color palette constants
  - Create type definitions for all service interfaces
  - _Requirements: 1.1, 7.1, 12.1, 16.1_

- [x] 3. Implement StorageService with electron-store
  - [x] 3.1 Create StorageService class with generic get/set/delete methods
    - Implement electron-store initialization with schema validation
    - Implement methods for tasks, sessions, and settings persistence
    - Add corruption detection and error handling with backup creation
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_
  
  - [x] 3.2 Write property test for settings persistence round-trip
    - **Property 2: Settings Persistence Round-Trip**
    - **Validates: Requirements 1.5**
  
  - [x] 3.3 Write unit tests for storage error handling
    - Test corrupted storage recovery with default initialization
    - Test write failure retry logic
    - _Requirements: 16.5_

- [-] 4. Implement TimerService
  - [x] 4.1 Create TimerService class with state management
    - Implement timer state (currentSession, remainingTime, isRunning, isPaused)
    - Implement duration configuration with validation
    - Implement countdown logic with setInterval
    - Implement start, pause, resume, reset, skip operations
    - Add event callbacks for onTick and onComplete
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 3.1, 3.2, 3.3, 3.4, 3.5_
  
  - [x] 4.2 Write property tests for timer operations
    - **Property 1: Duration Range Validation**
    - **Property 6: Timer Start Initialization**
    - **Property 7: Pause Preserves Time**
    - **Property 8: Pause-Resume Round-Trip**
    - **Property 9: Reset Restores Initial State**
    - **Property 10: Skip Transitions Session Type**
    - **Validates: Requirements 1.2, 1.3, 1.4, 3.1, 3.2, 3.3, 3.4, 3.5**
  
  - [-] 4.3 Write property tests for time display and progress
    - **Property 3: Time Format Display**
    - **Property 4: Countdown Decrement**
    - **Property 5: Progress Calculation**
    - **Validates: Requirements 2.1, 2.2, 2.3**
  
  - [ ] 4.4 Write unit tests for timer edge cases
    - Test default durations (25/5/15 minutes)
    - Test boundary values (1 minute, 120 minutes)
    - Test timer completion at zero
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [-] 5. Implement AudioManager
  - [x] 5.1 Create AudioManager class with Web Audio API
    - Implement audio playback with volume control
    - Implement audio file validation for WAV, MP3, OGG formats
    - Add default notification sound file to assets
    - Implement stop functionality
    - _Requirements: 4.1, 4.2, 4.3, 4.4_
  
  - [ ] 5.2 Write property tests for audio validation
    - **Property 12: Audio Format Validation**
    - **Property 13: Volume Range Validation**
    - **Validates: Requirements 4.3, 4.4**
  
  - [ ] 5.3 Write unit tests for audio error handling
    - Test file not found fallback to default sound
    - Test playback failure handling
    - _Requirements: 4.2_

- [-] 6. Implement NotificationManager with Ubuntu integration
  - [x] 6.1 Create NotificationManager class using Electron notification API
    - Implement show and dismiss methods
    - Add Ubuntu system notification integration
    - Implement notification action handlers
    - Add system settings respect for volume and permissions
    - _Requirements: 5.1, 5.2, 5.3, 5.5, 17.2, 17.5_
  
  - [ ] 6.2 Write property tests for notification content
    - **Property 15: Notification Content Completeness**
    - **Property 16: Notification Dismissal**
    - **Validates: Requirements 5.2, 5.3, 5.5**
  
  - [ ] 6.3 Write unit tests for notification error handling
    - Test notification API unavailability fallback
    - Test permission denied handling
    - _Requirements: 17.2_

- [ ] 7. Implement AlarmService
  - [x] 7.1 Create AlarmService class integrating AudioManager and NotificationManager
    - Implement alarm configuration (audioEnabled, audioFile, volume)
    - Implement playAlarm and stopAlarm methods
    - Implement showNotification and dismissNotification methods
    - Implement snooze functionality with 3-attempt limit and 5-minute duration
    - Add snooze count tracking and reset logic
    - _Requirements: 4.1, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4_
  
  - [ ] 7.2 Write property tests for alarm behavior
    - **Property 11: Timer Completion Triggers Alarm**
    - **Property 14: Audio Disable Prevents Playback**
    - **Property 17: Snooze Timer Reset**
    - **Property 18: Snooze Limit Enforcement**
    - **Validates: Requirements 4.1, 4.5, 5.1, 6.2, 6.3, 6.4**
  
  - [ ] 7.3 Write unit tests for alarm integration
    - Test alarm trigger on timer completion
    - Test snooze count reset between sessions
    - _Requirements: 4.1, 6.1, 6.2_

- [ ] 8. Checkpoint - Ensure timer and alarm systems work correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Implement TaskService
  - [ ] 9.1 Create TaskService class with task management logic
    - Implement task CRUD operations (create, update, delete)
    - Implement task state management (completed, urgent flags)
    - Implement task reordering with drag-and-drop support
    - Implement Pomodoro count tracking (increment, manual adjustment)
    - Implement task selection for timer association
    - Implement task queries (getTasks, getUrgentTasks, getCompletedTasks)
    - Add automatic urgent task reordering to top of list
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.4, 9.1, 9.2, 9.3, 9.4, 9.5, 10.1, 10.2, 10.4_
  
  - [ ] 9.2 Write property tests for task operations
    - **Property 19: Task Description Length Validation**
    - **Property 20: Task Mutations Reflected in State**
    - **Property 22: Completion Toggle Round-Trip**
    - **Property 23: Urgent Tasks Filtering**
    - **Property 24: Urgent Flag Toggle**
    - **Property 25: Urgent Tasks Auto-Reorder**
    - **Property 26: Task Selection**
    - **Property 27: Pomodoro Count Increment**
    - **Property 28: Pomodoro Count Manual Adjustment**
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 8.4, 9.1, 9.3, 9.4, 9.5, 10.1, 10.2, 10.4**
  
  - [ ] 9.3 Write property tests for task persistence
    - **Property 21: Task Completion Persistence Round-Trip**
    - **Property 29: Task Association Persistence Round-Trip**
    - **Validates: Requirements 8.5, 10.5**
  
  - [ ] 9.4 Write unit tests for task edge cases
    - Test empty task list operations
    - Test task description at 500 character boundary
    - Test deletion with undo capability
    - _Requirements: 7.1, 7.3, 7.5_

- [ ] 10. Implement SessionService
  - [ ] 10.1 Create SessionService class for session tracking
    - Implement session recording with timestamp, duration, and task association
    - Implement session queries by date and date range
    - Implement focus time calculation (daily and weekly)
    - Implement session pruning for 90-day retention
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_
  
  - [ ] 10.2 Write property tests for session tracking
    - **Property 30: Session Recording Completeness**
    - **Property 31: Session Retention Period**
    - **Property 32: Session Date Range Queries**
    - **Property 33: Focus Time Aggregation**
    - **Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5**
  
  - [ ] 10.3 Write unit tests for session edge cases
    - Test session recording with null task ID
    - Test queries on empty session history
    - Test pruning logic with various date ranges
    - _Requirements: 12.1, 12.2_

- [ ] 11. Implement StatisticsService
  - [ ] 11.1 Create StatisticsService class for data aggregation
    - Implement daily statistics calculation (focus time, Pomodoro count, tasks completed)
    - Implement weekly statistics calculation with daily breakdown
    - Implement last 7 days statistics for charts
    - Implement current week summary calculation
    - Implement task completion counting and rate calculation
    - _Requirements: 13.1, 13.2, 13.3, 13.5, 14.1, 14.2, 14.3, 14.4_
  
  - [ ] 11.2 Write property tests for statistics calculations
    - **Property 34: Task Completion Counting**
    - **Property 35: Completion Rate Calculation**
    - **Property 36: Statistics Real-Time Update**
    - **Property 37: Chart Data Aggregation**
    - **Property 38: Current Week Summary Aggregation**
    - **Validates: Requirements 13.1, 13.2, 13.3, 13.5, 14.1, 14.2, 14.3, 14.4**
  
  - [ ] 11.3 Write unit tests for statistics edge cases
    - Test statistics with zero tasks
    - Test completion rate with no tasks (should return 0)
    - Test aggregation with 90 days of dense data
    - _Requirements: 13.3, 14.1, 14.2_

- [ ] 12. Checkpoint - Ensure all services are working correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 13. Implement i18n service and translations
  - [ ] 13.1 Set up i18next with language detection and switching
    - Configure i18next with Simplified Chinese and English translations
    - Implement system locale detection (zh_CN → Chinese, otherwise English)
    - Implement language switching with persistence
    - Create translation files for all UI text (static and dynamic)
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 18.6, 18.7, 18.8_
  
  - [ ] 13.2 Write property tests for i18n behavior
    - **Property 48: Language Switching Completeness**
    - **Property 49: Locale Detection**
    - **Property 50: Language Preference Persistence Round-Trip**
    - **Property 51: Translation Coverage Completeness**
    - **Validates: Requirements 18.3, 18.4, 18.5, 18.6, 18.7, 18.8**
  
  - [ ] 13.3 Write unit tests for translation edge cases
    - Test missing translation key fallback to English
    - Test language switching timing (< 500ms)
    - _Requirements: 18.3_

- [ ] 14. Implement Zustand store for application state
  - Create global store with slices for timer, tasks, sessions, UI, and settings
  - Implement store actions that call service methods
  - Implement store selectors for derived state
  - Connect store to StorageService for automatic persistence
  - _Requirements: 16.1, 16.2, 16.3_

- [ ] 14.1 Write property test for data persistence timing
  - **Property 43: Data Persistence Timing**
  - **Validates: Requirements 16.1, 16.2, 16.3**

- [ ] 15. Create styled-components theme with Morandi palette
  - Define Morandi color palette constants (dusty pink, sage green, muted blue, warm beige, soft gray)
  - Create ThemeProvider with anime-style design tokens (border radius, transitions, shadows)
  - Create global styles with soft rounded corners and delicate line art
  - Define animation keyframes for transitions (200-500ms durations)
  - _Requirements: 2.4, 11.1, 11.2, 11.3, 11.4, 11.5, 14.5_

- [ ] 16. Implement core UI components
  - [ ] 16.1 Create AnimeProgressRing component
    - Implement circular progress indicator with SVG
    - Add smooth animation for progress updates
    - Style with Morandi colors
    - _Requirements: 2.3, 2.4, 11.1, 11.4_
  
  - [ ] 16.2 Create TimerDisplay component
    - Display remaining time in MM:SS format
    - Update every second when timer is running
    - Show current session type
    - _Requirements: 2.1, 2.2_
  
  - [ ] 16.3 Create TimerControls component
    - Implement start, pause, resume, reset, skip buttons
    - Add hover effects with smooth transitions
    - Style with Morandi palette
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 11.3_
  
  - [ ] 16.4 Create TaskItem component
    - Display task description with completion checkbox
    - Show urgent badge when task is marked urgent
    - Display Pomodoro count
    - Add strikethrough effect for completed tasks
    - Implement completion animation
    - Support drag-and-drop reordering
    - _Requirements: 7.5, 8.1, 8.2, 8.3, 9.2, 10.3_
  
  - [ ] 16.5 Create NotificationPopup component
    - Display completed and next session types
    - Add dismiss and snooze action buttons
    - Style with Morandi palette and anime aesthetics
    - Implement entrance/exit animations
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 6.1_

- [ ] 16.6 Write unit tests for UI components
  - Test component rendering with various props
  - Test user interaction handlers
  - Test conditional rendering based on state
  - Test accessibility (ARIA labels, keyboard navigation)
  - _Requirements: 11.1, 11.2, 11.3_

- [ ] 17. Implement main application views
  - [ ] 17.1 Create TimerView
    - Compose TimerDisplay, AnimeProgressRing, and TimerControls
    - Connect to timer store
    - Display current session type
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5_
  
  - [ ] 17.2 Create TaskManagerView
    - Display scrollable task list with TaskItem components
    - Implement task creation form with 500 character limit and counter
    - Add urgent tasks section
    - Implement drag-and-drop reordering
    - Connect to task store
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.4, 9.1, 9.2, 9.3, 9.4, 9.5_
  
  - [ ] 17.3 Create StatisticsDashboardView
    - Implement line chart for daily focus time (last 7 days)
    - Implement bar chart for daily Pomodoro count (last 7 days)
    - Create summary cards for current week totals
    - Style charts with Morandi palette
    - Connect to statistics store
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_
  
  - [ ] 17.4 Create SettingsView
    - Add timer duration configuration inputs with validation
    - Add alarm settings (audio toggle, file selection, volume slider)
    - Add language selection dropdown
    - Implement audio test button
    - Connect to settings store
    - _Requirements: 1.2, 1.3, 1.4, 4.3, 4.4, 4.5, 18.1, 18.2_

- [ ] 17.5 Write integration tests for main views
  - Test timer view with complete Pomodoro cycle
  - Test task view with create, edit, delete, reorder operations
  - Test statistics view with session data
  - Test settings view with configuration changes
  - _Requirements: 1.1, 3.1, 7.1, 14.1_

- [ ] 18. Implement Mini Mode functionality
  - [ ] 18.1 Create MiniModeWindow component
    - Display compact timer (max 300x150 pixels)
    - Show countdown and session type only
    - Implement always-on-top window behavior
    - Add draggable window positioning
    - _Requirements: 15.2, 15.3, 15.4, 15.5_
  
  - [ ] 18.2 Implement mini mode toggle in main application
    - Add mini mode toggle button
    - Implement window state transition (full ↔ mini)
    - Persist mini mode position
    - _Requirements: 15.1, 15.6_
  
  - [ ] 18.3 Write property tests for mini mode
    - **Property 39: Mini Mode Toggle**
    - **Property 40: Mini Mode Window Dimensions**
    - **Property 41: Mini Mode Position Persistence**
    - **Property 42: Mini Mode Round-Trip**
    - **Validates: Requirements 15.1, 15.3, 15.5, 15.6**

- [ ] 19. Implement App container and routing
  - Create main App component with view navigation
  - Implement view switching (timer, tasks, statistics, settings)
  - Connect all views to Zustand store
  - Wrap with ThemeProvider and i18n provider
  - _Requirements: 11.5, 18.3_

- [ ] 20. Implement Electron main process
  - [ ] 20.1 Set up main process with window management
    - Create main window with appropriate dimensions
    - Implement IPC handlers for mini mode window creation
    - Add Ubuntu desktop entry file
    - Configure window decorations for Ubuntu themes
    - _Requirements: 15.4, 17.1, 17.3, 17.4_
  
  - [ ] 20.2 Integrate services with Electron APIs
    - Connect NotificationManager to Electron notification API
    - Connect AudioManager to system audio
    - Connect StorageService to electron-store
    - Implement system volume respect
    - _Requirements: 17.2, 17.5_
  
  - [ ] 20.3 Write unit tests for Electron integration
    - Test window creation and management
    - Test IPC communication
    - Test desktop entry file format
    - _Requirements: 17.4_

- [ ] 21. Checkpoint - Ensure complete application works end-to-end
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 22. Wire timer completion to session recording
  - Connect TimerService onComplete callback to SessionService
  - Implement automatic session recording on work session completion
  - Connect session recording to task Pomodoro count increment
  - Ensure statistics update in real-time
  - _Requirements: 10.2, 12.1, 13.5_

- [ ] 23. Wire timer completion to alarm system
  - Connect TimerService onComplete callback to AlarmService
  - Implement alarm trigger on timer reaching zero
  - Connect snooze action to timer restart with 5-minute duration
  - Implement snooze count reset on new session start
  - _Requirements: 4.1, 5.1, 6.1, 6.2_

- [ ] 24. Implement application startup sequence
  - [ ] 24.1 Create startup initialization logic
    - Load persisted data from StorageService
    - Initialize all services with loaded settings
    - Detect and set initial language based on system locale
    - Handle storage corruption with error notification
    - Ensure startup completes within 3 seconds
    - _Requirements: 16.4, 16.5, 18.4, 18.6_
  
  - [ ] 24.2 Write property tests for startup behavior
    - **Property 44: Application Startup Loading Time**
    - **Property 45: Storage Corruption Handling**
    - **Validates: Requirements 16.4, 16.5**
  
  - [ ] 24.3 Write integration tests for complete workflows
    - Test complete Pomodoro cycle with task association
    - Test settings persistence across restart
    - Test language switching and persistence
    - Test mini mode state persistence
    - _Requirements: 1.5, 10.5, 15.6, 18.5_

- [ ] 25. Implement Ubuntu platform integration
  - [ ] 25.1 Add Ubuntu-specific features
    - Integrate with Ubuntu system notifications
    - Respect Ubuntu system sound settings
    - Support Ubuntu desktop environment themes
    - Test on GNOME, KDE Plasma, and XFCE
    - _Requirements: 17.2, 17.3, 17.5_
  
  - [ ] 25.2 Write property tests for Ubuntu integration
    - **Property 46: Ubuntu Notification Integration**
    - **Property 47: System Volume Respect**
    - **Validates: Requirements 17.2, 17.5**
  
  - [ ] 25.3 Write platform compatibility tests
    - Test on Ubuntu 20.04 LTS
    - Test on Ubuntu 22.04 LTS
    - Test on Ubuntu 23.10
    - _Requirements: 17.1_

- [ ] 26. Final checkpoint - Complete testing and validation
  - Run full test suite (unit, property-based, integration)
  - Verify all 51 correctness properties pass
  - Test application on Ubuntu 20.04, 22.04, and 23.10
  - Verify accessibility with screen reader (Orca)
  - Test keyboard-only navigation
  - Verify performance metrics (startup < 3s, persistence < 1s, language switch < 500ms)
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional testing tasks and can be skipped for faster MVP delivery
- Each task references specific requirements for traceability
- Property-based tests validate universal correctness properties from the design document
- Unit tests validate specific examples, edge cases, and error handling
- Integration tests validate end-to-end workflows across multiple services
- The implementation uses TypeScript throughout as specified in the design document
- All UI components use the Morandi color palette and anime-style design principles
- Data persistence happens automatically within 1 second of any mutation
- The application supports bilingual interface (Simplified Chinese and English)
- Mini mode provides a compact floating window for timer monitoring
- Session history is retained for 90 days with automatic pruning
