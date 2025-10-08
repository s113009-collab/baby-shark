const canvas = document.querySelector('canvas');
const c = canvas.getContext('2d');

const starsContainer = document.querySelector('#stars-container');
const numStars = 200;

for (let i = 0; i < numStars; i++) {
    const star = document.createElement('div');
    star.classList.add('star');
    star.style.top = `${Math.random() * 100}%`;
    star.style.left = `${Math.random() * 100}%`;
    const size = `${Math.random() * 2 + 1}px`;
    star.style.width = size;
    star.style.height = size;
    star.style.animationDelay = `${Math.random() * 2}s`;
    star.style.animationDuration = `${Math.random() * 3 + 2}s`;
    starsContainer.appendChild(star);
}

// Cache DOM elements for performance
const playerHeartsContainer = document.querySelector('#player-hearts');
const enemyHeartsContainer = document.querySelector('#enemy-hearts');
const timerDisplay = document.querySelector('#timer');
const displayText = document.querySelector('#displayText');
const playerScoreDisplay = document.querySelector('#playerScore');
const enemyScoreDisplay = document.querySelector('#enemyScore');
const playerSpecialMeterDisplay = document.querySelector('#player-special-meter');
const enemySpecialMeterDisplay = document.querySelector('#enemy-special-meter');

canvas.width = 1024;
canvas.height = 576;

c.fillRect(0, 0, canvas.width, canvas.height);

const gravity = 0.7;
const maxHealth = 100; // Changed to 100 for easier heart calculation
const heartsPerPlayer = 10;
let playerScore = 0;
let enemyScore = 0;
let isGameOver = false;
let playerSpecialMeter = 0;
let enemySpecialMeter = 0;
const maxSpecialMeter = 100;

function createHearts(container, numHearts) {
    for (let i = 0; i < numHearts; i++) {
        const heart = document.createElement('div');
        heart.classList.add('heart');
        heart.innerHTML = '❤';
        container.appendChild(heart);
    }
}

createHearts(playerHeartsContainer, heartsPerPlayer);
createHearts(enemyHeartsContainer, heartsPerPlayer);

function updateHearts(health, container) {
    const hearts = container.children;
    const filledHearts = Math.ceil((health / maxHealth) * heartsPerPlayer);
    for (let i = 0; i < hearts.length; i++) {
        if (i < filledHearts) {
            hearts[i].classList.remove('empty');
        } else {
            hearts[i].classList.add('empty');
        }
    }
}

function updateSpecialMeter(meter, display) {
    const percentage = (meter / maxSpecialMeter) * 100;
    display.style.width = `${percentage}%`;
}

class Sprite {
    constructor({ position, velocity, color = 'red', offset }) {
        this.position = position;
        this.velocity = velocity;
        this.width = 50;
        this.height = 150;
        this.lastKey;
        this.attackBox = {
            position: {
                x: this.position.x,
                y: this.position.y
            },
            offset,
            width: 100,
            height: 50
        };
        this.color = color;
        this.isAttacking;
        this.health = maxHealth;
    }

    draw(direction = 1) {
        c.save();
        c.translate(this.position.x + this.width / 2, this.position.y + this.height / 2);
        c.scale(direction, 1);
        c.translate(-(this.position.x + this.width / 2), -(this.position.y + this.height / 2));

        const centerX = this.position.x + this.width / 2;
        const topY = this.position.y;

        c.strokeStyle = this.color;
        c.lineWidth = 4;

        // Head
        c.beginPath();
        c.arc(centerX, topY + 15, 15, 0, Math.PI * 2);
        c.stroke();

        // Body
        c.beginPath();
        c.moveTo(centerX, topY + 30);
        c.lineTo(centerX, topY + 90);
        c.stroke();

        // Arms
        c.beginPath();
        if (this.isAttacking) { // Arms in a defensive/balanced pose during kick
            c.moveTo(centerX, topY + 60);
            c.lineTo(centerX - 20, topY + 80);
            c.moveTo(centerX, topY + 60);
            c.lineTo(centerX + 20, topY + 80);
        } else { // Idle arms
            c.moveTo(centerX, topY + 60);
            c.lineTo(centerX - 25, topY + 80);
            c.moveTo(centerX, topY + 60);
            c.lineTo(centerX + 25, topY + 80);
        }
        c.stroke();

        // Legs
        c.beginPath();
        if (this.isAttacking) { // Kicking pose
            // Kicking leg
            c.moveTo(centerX, topY + 90);
            c.lineTo(centerX + 45, topY + 100);
            // Standing leg
            c.moveTo(centerX, topY + 90);
            c.lineTo(centerX - 15, topY + 130);
        } else { // Idle legs
            c.moveTo(centerX, topY + 90);
            c.lineTo(centerX - 20, topY + 130);
            c.moveTo(centerX, topY + 90);
            c.lineTo(centerX + 20, topY + 130);
        }
        c.stroke();
        c.restore();
    }

