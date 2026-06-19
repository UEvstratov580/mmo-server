const Player = require('./Player');
const Monster = require('./Monster');

class World {
    constructor() {
        this.players = new Map();
        this.monsters = [];
        this.nextId = 1;
        this.mapWidth = 1000;
        this.mapHeight = 800;

        // Створюємо монстрів (звичайні + боси)
        for (let i = 0; i < 10; i++) {
            const isBoss = i === 0; // Перший - бос
            this.monsters.push(new Monster(
                Math.random() * this.mapWidth,
                Math.random() * this.mapHeight,
                isBoss
            ));
        }
    }

    addPlayer(ws) {
        const id = this.nextId++;
        const player = new Player(id, ws,
            Math.random() * this.mapWidth,
            Math.random() * this.mapHeight
        );
        this.players.set(id, player);
        return player;
    }

    removePlayer(id) {
        this.players.delete(id);
    }

    handlePlayerMessage(playerId, data) {
        const player = this.players.get(playerId);
        if (!player) return;

        switch (data.type) {
            case 'move':
                player.targetX = Math.max(0, Math.min(this.mapWidth, data.x));
                player.targetY = Math.max(0, Math.min(this.mapHeight, data.y));
                break;

            case 'shoot':
                // Перевіряємо, чи можна стріляти
                if (player.shoot()) {
                    const targetX = data.targetX || player.targetX;
                    const targetY = data.targetY || player.targetY;
                    this.performShoot(player, targetX, targetY);
                } else if (player.ammo <= 0 && player.reloadTimer <= 0) {
                    // Автоматична перезарядка
                    player.reload();
                    const reloadStartMsg = JSON.stringify({
                        type: 'reload_start',
                        reloadTime: player.reloadSpeed
                    });
                    if (player.ws.readyState === 1) {
                        player.ws.send(reloadStartMsg);
                    }
                }
                break;

            case 'reload':
                player.reload();
                break;

            case 'upgrade':
                this.handleUpgrade(player, data.stat);
                break;
        }
    }

    performShoot(player, targetX, targetY) {
        // Шукаємо монстра, який знаходиться в радіусі стрільби та на лінії пострілу
        let hitMonster = null;
        let minDist = player.shootRadius;

        for (const monster of this.monsters) {
            const dx = monster.x - player.x;
            const dy = monster.y - player.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            // Перевіряємо відстань до монстра
            if (dist < minDist) {
                // Перевіряємо, чи монстр на лінії пострілу
                const angleToMonster = Math.atan2(dy, dx);
                const angleToTarget = Math.atan2(targetY - player.y, targetX - player.x);
                const angleDiff = Math.abs(angleToMonster - angleToTarget);
                
                // Якщо кут менше 0.3 радіан (~17 градусів)
                if (angleDiff < 0.3 || angleDiff > Math.PI * 2 - 0.3) {
                    minDist = dist;
                    hitMonster = monster;
                }
            }
        }

        if (hitMonster) {
            const damage = player.attack + Math.floor(Math.random() * 5);
            hitMonster.hp -= damage;

            const attackMsg = JSON.stringify({
                type: 'attack_info',
                playerId: player.id,
                monsterId: hitMonster.id,
                damage: damage,
                monsterHp: hitMonster.hp,
                ammo: player.ammo,
                maxAmmo: player.maxAmmo
            });
            this.broadcast(attackMsg);

            if (hitMonster.hp <= 0) {
                const expGain = hitMonster.isBoss ? 50 + Math.floor(Math.random() * 30) : 10 + Math.floor(Math.random() * 10);
                const coinGain = hitMonster.isBoss ? 20 + Math.floor(Math.random() * 10) : 5 + Math.floor(Math.random() * 5);
                
                player.addExp(expGain);
                player.addCoins(coinGain);

                const deathMsg = JSON.stringify({
                    type: 'monster_death',
                    monsterId: hitMonster.id,
                    playerId: player.id,
                    expGain: expGain,
                    coinGain: coinGain,
                    level: player.level,
                    isBoss: hitMonster.isBoss
                });
                this.broadcast(deathMsg);

                // Респавн монстра
                hitMonster.respawn();
            }
        }
    }

