# Installation Guide

## Prerequisites

- Node.js 18+ 
- npm 9+
- Ubuntu 20.04 LTS or later

## Installation Steps

1. Clone or navigate to the project directory:
```bash
cd pomodoro-timer
```

2. Install dependencies:
```bash
npm install --legacy-peer-deps
```

3. Run in development mode:
```bash
npm run dev
```

4. In a separate terminal, start Electron:
```bash
npm run build:main
npm start
```

## Build for Production

```bash
npm run build
```

This will create a distributable package in the `dist` directory.

## Running Tests

```bash
npm test
```

## Linting

```bash
npm run lint
```

## Type Checking

```bash
npm run type-check
```

## Project Structure

```
pomodoro-timer/
├── src/
│   ├── main/          # Electron main process
│   ├── renderer/      # React application
│   ├── services/      # Business logic services
│   ├── stores/        # Zustand state management
│   ├── components/    # React components
│   ├── types/         # TypeScript type definitions
│   ├── i18n/          # Internationalization
│   └── assets/        # Static assets
├── dist/              # Build output
├── package.json       # Dependencies and scripts
├── tsconfig.json      # TypeScript configuration
├── vite.config.ts     # Vite configuration
├── jest.config.js     # Jest testing configuration
└── .eslintrc.json     # ESLint configuration
```

## Troubleshooting

### Electron Installation Issues

If you encounter issues installing Electron, try:
```bash
npm install electron --legacy-peer-deps
```

### Permission Issues on Ubuntu

If you get permission errors, ensure you have the necessary permissions:
```bash
sudo chown -R $USER:$USER ~/.npm
```

### Development Server Not Starting

Make sure port 5173 is not in use:
```bash
lsof -i :5173
```

## Next Steps

After installation, you can start implementing the tasks from the task list:
1. Implement core services (TimerService, TaskService, etc.)
2. Create UI components
3. Wire everything together
4. Test and refine

Refer to `.kiro/specs/pomodoro-timer/tasks.md` for the complete implementation plan.