    update() {
        this.attackBox.position.x = this.position.x + this.attackBox.offset.x;
        this.attackBox.position.y = this.position.y + 80;

        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;

        if (this.position.y + this.height >= canvas.height) {
            this.position.y = canvas.height - this.height;
            this.velocity.y = 0;
        } else {
            this.velocity.y += gravity;
        }
    }

    attack() {
        this.isAttacking = true;
        attackEffects.push(new AttackEffect({
            position: {
                x: this.attackBox.position.x + this.attackBox.width / 2,
                y: this.attackBox.position.y + this.attackBox.height / 2
            },
            color: this.color
        }));
        setTimeout(() => {
            this.isAttacking = false;
        }, 100);
    }
}

class AttackEffect {
    constructor({ position, color }) {
        this.position = position;
        this.radius = 10;
        this.maxRadius = 30;
        this.color = color;
        this.life = 10; // frames
    }

    draw() {
        c.save();
        c.globalAlpha = this.life / 10;
        c.beginPath();
        c.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
        c.fillStyle = this.color;
        c.fill();
        c.restore();
    }

    update() {
        this.radius += 3;
        this.life--;
    }
}

const attackEffects = [];

class Projectile {
    constructor({ position, velocity, color = 'blue' }) {
        this.position = position;
        this.velocity = velocity;
        this.color = color;
        this.radius = 15;
    }

    draw() {
        c.beginPath();
        c.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
        c.fillStyle = this.color;
        c.fill();
    }

    update() {
        this.draw();
        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;
    }
}

const projectiles = [];

const player = new Sprite({
    position: {
        x: 100,
        y: 0
    },
    velocity: {
        x: 0,
        y: 0
    },
    offset: {
        x: 0,
        y: 0
    },
    color: 'blue'
});

const enemy = new Sprite({
    position: {
        x: 800,
        y: 100
    },
    velocity: {
        x: 0,
        y: 0
    },
    offset: {
        x: -50,
        y: 0
    },
    color: 'red'
});

const keys = {
    a: { pressed: false },
    d: { pressed: false },
    w: { pressed: false }
};

function rectangularCollision({ rectangle1, rectangle2 }) {
    return (
        rectangle1.attackBox.position.x + rectangle1.attackBox.width >= rectangle2.position.x &&
        rectangle1.attackBox.position.x <= rectangle2.position.x + rectangle2.width &&
        rectangle1.attackBox.position.y + rectangle1.attackBox.height >= rectangle2.position.y &&
        rectangle1.attackBox.position.y <= rectangle2.position.y + rectangle2.height
    );
}

function playerCollision({ player1, player2 }) {
    const dx = player1.position.x - player2.position.x;
    const dy = player1.position.y - player2.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const minDistance = player1.width / 2 + player2.width / 2;

    if (distance < minDistance) {
        const angle = Math.atan2(dy, dx);
        const overlap = minDistance - distance;
        const pushX = Math.cos(angle) * overlap;

        // Push only the enemy
        if (player1 === player) {
            player2.position.x -= pushX;
        } else {
            player1.position.x += pushX;
        }
    }
}

