import React, { useRef, useEffect, useState, useCallback } from 'react';
import { playLaser, playExplosion, playPowerup, playBounce, playGameOver } from '../services/soundEngine';

const CANVAS_WIDTH = 700;
const CANVAS_HEIGHT = 750;

export default function NeonShatter({ onGameOver, onScoreUpdate, isAudioMuted }) {
  const canvasRef = useRef(null);
  const [gameState, setGameState] = useState('TITLE'); // TITLE, PLAYING, GAMEOVER
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);

  const gameRef = useRef({
    paddle: { x: CANVAS_WIDTH / 2 - 55, width: 110, height: 16, speed: 8 },
    balls: [],
    bricks: [],
    particles: [],
    powerups: [],
    lasers: [],
    hasLaser: false,
    keys: {},
    mouse: { x: CANVAS_WIDTH / 2 },
    score: 0,
    lives: 3,
    level: 1,
    animFrameId: null
  });

  // Create Brick Layout for Level
  const initBricks = useCallback((lvl) => {
    const bricks = [];
    const rows = Math.min(4 + lvl, 8);
    const cols = 9;
    const padding = 6;
    const offsetTop = 70;
    const offsetLeft = 25;
    const brickWidth = (CANVAS_WIDTH - offsetLeft * 2 - (cols - 1) * padding) / cols;
    const brickHeight = 24;

    const colors = ['#ff007f', '#00f3ff', '#ffe600', '#00ff66', '#b026ff'];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Skip some slots for cool patterns
        if (lvl > 1 && (r + c) % 5 === 0 && Math.random() > 0.4) continue;

        let hp = 1;
        let isExplosive = false;
        let isLaserBrick = false;
        let color = colors[r % colors.length];

        if (r === 0 && lvl >= 2) {
          hp = 2;
          color = '#e2e8f0';
        }
        if (Math.random() < 0.1) {
          isExplosive = true;
          color = '#ff6600';
        }

        bricks.push({
          x: offsetLeft + c * (brickWidth + padding),
          y: offsetTop + r * (brickHeight + padding),
          width: brickWidth,
          height: brickHeight,
          hp,
          maxHp: hp,
          color,
          isExplosive,
          points: hp * 100
        });
      }
    }
    gameRef.current.bricks = bricks;
  }, []);

  // Reset Ball on Paddle
  const resetBall = () => {
    const p = gameRef.current.paddle;
    gameRef.current.balls = [{
      x: p.x + p.width / 2,
      y: CANVAS_HEIGHT - 65,
      vx: (Math.random() - 0.5) * 6,
      vy: -7,
      radius: 8,
      speed: 7
    }];
  };

  // Start Game
  const resetGame = useCallback(() => {
    const g = gameRef.current;
    g.score = 0;
    g.lives = 3;
    g.level = 1;
    g.hasLaser = false;
    g.particles = [];
    g.powerups = [];
    g.lasers = [];

    setScore(0);
    setLives(3);
    setLevel(1);

    initBricks(1);
    resetBall();
    setGameState('PLAYING');
  }, [initBricks]);

  // Create Explosion Particles
  const createExplosion = (x, y, color) => {
    for (let i = 0; i < 15; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 1;
      gameRef.current.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 4 + 2,
        color,
        alpha: 1
      });
    }
  };

  // Main Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let animId;

    const loop = () => {
      const g = gameRef.current;
      const p = g.paddle;

      ctx.fillStyle = '#080a14';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      if (gameState === 'PLAYING') {
        // Paddle movement
        if (g.keys['ArrowLeft'] || g.keys['KeyA']) p.x -= p.speed;
        if (g.keys['ArrowRight'] || g.keys['KeyD']) p.x += p.speed;

        // Mouse sync
        if (g.mouse.active) {
          p.x = g.mouse.x - p.width / 2;
        }

        p.x = Math.max(10, Math.min(CANVAS_WIDTH - p.width - 10, p.x));

        // Firing Paddle Lasers
        if (g.hasLaser && (g.keys['Space'] || g.keys['KeyW'])) {
          if (!g.lastLaserTime || Date.now() - g.lastLaserTime > 300) {
            g.lastLaserTime = Date.now();
            playLaser('player');
            g.lasers.push({ x: p.x + 10, y: p.y - 10, vy: -12 });
            g.lasers.push({ x: p.x + p.width - 10, y: p.y - 10, vy: -12 });
          }
        }

        // Update Lasers
        for (let i = g.lasers.length - 1; i >= 0; i--) {
          const l = g.lasers[i];
          l.y += l.vy;
          if (l.y < 0) { g.lasers.splice(i, 1); continue; }

          for (let j = g.bricks.length - 1; j >= 0; j--) {
            const b = g.bricks[j];
            if (l.x > b.x && l.x < b.x + b.width && l.y > b.y && l.y < b.y + b.height) {
              b.hp -= 1;
              createExplosion(l.x, l.y, b.color);
              playBounce();
              g.lasers.splice(i, 1);

              if (b.hp <= 0) {
                playExplosion('small');
                g.score += b.points;
                setScore(g.score);
                g.bricks.splice(j, 1);
              }
              break;
            }
          }
        }

        // Update Balls
        for (let i = g.balls.length - 1; i >= 0; i--) {
          const ball = g.balls[i];
          ball.x += ball.vx;
          ball.y += ball.vy;

          // Wall bounces
          if (ball.x - ball.radius < 0) { ball.x = ball.radius; ball.vx *= -1; playBounce(); }
          if (ball.x + ball.radius > CANVAS_WIDTH) { ball.x = CANVAS_WIDTH - ball.radius; ball.vx *= -1; playBounce(); }
          if (ball.y - ball.radius < 0) { ball.y = ball.radius; ball.vy *= -1; playBounce(); }

          // Paddle bounce
          if (ball.y + ball.radius >= p.y && ball.y - ball.radius <= p.y + p.height &&
              ball.x >= p.x - 5 && ball.x <= p.x + p.width + 5 && ball.vy > 0) {
            playBounce();
            ball.vy = -Math.abs(ball.vy);
            // Curving bounce based on impact spot
            const hitPos = (ball.x - (p.x + p.width / 2)) / (p.width / 2);
            ball.vx = hitPos * 7;
          }

          // Brick Collisions
          for (let j = g.bricks.length - 1; j >= 0; j--) {
            const b = g.bricks[j];
            if (ball.x + ball.radius > b.x && ball.x - ball.radius < b.x + b.width &&
                ball.y + ball.radius > b.y && ball.y - ball.radius < b.y + b.height) {
              
              ball.vy *= -1;
              b.hp -= 1;
              createExplosion(ball.x, ball.y, b.color);
              playBounce();

              if (b.hp <= 0) {
                playExplosion('small');
                g.score += b.points;
                setScore(g.score);
                if (onScoreUpdate) onScoreUpdate(g.score);

                // Drop powerup
                if (Math.random() < 0.2) {
                  const types = ['MULTIBALL', 'WIDE', 'LASER'];
                  const pType = types[Math.floor(Math.random() * types.length)];
                  g.powerups.push({ x: b.x + b.width / 2, y: b.y, type: pType, vy: 2.5 });
                }

                g.bricks.splice(j, 1);
              }
              break;
            }
          }

          // Ball lost bottom
          if (ball.y > CANVAS_HEIGHT + 20) {
            g.balls.splice(i, 1);
          }
        }

        // Check if all balls lost
        if (g.balls.length === 0) {
          g.lives -= 1;
          setLives(g.lives);

          if (g.lives <= 0) {
            playGameOver();
            setGameState('GAMEOVER');
            if (onGameOver) onGameOver(g.score);
          } else {
            resetBall();
          }
        }

        // Level Complete Check
        if (g.bricks.length === 0) {
          g.level += 1;
          setLevel(g.level);
          initBricks(g.level);
          resetBall();
          playPowerup();
        }

        // Powerup collection
        for (let i = g.powerups.length - 1; i >= 0; i--) {
          const pw = g.powerups[i];
          pw.y += pw.vy;

          if (pw.y >= p.y && pw.y <= p.y + p.height && pw.x >= p.x && pw.x <= p.x + p.width) {
            playPowerup();
            if (pw.type === 'MULTIBALL') {
              g.balls.push({ x: p.x + p.width / 2, y: p.y - 20, vx: -4, vy: -6, radius: 8 });
              g.balls.push({ x: p.x + p.width / 2, y: p.y - 20, vx: 4, vy: -6, radius: 8 });
            } else if (pw.type === 'WIDE') {
              p.width = 160;
            } else if (pw.type === 'LASER') {
              g.hasLaser = true;
            }
            g.powerups.splice(i, 1);
          } else if (pw.y > CANVAS_HEIGHT + 20) {
            g.powerups.splice(i, 1);
          }
        }
      }

      // Render Paddle
      ctx.fillStyle = g.hasLaser ? '#ff007f' : '#00f3ff';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 12;
      ctx.fillRect(p.x, p.y, p.width, p.height);
      ctx.shadowBlur = 0;

      // Render Bricks
      g.bricks.forEach(b => {
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.width, b.height);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;
        ctx.strokeRect(b.x, b.y, b.width, b.height);
      });

      // Render Balls
      g.balls.forEach(ball => {
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#00f3ff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Render Lasers
      g.lasers.forEach(l => {
        ctx.fillStyle = '#ff007f';
        ctx.fillRect(l.x - 2, l.y - 10, 4, 12);
      });

      // Render Powerups
      g.powerups.forEach(pw => {
        ctx.fillStyle = '#ffe600';
        ctx.font = 'bold 12px Orbitron';
        ctx.fillText(pw.type[0], pw.x, pw.y);
      });

      // Render Particles
      for (let i = g.particles.length - 1; i >= 0; i--) {
        const pt = g.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.alpha -= 0.03;
        if (pt.alpha <= 0) { g.particles.splice(i, 1); continue; }
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = pt.alpha;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [gameState, initBricks, onGameOver, onScoreUpdate]);

  // Key & Mouse Listeners
  useEffect(() => {
    const handleKeyDown = (e) => { gameRef.current.keys[e.code] = true; };
    const handleKeyUp = (e) => { gameRef.current.keys[e.code] = false; };
    const handleMouseMove = (e) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      gameRef.current.mouse.x = (e.clientX - rect.left) * (CANVAS_WIDTH / rect.width);
      gameRef.current.mouse.active = true;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <div className="relative flex flex-col items-center justify-center w-full max-w-[700px] mx-auto select-none">
      {/* Top HUD */}
      <div className="w-full bg-slate-900 border-b border-neon-pink/40 px-4 py-2 flex justify-between font-orbitron text-xs text-pink-300">
        <div>SCORE: <span className="text-white font-bold">{score}</span></div>
        <div>LEVEL: <span className="text-neon-cyan font-bold">{level}</span></div>
        <div>LIVES: <span className="text-neon-yellow font-bold">{lives}</span></div>
      </div>

      <div className="relative w-full aspect-[7/7.5] crt-overlay bg-black border-2 border-pink-500/30">
        <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="w-full h-full object-contain" />

        {gameState === 'TITLE' && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center z-20">
            <h1 className="font-arcade text-3xl neon-text-pink mb-4">NEON SHATTER</h1>
            <p className="font-chakra text-cyan-300 text-sm mb-6 max-w-sm">Break all energy bricks, catch multi-ball powerups, and equip laser paddles!</p>
            <button onClick={resetGame} className="px-6 py-3 font-arcade text-xs bg-neon-pink text-white rounded-full shadow-neon-pink hover:scale-105">
              START GAME
            </button>
          </div>
        )}

        {gameState === 'GAMEOVER' && (
          <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center z-20">
            <h2 className="font-arcade text-3xl text-red-500 mb-4">GAME OVER</h2>
            <div className="font-arcade text-xl text-neon-yellow mb-6">FINAL SCORE: {score}</div>
            <button onClick={resetGame} className="px-6 py-3 font-arcade text-xs bg-neon-pink text-white rounded-full shadow-neon-pink">
              TRY AGAIN
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
