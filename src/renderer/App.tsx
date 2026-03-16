import React from 'react';
import { ThemeProvider } from 'styled-components';
import { MorandiTheme } from './theme';
import TimerDisplay from '@/components/TimerDisplay';
import TimerControls from '@/components/TimerControls';
import styled from 'styled-components';

const AppContainer = styled.div`
  min-height: 100vh;
  background-color: ${props => props.theme.colors.background};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
`;

const TimerCard = styled.div`
  background: white;
  border-radius: 24px;
  padding: 48px;
  box-shadow: 0 8px 24px rgba(90, 90, 90, 0.1);
  display: flex;
  flex-direction: column;
  gap: 32px;
  min-width: 400px;
`;

const App: React.FC = () => {
  return (
    <ThemeProvider theme={MorandiTheme}>
      <AppContainer>
        <TimerCard>
          <TimerDisplay />
          <TimerControls />
        </TimerCard>
      </AppContainer>
    </ThemeProvider>
  );
};

export default App;