function resetGame() {
    player.health = maxHealth;
    enemy.health = maxHealth;
    player.position.x = 100;
    player.position.y = 0;
    enemy.position.x = 800;
    enemy.position.y = 100;
    timer = 60;
    updateHearts(player.health, playerHeartsContainer);
    updateHearts(enemy.health, enemyHeartsContainer);
    displayText.style.display = 'none';
    timerDisplay.innerHTML = timer;
    isGameOver = false;
    decreaseTimer();
}

function determineWinner({ player, enemy, timerId }) {
    clearTimeout(timerId);
    displayText.style.display = 'flex';
    if (player.health === enemy.health) {
        displayText.innerHTML = 'Tie';
    } else if (player.health > enemy.health) {
        displayText.innerHTML = 'Player 1 Wins';
        playerScore++;
        playerScoreDisplay.innerHTML = playerScore;
        playerScoreDisplay.classList.add('score-increase');
        setTimeout(() => {
            playerScoreDisplay.classList.remove('score-increase');
        }, 200);
    } else if (enemy.health > player.health) {
        displayText.innerHTML = 'Enemy Wins';
        enemyScore++;
        enemyScoreDisplay.innerHTML = enemyScore;
        enemyScoreDisplay.classList.add('score-increase');
        setTimeout(() => {
            enemyScoreDisplay.classList.remove('score-increase');
        }, 200);
    }
    setTimeout(resetGame, 3000);
}

let timer = 60;
let timerId;
function decreaseTimer() {
    if (timer > 0) {
        timerId = setTimeout(decreaseTimer, 1000);
        timer--;
        timerDisplay.innerHTML = timer;
    }

    if (timer === 0 && !isGameOver) {
        isGameOver = true;
        determineWinner({ player, enemy, timerId });
    }
}

decreaseTimer();