    handleUpgrade(player, stat) {
        const cost = {
            viewRadius: 20,
            shootRadius: 25,
            maxAmmo: 15,
            reloadSpeed: 30
        };

        if (player.coins < cost[stat]) return;

        switch (stat) {
            case 'viewRadius':
                player.viewRadius += 20;
                break;
            case 'shootRadius':
                player.shootRadius += 25;
                break;
            case 'maxAmmo':
                player.maxAmmo += 2;
                player.ammo = player.maxAmmo;
                break;
            case 'reloadSpeed':
                player.reloadSpeed = Math.max(1, player.reloadSpeed - 0.5);
                break;
        }

        player.coins -= cost[stat];

        const upgradeMsg = JSON.stringify({
            type: 'upgrade_complete',
            stat: stat,
            value: player[stat],
            coins: player.coins
        });
        if (player.ws.readyState === 1) {
            player.ws.send(upgradeMsg);
        }
    }

    broadcast(message) {
        for (const [id, player] of this.players) {
            if (player.ws.readyState === 1) {
                player.ws.send(message);
            }
        }
    }

    update() {
        // Оновлюємо гравців
        for (const [id, player] of this.players) {
            player.update();
            
            const dx = player.targetX - player.x;
            const dy = player.targetY - player.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist > 2) {
                const speed = 150 / 10;
                const stepX = (dx / dist) * speed;
                const stepY = (dy / dist) * speed;
                
                // Перевіряємо колізії з монстрами
                let blocked = false;
                for (const monster of this.monsters) {
                    const testX = player.x + stepX;
                    const testY = player.y + stepY;
                    const mDx = monster.x - testX;
                    const mDy = monster.y - testY;
                    const mDist = Math.sqrt(mDx*mDx + mDy*mDy);
                    
                    if (mDist < 35) {
                        blocked = true;
                        break;
                    }
                }
                
                if (!blocked) {
                    player.x = Math.max(0, Math.min(this.mapWidth, player.x + stepX));
                    player.y = Math.max(0, Math.min(this.mapHeight, player.y + stepY));
                }
            }
        }

        // Оновлюємо монстрів
        for (const monster of this.monsters) {
            monster.update();
        }
    }

    broadcastState() {
        for (const [id, player] of this.players) {
            if (player.ws.readyState !== 1) continue;

            // Збираємо гравців у радіусі огляду
            const playersData = [];
            for (const [otherId, other] of this.players) {
                if (otherId === id) continue;
                const dx = other.x - player.x;
                const dy = other.y - player.y;
                const dist = Math.sqrt(dx*dx + dy*dy);
                if (dist < player.viewRadius) {
                    playersData.push({
                        id: other.id,
                        x: Math.round(other.x),
                        y: Math.round(other.y),
                        level: other.level,
                        hp: other.hp,
                        maxHp: other.maxHp,
                        name: other.name || 'Player ' + other.id
                    });
                }
            }

            // Збираємо монстрів у радіусі огляду
            const monstersData = [];
            for (const monster of this.monsters) {
                const dx = monster.x - player.x;
                const dy = monster.y - player.y;
                const dist = Math.sqrt(dx*dx + dy*dy);
                if (dist < player.viewRadius) {
                    monstersData.push({
                        id: monster.id,
                        x: Math.round(monster.x),
                        y: Math.round(monster.y),
                        hp: monster.hp,
                        maxHp: monster.maxHp,
                        isBoss: monster.isBoss
                    });
                }
            }

            const message = JSON.stringify({
                type: 'state',
                players: playersData,
                monsters: monstersData,
                myData: {
                    hp: player.hp,
                    maxHp: player.maxHp,
                    level: player.level,
                    exp: player.exp,
                    maxExp: player.maxExp,
                    coins: player.coins,
                    ammo: player.ammo,
                    maxAmmo: player.maxAmmo,
                    viewRadius: player.viewRadius,
                    shootRadius: player.shootRadius,
                    reloadSpeed: player.reloadSpeed,
                    reloadTimer: player.reloadTimer
                },
                timestamp: Date.now()
            });
            player.ws.send(message);
        }
    }
}

module.exports = World;
