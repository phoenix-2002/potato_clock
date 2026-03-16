# Pomodoro Timer

An anime-style Pomodoro timer application for Ubuntu, featuring a Morandi color palette and comprehensive time management functionalities.

## Features

- ⏱️ Customizable Pomodoro timer (work sessions, short breaks, long breaks)
- 📋 Task management with urgent tagging
- 📊 Statistics dashboard with productivity tracking
- 🔔 Audible and visual alarm notifications
- 🌐 Bilingual support (English and Simplified Chinese)
- 🎨 Anime-inspired UI with Morandi color palette
- 📱 Mini mode for compact display

## Tech Stack

- **Framework**: Electron + React + TypeScript
- **State Management**: Zustand
- **Styling**: styled-components
- **Charts**: Chart.js
- **i18n**: i18next
- **Storage**: electron-store

## Development

### Prerequisites

- Node.js 18+ 
- npm 9+

### Installation

```bash
npm install
```

### Running in Development

```bash
npm run dev
```

### Building

```bash
npm run build
```

### Testing

```bash
npm test
```

## Project Structure

```
src/
├── main/          # Electron main process
├── renderer/      # React application
├── services/      # Business logic services
├── stores/        # Zustand state management
├── components/    # React components
├── types/         # TypeScript type definitions
├── i18n/          # Internationalization
└── assets/        # Static assets
```

## Requirements

- Ubuntu 20.04 LTS or later
- Compatible with GNOME, KDE Plasma, and XFCE desktop environments

## License

MIT