function animate() {
    window.requestAnimationFrame(animate);
    c.clearRect(0, 0, canvas.width, canvas.height);

    let playerDirection = 1;
    let enemyDirection = 1;

    if (!isGameOver) {
        // Player movement
        player.velocity.x = 0;
        if (keys.a.pressed && player.lastKey === 'a') {
            player.velocity.x = -5;
        } else if (keys.d.pressed && player.lastKey === 'd') {
            player.velocity.x = 5;
        }
        playerDirection = player.velocity.x < 0 ? -1 : 1;

        // Enemy AI
        if (enemy.position.x > player.position.x) {
            enemyDirection = -1;
            enemy.velocity.x = -3;
            enemy.attackBox.offset.x = -50;
        } else if (enemy.position.x < player.position.x) {
            enemyDirection = 1;
            enemy.velocity.x = 3;
            enemy.attackBox.offset.x = 50;
        }
        if (Math.abs(enemy.position.x - player.position.x) < 100 && Math.random() > 0.95) {
            enemy.attack();
        }

        // Enemy special move AI
        if (enemySpecialMeter >= maxSpecialMeter && Math.abs(enemy.position.x - player.position.x) > 200) {
            enemySpecialMeter = 0;
            const direction = enemy.position.x > player.position.x ? -1 : 1;
            projectiles.push(new Projectile({
                position: {
                    x: enemy.position.x + enemy.width / 2,
                    y: enemy.position.y + enemy.height / 2
                },
                velocity: {
                    x: 10 * direction,
                    y: 0
                },
                color: enemy.color
            }));
        }

        // Collision detection & health update
        if (
            rectangularCollision({ rectangle1: player, rectangle2: enemy }) &&
            player.isAttacking
        ) {
            player.isAttacking = false;
            enemy.health -= 10;
            if (enemy.health < 0) enemy.health = 0;
            playerSpecialMeter += 25; // Increase meter on hit
            if (playerSpecialMeter > maxSpecialMeter) playerSpecialMeter = maxSpecialMeter;
        }

        if (
            rectangularCollision({ rectangle1: enemy, rectangle2: player }) &&
            enemy.isAttacking
        ) {
            enemy.isAttacking = false;
            player.health -= 10;
            if (player.health < 0) player.health = 0;
            enemySpecialMeter += 25; // Increase meter on hit
            if (enemySpecialMeter > maxSpecialMeter) enemySpecialMeter = maxSpecialMeter;
        }

        // End game based on health
        if ((enemy.health <= 0 || player.health <= 0) && !isGameOver) {
            isGameOver = true;
            determineWinner({ player, enemy, timerId });
        }
    }

    // Update positions
    player.update();
    enemy.update();

    // Collision detection and resolution
    playerCollision({ player1: player, player2: enemy });

    // --- Health Bar Animation ---
    updateHearts(player.health, playerHeartsContainer);
    updateHearts(enemy.health, enemyHeartsContainer);
    updateSpecialMeter(playerSpecialMeter, playerSpecialMeterDisplay);
    updateSpecialMeter(enemySpecialMeter, enemySpecialMeterDisplay);

    // Draw attack effects
    for (let i = attackEffects.length - 1; i >= 0; i--) {
        const effect = attackEffects[i];
        effect.update();
        effect.draw();
        if (effect.life <= 0) {
            attackEffects.splice(i, 1);
        }
    }

    // Update and draw projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const projectile = projectiles[i];
        projectile.update();

        // remove projectiles that are off screen
        if (projectile.position.x + projectile.radius < 0 || projectile.position.x - projectile.radius > canvas.width) {
            projectiles.splice(i, 1);
            continue;
        }

        // projectile-enemy collision
        if (
            projectile.velocity.x > 0 && // projectile from player
            projectile.position.x + projectile.radius >= enemy.position.x &&
            projectile.position.x - projectile.radius <= enemy.position.x + enemy.width &&
            projectile.position.y + projectile.radius >= enemy.position.y &&
            projectile.position.y - projectile.radius <= enemy.position.y + enemy.height
        ) {
            // hit
            enemy.health -= 40; // more damage
            if (enemy.health < 0) enemy.health = 0;
            projectiles.splice(i, 1);
            // Add explosion effect
            for (let j = 0; j < 10; j++) {
                attackEffects.push(new AttackEffect({
                    position: {
                        x: projectile.position.x,
                        y: projectile.position.y
                    },
                    color: projectile.color
                }));
            }
        }

        // projectile-player collision
        if (
            projectile.velocity.x < 0 && // projectile from enemy
            projectile.position.x - projectile.radius <= player.position.x + player.width &&
            projectile.position.x + projectile.radius >= player.position.x &&
            projectile.position.y - projectile.radius <= player.position.y + player.height &&
            projectile.position.y + projectile.radius >= player.position.y
        ) {
            // hit
            player.health -= 40; // more damage
            if (player.health < 0) player.health = 0;
            projectiles.splice(i, 1);
            // Add explosion effect
            for (let j = 0; j < 10; j++) {
                attackEffects.push(new AttackEffect({
                    position: {
                        x: projectile.position.x,
                        y: projectile.position.y
                    },
                    color: projectile.color
                }));
            }
        }
    }

    // Draw sprites
    player.draw(playerDirection);
    enemy.draw(enemyDirection);
}

animate();

window.addEventListener('keydown', (event) => {
    switch (event.key) {
        case 'd':
            keys.d.pressed = true;
            player.lastKey = 'd';
            break;
        case 'a':
            keys.a.pressed = true;
            player.lastKey = 'a';
            break;
        case 'w':
            if (player.velocity.y === 0) { // Allow jump only when on the ground
                player.velocity.y = -20;
            }
            break;
        case ' ': // Spacebar
            player.attack();
            break;
        case 'j':
            player.attack();
            break;
        case 'f':
            if (playerSpecialMeter >= maxSpecialMeter) {
                playerSpecialMeter = 0;
                const direction = player.lastKey === 'a' ? -1 : 1;
                projectiles.push(new Projectile({
                    position: {
                        x: player.position.x + player.width / 2,
                        y: player.position.y + player.height / 2
                    },
                    velocity: {
                        x: 10 * direction,
                        y: 0
                    },
                    color: player.color
                }));
            }
            break;
    }
});

window.addEventListener('keyup', (event) => {
    switch (event.key) {
        case 'd':
            keys.d.pressed = false;
            break;
        case 'a':
            keys.a.pressed = false;
            break;
    }
});
