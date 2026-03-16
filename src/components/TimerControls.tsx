import React from 'react';
import styled from 'styled-components';
import { useStore } from '@/stores/useStore';
import { useTranslation } from 'react-i18next';

const Container = styled.div`
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
`;

const Button = styled.button`
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  background-color: ${props => props.theme?.colors?.mutedBlue || '#9EADC8'};
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 200ms ease-in-out;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  }
  
  &:active {
    transform: translateY(0);
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

const TimerControls: React.FC = () => {
  const { t } = useTranslation();
  const { timer, startTimer, pauseTimer, resumeTimer, resetTimer, skipTimer } = useStore();

  return (
    <Container>
      {!timer.isRunning && !timer.isPaused && (
        <Button onClick={startTimer}>{t('timer.start')}</Button>
      )}
      
      {timer.isRunning && !timer.isPaused && (
        <Button onClick={pauseTimer}>{t('timer.pause')}</Button>
      )}
      
      {timer.isPaused && (
        <Button onClick={resumeTimer}>{t('timer.resume')}</Button>
      )}
      
      <Button onClick={resetTimer} disabled={!timer.isRunning && !timer.isPaused}>
        {t('timer.reset')}
      </Button>
      
      <Button onClick={skipTimer}>{t('timer.skip')}</Button>
    </Container>
  );
};

export default TimerControls;
