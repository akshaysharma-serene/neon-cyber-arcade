import React, { useRef, useEffect, useState, useCallback } from 'react';
import { playPowerup, playBounce, playExplosion, playGameOver } from '../services/soundEngine';

const GRID_SIZE = 25;
const CELL_SIZE = 24;
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE; // 600x600

export default function HyperSnake({ onGameOver, onScoreUpdate, isAudioMuted }) {
  const canvasRef = useRef(null);
  const [gameState, setGameState] = useState('TITLE');
  const [score, setScore] = useState(0);
  const [length, setLength] = useState(3);
  const [speed, setSpeed] = useState(120);

  const gameRef = useRef({
    snake: [{ x: 12, y: 12 }, { x: 11, y: 12 }, { x: 10, y: 12 }],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 18, y: 12, type: 'NORMAL' },
    drones: [],
    portals: [
      { x: 3, y: 3, target: { x: 21, y: 21 }, color: '#00f3ff' },
      { x: 21, y: 21, target: { x: 3, y: 3 }, color: '#00f3ff' }
    ],
    particles: [],
    score: 0,
    intervalId: null
  });

  const spawnFood = useCallback(() => {
    let x, y;
    const g = gameRef.current;
    while (true) {
      x = Math.floor(Math.random() * GRID_SIZE);
      y = Math.floor(Math.random() * GRID_SIZE);
      const hitSnake = g.snake.some(s => s.x === x && s.y === y);
      if (!hitSnake) break;
    }

    const types = ['NORMAL', 'GOLDEN', 'SPEED'];
    const foodType = types[Math.floor(Math.random() * types.length)];
    g.food = { x, y, type: foodType };
  }, []);

  const resetGame = useCallback(() => {
    const g = gameRef.current;
    g.snake = [{ x: 12, y: 12 }, { x: 11, y: 12 }, { x: 10, y: 12 }];
    g.dir = { x: 1, y: 0 };
    g.nextDir = { x: 1, y: 0 };
    g.score = 0;
    g.particles = [];

    setScore(0);
    setLength(3);
    spawnFood();
    setGameState('PLAYING');
  }, [spawnFood]);

  // Main Loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const timer = setInterval(() => {
      const g = gameRef.current;
      g.dir = g.nextDir;

      const head = { x: g.snake[0].x + g.dir.x, y: g.snake[0].y + g.dir.y };

      // Wall Wrapping / Teleport
      if (head.x < 0) head.x = GRID_SIZE - 1;
      if (head.x >= GRID_SIZE) head.x = 0;
      if (head.y < 0) head.y = GRID_SIZE - 1;
      if (head.y >= GRID_SIZE) head.y = 0;

      // Portal Collisions
      g.portals.forEach(p => {
        if (head.x === p.x && head.y === p.y) {
          playBounce();
          head.x = p.target.x;
          head.y = p.target.y;
        }
      });

      // Self Collision Check
      const selfHit = g.snake.some(s => s.x === head.x && s.y === head.y);
      if (selfHit) {
        playGameOver();
        setGameState('GAMEOVER');
        if (onGameOver) onGameOver(g.score);
        return;
      }

      g.snake.unshift(head);

      // Food Collision Check
      if (head.x === g.food.x && head.y === g.food.y) {
        playPowerup();
        const pts = g.food.type === 'GOLDEN' ? 300 : g.food.type === 'SPEED' ? 200 : 100;
        g.score += pts;
        setScore(g.score);
        setLength(g.snake.length);
        if (onScoreUpdate) onScoreUpdate(g.score);

        spawnFood();
      } else {
        g.snake.pop();
      }

      // Render
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#060812';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Grid Lines
      ctx.strokeStyle = 'rgba(0, 243, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
        ctx.stroke();
      }

      // Render Portals
      g.portals.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc((p.x + 0.5) * CELL_SIZE, (p.y + 0.5) * CELL_SIZE, CELL_SIZE * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Render Food
      ctx.fillStyle = g.food.type === 'GOLDEN' ? '#ffe600' : g.food.type === 'SPEED' ? '#ff007f' : '#00ff66';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 12;
      ctx.fillRect(g.food.x * CELL_SIZE + 2, g.food.y * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
      ctx.shadowBlur = 0;

      // Render Snake Body
      g.snake.forEach((seg, idx) => {
        const alpha = 1 - (idx / g.snake.length) * 0.6;
        ctx.fillStyle = idx === 0 ? '#00f3ff' : `rgba(176, 38, 255, ${alpha})`;
        ctx.shadowColor = '#00f3ff';
        ctx.shadowBlur = idx === 0 ? 15 : 0;

        ctx.fillRect(seg.x * CELL_SIZE + 1, seg.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
        ctx.shadowBlur = 0;
      });

    }, speed);

    return () => clearInterval(timer);
  }, [gameState, spawnFood, speed, onGameOver, onScoreUpdate]);

  // Key Bindings
  useEffect(() => {
    const handleKeyDown = (e) => {
      const g = gameRef.current;
      if ((e.code === 'ArrowUp' || e.code === 'KeyW') && g.dir.y !== 1) g.nextDir = { x: 0, y: -1 };
      if ((e.code === 'ArrowDown' || e.code === 'KeyS') && g.dir.y !== -1) g.nextDir = { x: 0, y: 1 };
      if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && g.dir.x !== 1) g.nextDir = { x: -1, y: 0 };
      if ((e.code === 'ArrowRight' || e.code === 'KeyD') && g.dir.x !== -1) g.nextDir = { x: 1, y: 0 };
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="relative flex flex-col items-center justify-center w-full max-w-[600px] mx-auto select-none">
      <div className="w-full bg-slate-900 border-b border-neon-cyan/40 px-4 py-2 flex justify-between font-orbitron text-xs text-cyan-300">
        <div>SCORE: <span className="text-white font-bold">{score}</span></div>
        <div>SNAKE LENGTH: <span className="text-neon-pink font-bold">{length}</span></div>
      </div>

      <div className="relative w-full aspect-square crt-overlay bg-black border-2 border-cyan-500/30">
        <canvas ref={canvasRef} width={CANVAS_SIZE} height={CANVAS_SIZE} className="w-full h-full object-contain" />

        {gameState === 'TITLE' && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center z-20">
            <h1 className="font-arcade text-3xl neon-text-cyan mb-4">HYPER SNAKE 2088</h1>
            <p className="font-chakra text-cyan-300 text-sm mb-6 max-w-sm">Navigate the cyber grid, collect energy data, and warp through neon portals!</p>
            <button onClick={resetGame} className="px-6 py-3 font-arcade text-xs bg-neon-cyan text-slate-950 font-bold rounded-full shadow-neon-cyan hover:scale-105">
              START GAME
            </button>
          </div>
        )}

        {gameState === 'GAMEOVER' && (
          <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center z-20">
            <h2 className="font-arcade text-3xl text-red-500 mb-4">GRID OVERFLOW</h2>
            <div className="font-arcade text-xl text-neon-yellow mb-6">FINAL SCORE: {score}</div>
            <button onClick={resetGame} className="px-6 py-3 font-arcade text-xs bg-neon-cyan text-slate-950 font-bold rounded-full shadow-neon-cyan">
              RETRY
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
