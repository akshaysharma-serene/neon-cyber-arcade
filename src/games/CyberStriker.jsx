import React, { useRef, useEffect, useState, useCallback } from 'react';
import { playLaser, playExplosion, playPowerup, playBounce, playGameOver, startBgm, stopBgm } from '../services/soundEngine';

const CANVAS_WIDTH = 700;
const CANVAS_HEIGHT = 800;

export default function CyberStriker({ onGameOver, onScoreUpdate, credits, isAudioMuted }) {
  const canvasRef = useRef(null);
  const [gameState, setGameState] = useState('TITLE'); // TITLE, PLAYING, PAUSED, GAMEOVER
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [shield, setShield] = useState(100);
  const [wave, setWave] = useState(1);
  const [multiplier, setMultiplier] = useState(1);
  const [weaponLevel, setWeaponLevel] = useState(1);
  const [bombs, setBombs] = useState(2);

  // References for mutable game loop state
  const gameRef = useRef({
    player: {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 90,
      width: 44,
      height: 50,
      speed: 7,
      isShooting: false,
      lastShotTime: 0,
      shield: 100,
      maxShield: 100,
      invulnerable: 0,
      flashTimer: 0
    },
    keys: {},
    mouse: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT - 90, active: false },
    bullets: [],
    enemyBullets: [],
    enemies: [],
    boss: null,
    particles: [],
    powerups: [],
    scorePopups: [],
    stars: [],
    score: 0,
    lives: 3,
    wave: 1,
    multiplier: 1,
    multiplierTimer: 0,
    weaponLevel: 1,
    bombs: 2,
    screenShake: 0,
    animFrameId: null
  });

  // Initialize Starfield
  const initStars = useCallback(() => {
    const stars = [];
    for (let i = 0; i < 120; i++) {
      stars.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        size: Math.random() * 2 + 0.5,
        speed: Math.random() * 2.5 + 0.5,
        color: Math.random() > 0.5 ? '#00f3ff' : Math.random() > 0.5 ? '#ff007f' : '#ffffff',
        alpha: Math.random() * 0.8 + 0.2
      });
    }
    gameRef.current.stars = stars;
  }, []);

  // Spawn Enemy Wave
  const spawnWave = useCallback((waveNum) => {
    const enemies = [];
    const rows = Math.min(2 + Math.floor(waveNum / 2), 5);
    const cols = 7;
    const spacingX = 80;
    const spacingY = 55;
    const startX = (CANVAS_WIDTH - (cols - 1) * spacingX) / 2;
    const startY = 80;

    const isBossWave = waveNum % 5 === 0;

    if (isBossWave) {
      gameRef.current.boss = {
        x: CANVAS_WIDTH / 2,
        y: -120,
        targetY: 140,
        width: 140,
        height: 100,
        hp: 350 + waveNum * 150,
        maxHp: 350 + waveNum * 150,
        vx: 3,
        shootCooldown: 0,
        phase: 1,
        color: '#ff007f'
      };
      playExplosion('medium');
      return;
    }

    gameRef.current.boss = null;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let type = 'interceptor';
        let hp = 1;
        let color = '#00f3ff';
        let points = 100;

        if (r === 0) {
          type = 'cruiser';
          hp = 4 + Math.floor(waveNum / 3);
          color = '#ff007f';
          points = 300;
        } else if (r === 1) {
          type = 'seeker';
          hp = 2;
          color = '#ffe600';
          points = 200;
        }

        enemies.push({
          x: startX + c * spacingX,
          y: startY + r * spacingY - 300,
          targetY: startY + r * spacingY,
          width: 38,
          height: 38,
          type,
          hp,
          maxHp: hp,
          color,
          points,
          vx: (r % 2 === 0 ? 1 : -1) * (1.5 + waveNum * 0.2),
          sineOffset: Math.random() * Math.PI * 2,
          lastShoot: Math.random() * 200
        });
      }
    }
    gameRef.current.enemies = enemies;
  }, []);

  // Spawn Explosion Particles
  const createExplosion = (x, y, color, count = 25) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 1;
      gameRef.current.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 4 + 2,
        color,
        alpha: 1,
        decay: Math.random() * 0.03 + 0.015
      });
    }
  };

  // Add Score Popup Text
  const addScorePopup = (x, y, text, color = '#ffe600') => {
    gameRef.current.scorePopups.push({
      x,
      y,
      text,
      color,
      alpha: 1,
      vy: -1.5
    });
  };

  // Trigger EMP Bomb
  const useBomb = useCallback(() => {
    const g = gameRef.current;
    if (g.bombs <= 0 || gameState !== 'PLAYING') return;

    g.bombs -= 1;
    setBombs(g.bombs);
    g.screenShake = 20;

    playExplosion('boss');

    // Destroy bullets
    g.enemyBullets = [];

    // Damage all enemies heavily
    g.enemies.forEach(enemy => {
      createExplosion(enemy.x, enemy.y, '#00f3ff', 20);
      enemy.hp -= 20;
    });

    if (g.boss) {
      createExplosion(g.boss.x, g.boss.y, '#ff007f', 40);
      g.boss.hp -= 100;
    }
  }, [gameState]);

  // Handle Game Over
  const triggerGameOver = useCallback(() => {
    stopBgm();
    playGameOver();
    setGameState('GAMEOVER');
    if (onGameOver) {
      onGameOver(gameRef.current.score);
    }
  }, [onGameOver]);

  // Reset Game
  const resetGame = useCallback(() => {
    initStars();
    const g = gameRef.current;
    g.player.x = CANVAS_WIDTH / 2;
    g.player.y = CANVAS_HEIGHT - 90;
    g.player.shield = 100;
    g.player.invulnerable = 0;
    g.bullets = [];
    g.enemyBullets = [];
    g.enemies = [];
    g.boss = null;
    g.particles = [];
    g.powerups = [];
    g.scorePopups = [];
    g.score = 0;
    g.lives = 3;
    g.wave = 1;
    g.multiplier = 1;
    g.weaponLevel = 1;
    g.bombs = 2;

    setScore(0);
    setLives(3);
    setShield(100);
    setWave(1);
    setMultiplier(1);
    setWeaponLevel(1);
    setBombs(2);

    spawnWave(1);
    setGameState('PLAYING');
    if (!isAudioMuted) startBgm();
  }, [initStars, spawnWave, isAudioMuted]);

  // Main Render & Physics Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let animationFrameId;

    const gameLoop = () => {
      const g = gameRef.current;
      const p = g.player;

      // Clear Canvas
      ctx.save();
      if (g.screenShake > 0) {
        const shakeX = (Math.random() - 0.5) * g.screenShake;
        const shakeY = (Math.random() - 0.5) * g.screenShake;
        ctx.translate(shakeX, shakeY);
        g.screenShake *= 0.9;
        if (g.screenShake < 0.5) g.screenShake = 0;
      }

      ctx.fillStyle = '#050714';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Render Starfield
      g.stars.forEach(star => {
        star.y += star.speed;
        if (star.y > CANVAS_HEIGHT) {
          star.y = 0;
          star.x = Math.random() * CANVAS_WIDTH;
        }
        ctx.fillStyle = star.color;
        ctx.globalAlpha = star.alpha;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      if (gameState === 'PLAYING') {
        // --- 1. Player Input & Movement ---
        if (g.keys['ArrowLeft'] || g.keys['KeyA']) p.x -= p.speed;
        if (g.keys['ArrowRight'] || g.keys['KeyD']) p.x += p.speed;
        if (g.keys['ArrowUp'] || g.keys['KeyW']) p.y -= p.speed;
        if (g.keys['ArrowDown'] || g.keys['KeyS']) p.y += p.speed;

        if (g.mouse.active) {
          p.x += (g.mouse.x - p.x) * 0.15;
          p.y += (g.mouse.y - p.y) * 0.15;
        }

        // Clamp inside boundary
        p.x = Math.max(p.width / 2, Math.min(CANVAS_WIDTH - p.width / 2, p.x));
        p.y = Math.max(CANVAS_HEIGHT / 2, Math.min(CANVAS_HEIGHT - p.height / 2, p.y));

        // Player Shooting
        const now = Date.now();
        if ((g.keys['Space'] || g.player.isShooting) && now - p.lastShotTime > 130) {
          p.lastShotTime = now;
          playLaser('player');

          if (g.weaponLevel === 1) {
            g.bullets.push({ x: p.x, y: p.y - 25, vx: 0, vy: -14, damage: 1, color: '#00f3ff' });
          } else if (g.weaponLevel === 2) {
            g.bullets.push({ x: p.x - 12, y: p.y - 20, vx: 0, vy: -14, damage: 1, color: '#00f3ff' });
            g.bullets.push({ x: p.x + 12, y: p.y - 20, vx: 0, vy: -14, damage: 1, color: '#00f3ff' });
          } else {
            g.bullets.push({ x: p.x, y: p.y - 25, vx: 0, vy: -16, damage: 1.5, color: '#ff007f' });
            g.bullets.push({ x: p.x - 16, y: p.y - 15, vx: -2.5, vy: -14, damage: 1, color: '#00f3ff' });
            g.bullets.push({ x: p.x + 16, y: p.y - 15, vx: 2.5, vy: -14, damage: 1, color: '#00f3ff' });
          }
        }

        // --- 2. Update Bullets ---
        for (let i = g.bullets.length - 1; i >= 0; i--) {
          const b = g.bullets[i];
          b.x += b.vx;
          b.y += b.vy;
          if (b.y < -20 || b.x < 0 || b.x > CANVAS_WIDTH) {
            g.bullets.splice(i, 1);
            continue;
          }

          // Bullet vs Enemies Collision
          let hit = false;
          for (let j = g.enemies.length - 1; j >= 0; j--) {
            const e = g.enemies[j];
            const dx = b.x - e.x;
            const dy = b.y - e.y;
            const dist = Math.hypot(dx, dy);

            if (dist < e.width / 2 + 6) {
              e.hp -= b.damage;
              createExplosion(b.x, b.y, e.color, 6);
              playBounce();
              hit = true;

              if (e.hp <= 0) {
                playExplosion('small');
                createExplosion(e.x, e.y, e.color, 20);

                const earned = e.points * g.multiplier;
                g.score += earned;
                setScore(g.score);
                if (onScoreUpdate) onScoreUpdate(g.score);

                addScorePopup(e.x, e.y, `+${earned}`, e.color);

                // Powerup Drop Chance
                if (Math.random() < 0.18) {
                  const types = ['WEAPON', 'SHIELD', 'MULTIPLIER', 'BOMB'];
                  const pType = types[Math.floor(Math.random() * types.length)];
                  g.powerups.push({
                    x: e.x,
                    y: e.y,
                    type: pType,
                    vy: 2
                  });
                }

                g.enemies.splice(j, 1);
              }
              break;
            }
          }

          // Bullet vs Boss
          if (!hit && g.boss) {
            const boss = g.boss;
            if (b.x > boss.x - boss.width / 2 && b.x < boss.x + boss.width / 2 &&
                b.y > boss.y - boss.height / 2 && b.y < boss.y + boss.height / 2) {
              boss.hp -= b.damage;
              createExplosion(b.x, b.y, '#ff007f', 6);
              hit = true;

              if (boss.hp <= 0) {
                playExplosion('boss');
                createExplosion(boss.x, boss.y, '#ff007f', 80);
                g.screenShake = 30;

                const earned = 5000 * g.multiplier;
                g.score += earned;
                setScore(g.score);
                addScorePopup(boss.x, boss.y, `BOSS DESTROYED! +${earned}`, '#ffe600');

                g.boss = null;
              }
            }
          }

          if (hit) {
            g.bullets.splice(i, 1);
          }
        }

        // --- 3. Update Enemies & Boss ---
        if (g.enemies.length === 0 && !g.boss) {
          g.wave += 1;
          setWave(g.wave);
          spawnWave(g.wave);
          addScorePopup(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, `WAVE ${g.wave} START`, '#00f3ff');
        }

        g.enemies.forEach(e => {
          // Entry interpolation
          if (e.y < e.targetY) {
            e.y += 4;
          } else {
            // Horizontal wave movement
            e.x += e.vx;
            e.y += Math.sin(Date.now() * 0.003 + e.sineOffset) * 0.5;

            if (e.x < 40 || e.x > CANVAS_WIDTH - 40) {
              e.vx *= -1;
            }
          }

          // Enemy Firing
          if (Math.random() < 0.008 + g.wave * 0.001) {
            playLaser('enemy');
            g.enemyBullets.push({
              x: e.x,
              y: e.y + 15,
              vx: (Math.random() - 0.5) * 2,
              vy: 5 + g.wave * 0.3,
              color: '#ff007f'
            });
          }
        });

        // Boss Logic
        if (g.boss) {
          const boss = g.boss;
          if (boss.y < boss.targetY) boss.y += 3;

          boss.x += boss.vx;
          if (boss.x < 100 || boss.x > CANVAS_WIDTH - 100) boss.vx *= -1;

          boss.shootCooldown += 1;
          if (boss.shootCooldown > 45) {
            boss.shootCooldown = 0;
            playLaser('enemy');

            for (let angle = 0; angle < Math.PI; angle += Math.PI / 6) {
              g.enemyBullets.push({
                x: boss.x,
                y: boss.y + 30,
                vx: Math.cos(angle) * 5,
                vy: Math.sin(angle) * 5,
                color: '#ffe600'
              });
            }
          }
        }

        // Enemy Bullets vs Player
        for (let i = g.enemyBullets.length - 1; i >= 0; i--) {
          const eb = g.enemyBullets[i];
          eb.x += eb.vx;
          eb.y += eb.vy;

          if (eb.y > CANVAS_HEIGHT + 20) {
            g.enemyBullets.splice(i, 1);
            continue;
          }

          const dist = Math.hypot(eb.x - p.x, eb.y - p.y);
          if (dist < p.width / 2 + 4) {
            g.enemyBullets.splice(i, 1);

            if (p.invulnerable <= 0) {
              g.screenShake = 10;
              playExplosion('medium');
              createExplosion(p.x, p.y, '#00f3ff', 25);

              if (p.shield > 0) {
                p.shield -= 25;
                setShield(Math.max(0, p.shield));
              } else {
                g.lives -= 1;
                setLives(g.lives);
                p.shield = 100;
                setShield(100);
                p.invulnerable = 90; // Invulnerability frames

                if (g.lives <= 0) {
                  triggerGameOver();
                  break;
                }
              }
            }
          }
        }

        // Powerups Collision
        for (let i = g.powerups.length - 1; i >= 0; i--) {
          const pw = g.powerups[i];
          pw.y += pw.vy;

          const dist = Math.hypot(pw.x - p.x, pw.y - p.y);
          if (dist < 30) {
            playPowerup();
            if (pw.type === 'WEAPON') {
              g.weaponLevel = Math.min(3, g.weaponLevel + 1);
              setWeaponLevel(g.weaponLevel);
              addScorePopup(p.x, p.y, 'WEAPON UPGRADE!', '#00ff66');
            } else if (pw.type === 'SHIELD') {
              p.shield = Math.min(100, p.shield + 40);
              setShield(p.shield);
              addScorePopup(p.x, p.y, 'SHIELD RECHARGED!', '#00f3ff');
            } else if (pw.type === 'MULTIPLIER') {
              g.multiplier += 1;
              setMultiplier(g.multiplier);
              addScorePopup(p.x, p.y, `${g.multiplier}X MULTIPLIER!`, '#ffe600');
            } else if (pw.type === 'BOMB') {
              g.bombs += 1;
              setBombs(g.bombs);
              addScorePopup(p.x, p.y, 'EMP BOMB ADDED!', '#ff007f');
            }

            g.powerups.splice(i, 1);
          } else if (pw.y > CANVAS_HEIGHT + 20) {
            g.powerups.splice(i, 1);
          }
        }

        if (p.invulnerable > 0) p.invulnerable--;
      }

      // --- 4. Render Game Objects ---

      // Render Player
      if (gameState === 'PLAYING') {
        if (p.invulnerable % 6 < 3) {
          ctx.save();
          ctx.translate(p.x, p.y);

          // Ship Engine Flame
          ctx.fillStyle = Math.random() > 0.5 ? '#ff007f' : '#ffe600';
          ctx.beginPath();
          ctx.moveTo(-10, 20);
          ctx.lineTo(0, 35 + Math.random() * 8);
          ctx.lineTo(10, 20);
          ctx.fill();

          // Cyber Ship Body (Vector Style)
          ctx.strokeStyle = '#00f3ff';
          ctx.lineWidth = 2.5;
          ctx.fillStyle = '#081a36';

          ctx.beginPath();
          ctx.moveTo(0, -25);
          ctx.lineTo(22, 20);
          ctx.lineTo(10, 15);
          ctx.lineTo(0, 22);
          ctx.lineTo(-10, 15);
          ctx.lineTo(-22, 20);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Cockpit Glass Glow
          ctx.fillStyle = '#ff007f';
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(6, 5);
          ctx.lineTo(-6, 5);
          ctx.closePath();
          ctx.fill();

          // Shield Aura Ring
          if (p.shield > 0) {
            ctx.strokeStyle = `rgba(0, 243, 255, ${0.3 + (p.shield / 100) * 0.4})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 32, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.restore();
        }
      }

      // Render Enemies
      g.enemies.forEach(e => {
        ctx.save();
        ctx.translate(e.x, e.y);

        ctx.strokeStyle = e.color;
        ctx.lineWidth = 2;
        ctx.fillStyle = '#100520';

        if (e.type === 'interceptor') {
          ctx.beginPath();
          ctx.moveTo(0, 18);
          ctx.lineTo(18, -14);
          ctx.lineTo(0, -6);
          ctx.lineTo(-18, -14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (e.type === 'seeker') {
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.lineTo(18, 0);
          ctx.lineTo(0, 18);
          ctx.lineTo(-18, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();
      });

      // Render Boss
      if (g.boss) {
        const boss = g.boss;
        ctx.save();
        ctx.translate(boss.x, boss.y);

        ctx.strokeStyle = '#ff007f';
        ctx.lineWidth = 3.5;
        ctx.fillStyle = '#200015';

        ctx.beginPath();
        ctx.moveTo(0, 50);
        ctx.lineTo(70, -20);
        ctx.lineTo(40, -50);
        ctx.lineTo(0, -30);
        ctx.lineTo(-40, -50);
        ctx.lineTo(-70, -20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Boss Health Bar
        ctx.fillStyle = 'rgba(255, 0, 127, 0.3)';
        ctx.fillRect(-60, -65, 120, 8);
        ctx.fillStyle = '#ff007f';
        ctx.fillRect(-60, -65, (boss.hp / boss.maxHp) * 120, 8);

        ctx.restore();
      }

      // Render Player Bullets
      g.bullets.forEach(b => {
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 10;
        ctx.fillRect(b.x - 3, b.y - 12, 6, 18);
        ctx.shadowBlur = 0;
      });

      // Render Enemy Bullets
      g.enemyBullets.forEach(eb => {
        ctx.fillStyle = eb.color;
        ctx.shadowColor = eb.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(eb.x, eb.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Render Powerups
      g.powerups.forEach(pw => {
        ctx.save();
        ctx.translate(pw.x, pw.y);

        let color = '#00f3ff';
        let symbol = 'P';
        if (pw.type === 'WEAPON') { color = '#00ff66'; symbol = 'W'; }
        if (pw.type === 'SHIELD') { color = '#00f3ff'; symbol = 'S'; }
        if (pw.type === 'MULTIPLIER') { color = '#ffe600'; symbol = '2X'; }
        if (pw.type === 'BOMB') { color = '#ff007f'; symbol = 'B'; }

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.fillStyle = '#060d1a';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.font = 'bold 11px Orbitron';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(symbol, 0, 0);

        ctx.restore();
      });

      // Render Particles
      for (let i = g.particles.length - 1; i >= 0; i--) {
        const pt = g.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.alpha -= pt.decay;

        if (pt.alpha <= 0) {
          g.particles.splice(i, 1);
          continue;
        }

        ctx.fillStyle = pt.color;
        ctx.globalAlpha = pt.alpha;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // Render Floating Score Popups
      for (let i = g.scorePopups.length - 1; i >= 0; i--) {
        const sp = g.scorePopups[i];
        sp.y += sp.vy;
        sp.alpha -= 0.02;

        if (sp.alpha <= 0) {
          g.scorePopups.splice(i, 1);
          continue;
        }

        ctx.fillStyle = sp.color;
        ctx.globalAlpha = sp.alpha;
        ctx.font = 'bold 14px Orbitron';
        ctx.textAlign = 'center';
        ctx.fillText(sp.text, sp.x, sp.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [gameState, onScoreUpdate, triggerGameOver, spawnWave]);

  // Handle Event Listeners for Keyboard & Mouse Controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      gameRef.current.keys[e.code] = true;

      if (e.code === 'KeyB') {
        useBomb();
      }

      if (e.code === 'KeyP') {
        setGameState(prev => prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev);
      }
    };

    const handleKeyUp = (e) => {
      gameRef.current.keys[e.code] = false;
    };

    const handleMouseMove = (e) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = CANVAS_WIDTH / rect.width;
      const scaleY = CANVAS_HEIGHT / rect.height;

      gameRef.current.mouse.x = (e.clientX - rect.left) * scaleX;
      gameRef.current.mouse.y = (e.clientY - rect.top) * scaleY;
      gameRef.current.mouse.active = true;
    };

    const handleMouseDown = () => {
      gameRef.current.player.isShooting = true;
    };

    const handleMouseUp = () => {
      gameRef.current.player.isShooting = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [useBomb]);

  return (
    <div className="relative flex flex-col items-center justify-center w-full max-w-[700px] mx-auto select-none">
      {/* HUD Bar Top */}
      <div className="w-full bg-slate-900/90 border-b-2 border-neon-cyan/50 px-4 py-2 flex items-center justify-between font-orbitron text-xs sm:text-sm text-cyan-300 backdrop-blur-md rounded-t-lg z-10 shadow-neon-cyan">
        <div className="flex items-center gap-4">
          <div>SCORE: <span className="font-bold text-white text-base tracking-widest">{score.toString().padStart(6, '0')}</span></div>
          <div>WAVE: <span className="text-neon-pink font-bold">{wave}</span></div>
          {multiplier > 1 && (
            <div className="animate-pulse text-neon-yellow font-bold bg-yellow-950/60 px-2 py-0.5 rounded border border-neon-yellow/40">
              {multiplier}X MULTIPLIER
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <span>BOMBS:</span>
            {Array.from({ length: bombs }).map((_, i) => (
              <span key={i} className="text-neon-pink text-base">💣</span>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <span>LIVES:</span>
            {Array.from({ length: lives }).map((_, i) => (
              <span key={i} className="text-neon-cyan text-base">🚀</span>
            ))}
          </div>
        </div>
      </div>

      {/* Shield Bar */}
      <div className="w-full bg-slate-950 h-2 relative">
        <div 
          className="h-full bg-gradient-to-r from-cyan-500 to-neon-pink transition-all duration-200" 
          style={{ width: `${shield}%` }}
        />
      </div>

      {/* Canvas Viewport */}
      <div className="relative w-full aspect-[7/8] crt-overlay bg-black rounded-b-lg overflow-hidden border-2 border-cyan-500/30">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="w-full h-full object-contain cursor-crosshair"
        />

        {/* Overlay 1: Title Screen */}
        {gameState === 'TITLE' && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-30">
            <h1 className="font-arcade text-3xl sm:text-4xl neon-text-pink mb-4 tracking-wider leading-relaxed">
              CYBER STRIKER
            </h1>
            <p className="font-chakra text-cyan-300 text-sm sm:text-base max-w-md mb-6">
              Defend the synthwave grid! Destroy interceptors, dodge enemy plasma, grab weapon upgrades, and annihilate mega bosses!
            </p>

            <div className="bg-slate-900/80 border border-slate-700 rounded-lg p-4 mb-6 text-left font-chakra text-xs sm:text-sm text-slate-300 space-y-1">
              <p><strong className="text-neon-cyan">CONTROLS:</strong> WASD / Arrow Keys or Mouse</p>
              <p><strong className="text-neon-pink">SHOOT:</strong> SPACEBAR / Hold Left Click</p>
              <p><strong className="text-neon-yellow">EMP BOMB:</strong> Press 'B' Key</p>
              <p><strong className="text-white">PAUSE:</strong> Press 'P' Key</p>
            </div>

            <button
              onClick={resetGame}
              className="px-8 py-4 font-arcade text-sm bg-gradient-to-r from-neon-pink to-neon-purple text-white rounded-full shadow-neon-pink hover:scale-105 transition-transform active:scale-95 border-2 border-white/50"
            >
              START GAME [INSERT COIN]
            </button>
          </div>
        )}

        {/* Overlay 2: Paused */}
        {gameState === 'PAUSED' && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center z-30">
            <h2 className="font-arcade text-3xl neon-text-yellow mb-6">PAUSED</h2>
            <button
              onClick={() => setGameState('PLAYING')}
              className="px-6 py-3 font-orbitron bg-neon-cyan text-slate-950 font-bold rounded-lg hover:bg-white transition-colors"
            >
              RESUME GAME
            </button>
          </div>
        )}

        {/* Overlay 3: Game Over */}
        {gameState === 'GAMEOVER' && (
          <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-lg flex flex-col items-center justify-center p-6 text-center z-30">
            <h2 className="font-arcade text-3xl sm:text-4xl text-red-500 animate-bounce mb-2">GAME OVER</h2>
            <p className="font-orbitron text-slate-400 text-sm mb-6">THE SYNTH GRID WAS OVERRUN</p>

            <div className="bg-slate-900 border-2 border-neon-pink/50 rounded-xl p-6 mb-8 w-full max-w-sm">
              <div className="text-xs font-orbitron text-slate-400 mb-1">FINAL SCORE</div>
              <div className="font-arcade text-2xl sm:text-3xl text-neon-yellow mb-4 tracking-widest">{score}</div>
              <div className="text-xs font-orbitron text-cyan-300">WAVES SURVIVED: {wave}</div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={resetGame}
                className="px-6 py-3 font-arcade text-xs bg-neon-pink text-white rounded-full shadow-neon-pink hover:scale-105 transition-transform"
              >
                PLAY AGAIN
              </button>
            </div>
          </div>
        )}
      </div>

      {/* On-screen Arcade Touch Controls for Mobile/Tablet */}
      <div className="w-full mt-4 flex items-center justify-between px-4 sm:hidden">
        <div className="grid grid-cols-3 gap-2 w-36">
          <div />
          <button 
            onTouchStart={() => gameRef.current.keys['ArrowUp'] = true}
            onTouchEnd={() => gameRef.current.keys['ArrowUp'] = false}
            className="w-10 h-10 bg-slate-800 rounded flex items-center justify-center text-white"
          >▲</button>
          <div />
          <button 
            onTouchStart={() => gameRef.current.keys['ArrowLeft'] = true}
            onTouchEnd={() => gameRef.current.keys['ArrowLeft'] = false}
            className="w-10 h-10 bg-slate-800 rounded flex items-center justify-center text-white"
          >◀</button>
          <div />
          <button 
            onTouchStart={() => gameRef.current.keys['ArrowRight'] = true}
            onTouchEnd={() => gameRef.current.keys['ArrowRight'] = false}
            className="w-10 h-10 bg-slate-800 rounded flex items-center justify-center text-white"
          >▶</button>
          <div />
          <button 
            onTouchStart={() => gameRef.current.keys['ArrowDown'] = true}
            onTouchEnd={() => gameRef.current.keys['ArrowDown'] = false}
            className="w-10 h-10 bg-slate-800 rounded flex items-center justify-center text-white"
          >▼</button>
          <div />
        </div>

        <div className="flex gap-3">
          <button
            onClick={useBomb}
            className="w-14 h-14 rounded-full bg-neon-pink font-bold text-xs text-white shadow-neon-pink"
          >
            BOMB
          </button>
          <button
            onTouchStart={() => gameRef.current.player.isShooting = true}
            onTouchEnd={() => gameRef.current.player.isShooting = false}
            className="w-16 h-16 rounded-full bg-neon-cyan font-bold text-xs text-slate-950 shadow-neon-cyan"
          >
            FIRE
          </button>
        </div>
      </div>
    </div>
  );
}
