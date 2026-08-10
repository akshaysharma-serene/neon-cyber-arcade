import React, { useState } from 'react';
import ArcadeCabinet from './components/ArcadeCabinet';
import CyberStriker from './games/CyberStriker';
import NeonShatter from './games/NeonShatter';
import HyperSnake from './games/HyperSnake';
import Leaderboard from './components/Leaderboard';
import { setMuted } from './services/soundEngine';

export default function App() {
  const [activeGame, setActiveGame] = useState('STRIKER'); // STRIKER, SHATTER, SNAKE, LEADERBOARD
  const [credits, setCredits] = useState(2);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [crtEnabled, setCrtEnabled] = useState(true);
  const [pendingScore, setPendingScore] = useState(null);

  const handleToggleMute = () => {
    const nextState = !isAudioMuted;
    setIsAudioMuted(nextState);
    setMuted(nextState);
  };

  const handleInsertCoin = () => {
    setCredits(prev => prev + 1);
  };

  const handleGameOver = (finalScore, gameName) => {
    if (finalScore > 500) {
      setPendingScore({ score: finalScore, gameName: gameName || 'Cyber Striker' });
      setActiveGame('LEADERBOARD');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-2 sm:p-6 relative overflow-hidden">
      
      {/* Background Cyber Glow Effects */}
      <div className="absolute top-1/4 left-10 w-96 h-96 bg-neon-pink/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-10 w-96 h-96 bg-neon-cyan/10 rounded-full blur-3xl pointer-events-none" />

      {/* Arcade Cabinet Container */}
      <ArcadeCabinet
        activeGame={activeGame}
        onSelectGame={setActiveGame}
        credits={credits}
        onInsertCoin={handleInsertCoin}
        isMuted={isAudioMuted}
        onToggleMute={handleToggleMute}
        crtEnabled={crtEnabled}
        onToggleCrt={() => setCrtEnabled(prev => !prev)}
      >
        {activeGame === 'STRIKER' && (
          <CyberStriker
            credits={credits}
            isAudioMuted={isAudioMuted}
            onGameOver={(score) => handleGameOver(score, 'Cyber Striker')}
          />
        )}

        {activeGame === 'SHATTER' && (
          <NeonShatter
            isAudioMuted={isAudioMuted}
            onGameOver={(score) => handleGameOver(score, 'Neon Shatter')}
          />
        )}

        {activeGame === 'SNAKE' && (
          <HyperSnake
            isAudioMuted={isAudioMuted}
            onGameOver={(score) => handleGameOver(score, 'Hyper Snake')}
          />
        )}

        {activeGame === 'LEADERBOARD' && (
          <Leaderboard
            pendingScore={pendingScore}
            onScoreSubmitted={() => setPendingScore(null)}
          />
        )}
      </ArcadeCabinet>

      {/* Footer info */}
      <footer className="mt-4 font-chakra text-xs text-slate-500 text-center">
        NEON CYBER-ARCADE • BUILT WITH REACT, VITE & HTML5 CANVAS • RUNNING LOCALLY
      </footer>
    </div>
  );
}
