import React, { useState, useEffect } from 'react';
import { playCoin, playBounce } from '../services/soundEngine';

const STORAGE_KEY = 'NEON_ARCADE_LEADERBOARD_V1';

const DEFAULT_SCORES = [
  { name: 'NEO', score: 25400, game: 'Cyber Striker' },
  { name: 'TRN', score: 19800, game: 'Cyber Striker' },
  { name: 'AKS', score: 16500, game: 'Neon Shatter' },
  { name: 'GEM', score: 14200, game: 'Hyper Snake' },
  { name: 'CYB', score: 11000, game: 'Cyber Striker' }
];

export function getLeaderboard() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : DEFAULT_SCORES;
  } catch (e) {
    return DEFAULT_SCORES;
  }
}

export function saveScoreToLeaderboard(name, score, game) {
  const current = getLeaderboard();
  const updated = [...current, { name: name.toUpperCase(), score, game }]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error(e);
  }
  return updated;
}

export default function Leaderboard({ pendingScore, onScoreSubmitted }) {
  const [scores, setScores] = useState([]);
  const [initials, setInitials] = useState(['A', 'A', 'A']);
  const [activeCharIndex, setActiveCharIndex] = useState(0);

  useEffect(() => {
    setScores(getLeaderboard());
  }, []);

  const handleCharChange = (dir) => {
    playBounce();
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    setInitials(prev => {
      const copy = [...prev];
      const currIdx = chars.indexOf(copy[activeCharIndex]);
      let nextIdx = currIdx + dir;
      if (nextIdx < 0) nextIdx = chars.length - 1;
      if (nextIdx >= chars.length) nextIdx = 0;
      copy[activeCharIndex] = chars[nextIdx];
      return copy;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!pendingScore) return;
    playCoin();
    const nameStr = initials.join('');
    const newScores = saveScoreToLeaderboard(nameStr, pendingScore.score, pendingScore.gameName);
    setScores(newScores);
    if (onScoreSubmitted) onScoreSubmitted();
  };

  return (
    <div className="w-full max-w-xl bg-slate-900/90 border-2 border-neon-pink/60 rounded-xl p-6 shadow-neon-pink backdrop-blur-md">
      <div className="text-center mb-6">
        <h2 className="font-arcade text-2xl sm:text-3xl neon-text-pink mb-2">HALL OF FAME</h2>
        <p className="font-chakra text-cyan-300 text-xs sm:text-sm">HIGH SCORE LEADERBOARD</p>
      </div>

      {/* New High Score Input Modal */}
      {pendingScore && (
        <form onSubmit={handleSubmit} className="bg-slate-950 border-2 border-neon-yellow/70 rounded-lg p-5 mb-6 text-center animate-pulse">
          <div className="font-arcade text-xs text-neon-yellow mb-2">NEW HIGH SCORE DETECTED!</div>
          <div className="font-arcade text-2xl text-white mb-4">{pendingScore.score} PTS</div>

          <div className="flex items-center justify-center gap-3 mb-4">
            {initials.map((char, idx) => (
              <div key={idx} className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => { setActiveCharIndex(idx); handleCharChange(1); }}
                  className="text-neon-cyan hover:text-white mb-1"
                >▲</button>
                <div 
                  onClick={() => setActiveCharIndex(idx)}
                  className={`w-12 h-14 border-2 flex items-center justify-center font-arcade text-2xl cursor-pointer ${
                    activeCharIndex === idx ? 'border-neon-pink bg-neon-pink/20 text-white' : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  {char}
                </div>
                <button
                  type="button"
                  onClick={() => { setActiveCharIndex(idx); handleCharChange(-1); }}
                  className="text-neon-cyan hover:text-white mt-1"
                >▼</button>
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-3 font-arcade text-xs bg-neon-yellow text-slate-950 rounded font-bold shadow-neon-yellow hover:bg-white transition-colors"
          >
            ENTER INITIALS & SUBMIT
          </button>
        </form>
      )}

      {/* High Score Table */}
      <div className="overflow-hidden rounded-lg border border-slate-800">
        <table className="w-full text-left font-chakra text-sm">
          <thead className="bg-slate-950 text-slate-400 font-orbitron text-xs">
            <tr>
              <th className="px-4 py-3">RANK</th>
              <th className="px-4 py-3">NAME</th>
              <th className="px-4 py-3">GAME</th>
              <th className="px-4 py-3 text-right">SCORE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {scores.map((item, idx) => (
              <tr key={idx} className={idx === 0 ? 'bg-amber-500/10 text-amber-300 font-bold' : 'text-slate-200'}>
                <td className="px-4 py-3 font-arcade text-xs">
                  {idx === 0 ? '🥇 1ST' : idx === 1 ? '🥈 2ND' : idx === 2 ? '🥉 3RD' : `${idx + 1}TH`}
                </td>
                <td className="px-4 py-3 font-arcade text-sm tracking-widest text-neon-pink">{item.name}</td>
                <td className="px-4 py-3 text-xs text-cyan-400">{item.game}</td>
                <td className="px-4 py-3 text-right font-orbitron font-bold text-neon-yellow">
                  {item.score.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
