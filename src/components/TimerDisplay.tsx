import React from 'react';
import styled from 'styled-components';
import { useStore } from '@/stores/useStore';
import { useTranslation } from 'react-i18next';

const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
`;

const SessionLabel = styled.div`
  font-size: 20px;
  color: ${props => props.theme?.colors?.text || '#5A5A5A'};
  font-weight: 500;
`;

const TimeDisplay = styled.div`
  font-size: 72px;
  font-weight: 300;
  color: ${props => props.theme?.colors?.text || '#5A5A5A'};
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.05em;
`;

const TimerDisplay: React.FC = () => {
  const { t } = useTranslation();
  const { timer } = useStore();

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getSessionLabel = () => {
    switch (timer.currentSession) {
      case 'work':
        return t('timer.work');
      case 'shortBreak':
        return t('timer.shortBreak');
      case 'longBreak':
        return t('timer.longBreak');
      default:
        return '';
    }
  };

  return (
    <Container>
      <SessionLabel>{getSessionLabel()}</SessionLabel>
      <TimeDisplay>{formatTime(timer.remainingTime)}</TimeDisplay>
    </Container>
  );
};

export default TimerDisplay;
