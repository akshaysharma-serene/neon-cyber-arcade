import React from 'react';
import { Volume2, VolumeX, Monitor, Disc, Trophy, Rocket, Shield, Crosshair } from 'lucide-react';
import { playCoin, setMuted, getMuted } from '../services/soundEngine';

export default function ArcadeCabinet({ 
  children, 
  activeGame, 
  onSelectGame, 
  credits, 
  onInsertCoin,
  isMuted,
  onToggleMute,
  crtEnabled,
  onToggleCrt
}) {
  return (
    <div className="flex flex-col items-center justify-center w-full max-w-4xl mx-auto py-4 px-2 sm:px-6">
      
      {/* 1. Neon Arcade Marquee Banner */}
      <div className="w-full bg-slate-900 border-4 border-neon-pink rounded-t-2xl p-4 shadow-neon-pink flex items-center justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-neon-pink/10 via-neon-cyan/10 to-neon-purple/10 animate-pulse pointer-events-none" />
        
        <div className="flex items-center gap-3 z-10">
          <div className="w-10 h-10 rounded-full bg-neon-pink/20 border border-neon-pink flex items-center justify-center text-neon-pink animate-bounce">
            🕹️
          </div>
          <div>
            <h1 className="font-arcade text-lg sm:text-2xl neon-text-pink tracking-wider">
              NEON CYBER-ARCADE
            </h1>
            <p className="font-chakra text-xs text-cyan-300">
              1984 VINTAGE CABINET • SYSTEM v2.0
            </p>
          </div>
        </div>

        {/* System Controls */}
        <div className="flex items-center gap-2 z-10">
          <button
            onClick={onToggleCrt}
            title="Toggle CRT Scanline Effect"
            className={`p-2.5 rounded-lg border transition-all ${
              crtEnabled ? 'border-neon-cyan bg-neon-cyan/20 text-neon-cyan shadow-neon-cyan' : 'border-slate-700 text-slate-500 bg-slate-800'
            }`}
          >
            <Monitor className="w-5 h-5" />
          </button>

          <button
            onClick={onToggleMute}
            title={isMuted ? "Unmute Sound" : "Mute Sound"}
            className={`p-2.5 rounded-lg border transition-all ${
              !isMuted ? 'border-neon-pink bg-neon-pink/20 text-neon-pink shadow-neon-pink' : 'border-slate-700 text-slate-500 bg-slate-800'
            }`}
          >
            {!isMuted ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* 2. Game Selection Navigation Bar */}
      <div className="w-full bg-slate-950 border-x-4 border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onSelectGame('STRIKER')}
            className={`px-4 py-2 rounded-lg font-orbitron text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              activeGame === 'STRIKER' 
                ? 'bg-neon-pink text-white shadow-neon-pink border border-white' 
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <Rocket className="w-4 h-4" /> CYBER STRIKER
          </button>

          <button
            onClick={() => onSelectGame('SHATTER')}
            className={`px-4 py-2 rounded-lg font-orbitron text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              activeGame === 'SHATTER' 
                ? 'bg-neon-cyan text-slate-950 shadow-neon-cyan border border-white' 
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" /> NEON SHATTER
          </button>

          <button
            onClick={() => onSelectGame('SNAKE')}
            className={`px-4 py-2 rounded-lg font-orbitron text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              activeGame === 'SNAKE' 
                ? 'bg-neon-purple text-white shadow-neon-purple border border-white' 
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <Crosshair className="w-4 h-4" /> HYPER SNAKE
          </button>

          <button
            onClick={() => onSelectGame('LEADERBOARD')}
            className={`px-4 py-2 rounded-lg font-orbitron text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              activeGame === 'LEADERBOARD' 
                ? 'bg-neon-yellow text-slate-950 shadow-neon-yellow border border-white' 
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4" /> LEADERBOARD
          </button>
        </div>

        {/* Insert Coin Slot & Credits */}
        <div className="flex items-center gap-3">
          <div className="font-arcade text-xs text-neon-yellow">
            CREDITS: <span className="text-white text-sm">{credits}</span>
          </div>

          <button
            onClick={() => {
              playCoin();
              onInsertCoin();
            }}
            className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-arcade text-xs rounded border border-yellow-200 shadow-md hover:scale-105 active:scale-95 transition-transform"
          >
            🪙 INSERT COIN ($0.25)
          </button>
        </div>
      </div>

      {/* 3. Main Display Screen Area */}
      <div className={`w-full bg-slate-950 border-x-4 border-b-4 border-slate-800 p-2 sm:p-4 shadow-crt-glow ${crtEnabled ? 'crt-overlay' : ''}`}>
        {children}
      </div>

      {/* 4. Lower Arcade Cabinet Deck & Physical Controls */}
      <div className="w-full bg-gradient-to-b from-slate-900 via-slate-950 to-black border-4 border-slate-800 rounded-b-2xl p-6 flex flex-wrap items-center justify-between gap-6 shadow-2xl relative">
        <div className="absolute inset-0 bg-gradient-to-t from-neon-cyan/5 to-transparent pointer-events-none" />

        {/* Left: Interactive Arcade Joystick Graphic */}
        <div className="flex items-center gap-4">
          <div className="w-24 h-24 rounded-full bg-slate-900 border-4 border-slate-700 flex items-center justify-center shadow-inner relative">
            <div className="w-12 h-12 rounded-full joystick-ball flex items-center justify-center cursor-pointer hover:scale-110 active:scale-90 transition-transform">
              <div className="w-4 h-4 rounded-full bg-white/40" />
            </div>
          </div>
          <div className="hidden sm:block text-xs font-chakra text-slate-400">
            <p className="font-bold text-cyan-300">JOYSTICK CONTROLS</p>
            <p>Use Keyboard WASD or Arrow keys</p>
          </div>
        </div>

        {/* Right: Arcade Push Buttons */}
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-center">
            <div className="w-14 h-14 arcade-btn arcade-btn-red text-white text-xs font-arcade">
              A
            </div>
            <span className="text-[10px] font-orbitron text-slate-400 mt-1">FIRE</span>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-14 h-14 arcade-btn arcade-btn-blue text-white text-xs font-arcade">
              B
            </div>
            <span className="text-[10px] font-orbitron text-slate-400 mt-1">BOMB</span>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-14 h-14 arcade-btn arcade-btn-yellow text-slate-950 text-xs font-arcade">
              C
            </div>
            <span className="text-[10px] font-orbitron text-slate-400 mt-1">SPECIAL</span>
          </div>
        </div>
      </div>
    </div>
  );
}
