/**
 * Mission in Shimane - Game Logic
 * 
 * 構成:
 * - AssetLoader: 画像・音声の読み込みとフォールバック処理
 * - Game: ゲーム全体の進行管理 (開始、終了、ループ)
 * - Player: プレイヤーキャラクターの操作と描画
 * - NPC: 住人キャラクターの自律移動と描画
 * - Particle: エフェクト用 (キラキラ)
 */

// --- Constants ---
const GAME_DURATION = 60; // seconds
const NPC_COUNT = 10;
const PLAYER_SPEED = 0.1; // Lerp factor
const NPC_SPEED = 2;

// --- Asset Loader ---
const assets = {
    images: {
        player: new Image(),
        npc: new Image(),
        hero: new Image() // Preload for hero section if needed, though HTML handles it
    },
    audio: {
        bgm: new Audio('assets/audio/bgm.mp3'),
        se_sparkle: new Audio('assets/audio/se_sparkle.mp3')
    },
    status: {
        player: false,
        npc: false,
        bgm: false,
        se_sparkle: false
    }
};

// Fallback colors if images fail
const FALLBACK_COLORS = {
    player: '#3b82f6', // Blue-500
    npc: '#ef4444',    // Red-500
    sparkle: '#fbbf24' // Amber-400
};

/**
 * アセットの読み込みを開始する
 * 読み込み失敗時もゲームを進行可能にするため、エラーを無視して完了扱いにする
 */
function loadAssets(onComplete) {
    let total = Object.keys(assets.images).length + Object.keys(assets.audio).length;
    let loaded = 0;

    const checkDone = () => {
        loaded++;
        if (loaded >= total) {
            onComplete();
        }
    };

    // Images
    for (const [key, img] of Object.entries(assets.images)) {
        img.src = `assets/images/${key}.png`;
        img.onload = () => {
            assets.status[key] = true;
            checkDone();
        };
        img.onerror = () => {
            console.warn(`Failed to load image: ${key}. Using fallback color.`);
            assets.status[key] = false;
            checkDone();
        };
    }

    // Audio
    for (const [key, audio] of Object.entries(assets.audio)) {
        audio.oncanplaythrough = () => {
            assets.status[key] = true;
            checkDone();
        };
        audio.onerror = () => {
            console.warn(`Failed to load audio: ${key}. Sound will be disabled.`);
            assets.status[key] = false;
            checkDone();
        };
        // Force checkDone for audio if it takes too long or browser blocks auto-load
        setTimeout(() => {
            if (loaded < total) checkDone(); // Simple timeout fallback
        }, 2000);
    }
}

// --- Classes ---

class Player {
    constructor(canvas) {
        this.canvas = canvas;
        this.x = canvas.width / 2;
        this.y = canvas.height / 2;
        this.targetX = this.x;
        this.targetY = this.y;
        this.size = 32;
    }

    setTarget(x, y) {
        this.targetX = x;
        this.targetY = y;
    }

    update() {
        // Smooth movement towards target
        this.x += (this.targetX - this.x) * PLAYER_SPEED;
        this.y += (this.targetY - this.y) * PLAYER_SPEED;

        // Boundary check
        this.x = Math.max(this.size / 2, Math.min(this.canvas.width - this.size / 2, this.x));
        this.y = Math.max(this.size / 2, Math.min(this.canvas.height - this.size / 2, this.y));
    }

    draw(ctx) {
        if (assets.status.player) {
            ctx.drawImage(assets.images.player, this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        } else {
            // Fallback: Blue Circle
            ctx.fillStyle = FALLBACK_COLORS.player;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
            // "P" for Player
            ctx.fillStyle = 'white';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('P', this.x, this.y);
        }
    }
}

class NPC {
    constructor(canvas) {
        this.canvas = canvas;
        this.size = 32;
        this.reset();
    }

    reset() {
        // Spawn randomly outside or at edge? Let's spawn inside for simplicity but random pos
        this.x = Math.random() * (this.canvas.width - this.size * 2) + this.size;
        this.y = Math.random() * (this.canvas.height - this.size * 2) + this.size;

        // Random velocity
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * NPC_SPEED;
        this.vy = Math.sin(angle) * NPC_SPEED;

        this.active = true;
        this.scale = 1;
        this.opacity = 1;
    }

    update() {
        if (!this.active) {
            // Fade out effect
            this.scale += 0.1;
            this.opacity -= 0.1;
            return;
        }

        this.x += this.vx;
        this.y += this.vy;

        // Bounce off walls
        if (this.x < this.size / 2 || this.x > this.canvas.width - this.size / 2) this.vx *= -1;
        if (this.y < this.size / 2 || this.y > this.canvas.height - this.size / 2) this.vy *= -1;

        // Randomly change direction occasionally
        if (Math.random() < 0.02) {
            const angle = Math.random() * Math.PI * 2;
            this.vx = Math.cos(angle) * NPC_SPEED;
            this.vy = Math.sin(angle) * NPC_SPEED;
        }
    }

    draw(ctx) {
        if (this.opacity <= 0) return;

        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);

        if (assets.status.npc) {
            ctx.drawImage(assets.images.npc, -this.size / 2, -this.size / 2, this.size, this.size);
        } else {
            // Fallback: Red Circle
            ctx.fillStyle = FALLBACK_COLORS.npc;
            ctx.beginPath();
            ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // "Saved!" text effect
        if (!this.active) {
            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Saved!', 0, -20);
        }

        ctx.restore();
    }

    checkCollision(player) {
        if (!this.active) return false;

        const dx = this.x - player.x;
        const dy = this.y - player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < (this.size / 2 + player.size / 2)) {
            this.hit();
            return true;
        }
        return false;
    }

    hit() {
        this.active = false;
        // Play sound
        if (assets.status.se_sparkle) {
            assets.audio.se_sparkle.currentTime = 0;
            assets.audio.se_sparkle.play().catch(e => console.log('Audio play failed', e));
        }
        // Respawn logic handled by Game class or just respawn this instance after delay?
        // Let's just mark inactive and let Game handle respawn/score
    }
}

class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.score = 0;
        this.timeLeft = GAME_DURATION;
        this.isPlaying = false;
        this.lastTime = 0;
        this.npcs = [];
        this.player = null;
        this.animationId = null;

        this.ui = {
            score: document.getElementById('score-display'),
            time: document.getElementById('time-display'),
            startBtn: document.getElementById('start-btn'),
            restartBtn: document.getElementById('restart-btn'),
            startScreen: document.getElementById('start-screen'),
            resultScreen: document.getElementById('result-screen'),
            finalScore: document.getElementById('final-score'),
            muteBtn: document.getElementById('mute-btn')
        };

        this.isMuted = false;

        this.resize();
        window.addEventListener('resize', () => this.resize());

        // Input handling
        this.setupInput();

        // UI handling
        this.ui.startBtn.addEventListener('click', () => this.start());
        this.ui.restartBtn.addEventListener('click', () => this.start());
        this.ui.muteBtn.addEventListener('click', () => this.toggleMute());
    }

    resize() {
        // Make canvas resolution match CSS size for crisp rendering
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }

    setupInput() {
        const handleInput = (e) => {
            if (!this.isPlaying) return;
            e.preventDefault();

            const rect = this.canvas.getBoundingClientRect();
            let clientX, clientY;

            if (e.touches) {
                clientX = e.touches[0].clientX;
                clientY = e.touches[0].clientY;
            } else {
                clientX = e.clientX;
                clientY = e.clientY;
            }

            const x = clientX - rect.left;
            const y = clientY - rect.top;

            this.player.setTarget(x, y);
        };

        this.canvas.addEventListener('mousedown', handleInput);
        this.canvas.addEventListener('mousemove', (e) => {
            if (e.buttons === 1) handleInput(e); // Drag
        });

        this.canvas.addEventListener('touchstart', handleInput, { passive: false });
        this.canvas.addEventListener('touchmove', handleInput, { passive: false });
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        this.ui.muteBtn.textContent = this.isMuted ? '🔇' : '🔊';
        assets.audio.bgm.muted = this.isMuted;
        assets.audio.se_sparkle.muted = this.isMuted;
    }

    init() {
        this.player = new Player(this.canvas);
        // Create pool of NPCs
        for (let i = 0; i < NPC_COUNT; i++) {
            this.npcs.push(new NPC(this.canvas));
        }

        // Initial Draw
        this.ctx.fillStyle = '#f0f9ff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    start() {
        this.isPlaying = true;
        this.score = 0;
        this.timeLeft = GAME_DURATION;
        this.ui.startScreen.classList.add('hidden');
        this.ui.resultScreen.classList.add('hidden');

        this.player = new Player(this.canvas); // Reset player
        this.npcs.forEach(npc => npc.reset()); // Reset NPCs

        // Start BGM
        if (assets.status.bgm) {
            assets.audio.bgm.currentTime = 0;
            assets.audio.bgm.loop = true;
            assets.audio.bgm.play().catch(e => console.log('BGM play failed', e));
        }

        this.lastTime = performance.now();
        this.loop(this.lastTime);
    }

    end() {
        this.isPlaying = false;
        cancelAnimationFrame(this.animationId);

        if (assets.status.bgm) {
            assets.audio.bgm.pause();
        }

        this.ui.finalScore.textContent = this.score;
        this.ui.resultScreen.classList.remove('hidden');
    }

    loop(timestamp) {
        if (!this.isPlaying) return;

        const deltaTime = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        this.update(deltaTime);
        this.draw();

        this.animationId = requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        // Timer
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) {
            this.timeLeft = 0;
            this.end();
            return;
        }
        this.ui.time.textContent = `残り: ${Math.ceil(this.timeLeft)}秒`;

        // Entities
        this.player.update();

        this.npcs.forEach(npc => {
            npc.update();
            if (npc.checkCollision(this.player)) {
                this.score++;
                this.ui.score.textContent = `救った人数: ${this.score}`;

                // Respawn this NPC after a short delay or immediately somewhere else?
                // For now, let's just reset it immediately to keep action high
                setTimeout(() => npc.reset(), 500);
            }
        });
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Background (simple grid or color)
        this.ctx.fillStyle = '#f0f9ff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw Grid for visual interest
        this.ctx.strokeStyle = '#e0f2fe';
        this.ctx.lineWidth = 1;
        const gridSize = 40;
        for (let x = 0; x < this.canvas.width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        for (let y = 0; y < this.canvas.height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }

        // Draw Entities
        this.npcs.forEach(npc => npc.draw(this.ctx));
        this.player.draw(this.ctx);
    }
}

// --- Initialization ---
window.onload = () => {
    const game = new Game();

    // Start button disabled until assets loaded
    const startBtn = document.getElementById('start-btn');
    startBtn.disabled = true;
    startBtn.textContent = '読み込み中...';

    loadAssets(() => {
        startBtn.disabled = false;
        startBtn.textContent = '伝道を開始する';
        game.init();
    });
};
