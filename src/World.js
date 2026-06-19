const Player = require('./Player');
const Monster = require('./Monster');

class World {
    constructor() {
        this.players = new Map();
        this.monsters = [];
        this.nextId = 1;

        for (let i = 0; i < 5; i++) {
            this.monsters.push(new Monster(
                Math.random() * 800 + 100,
                Math.random() * 600 + 100
            ));
        }
    }

    addPlayer(ws) {
        const id = this.nextId++;
        const player = new Player(id, ws,
            Math.random() * 800 + 100,
            Math.random() * 600 + 100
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
                player.targetX = data.x;
                player.targetY = data.y;
                break;
            
            case 'attack':
                this.performAttack(player);
                break;
        }
    }

    performAttack(player) {
        // Шукаємо найближчого монстра в радіусі 60
        let closest = null;
        let minDist = 60;
        for (const monster of this.monsters) {
            const dx = monster.x - player.x;
            const dy = monster.y - player.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < minDist) {
                minDist = dist;
                closest = monster;
            }
        }
        
        if (closest) {
            // Наносимо шкоду
            const damage = player.attack + Math.floor(Math.random() * 5);
            closest.hp -= damage;
            
            // Відправляємо повідомлення про атаку всім гравцям
            const attackMsg = JSON.stringify({
                type: 'attack_info',
                playerId: player.id,
                monsterId: closest.id,
                damage: damage,
                monsterHp: closest.hp
            });
            this.broadcast(attackMsg);
            
            // Якщо монстр помер
            if (closest.hp <= 0) {
                const expGain = 10 + Math.floor(Math.random() * 10);
                player.addExp(expGain);
                
                const deathMsg = JSON.stringify({
                    type: 'monster_death',
                    monsterId: closest.id,
                    playerId: player.id,
                    expGain: expGain,
                    level: player.level
                });
                this.broadcast(deathMsg);
                
                closest.respawn();
            }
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
        // Оновлюємо гравців з перевіркою колізій
        for (const [id, player] of this.players) {
            let newX = player.x;
            let newY = player.y;
            
            const dx = player.targetX - player.x;
            const dy = player.targetY - player.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist > 2) {
                const speed = 150 / 10;
                const stepX = (dx / dist) * speed;
                const stepY = (dy / dist) * speed;
                
                // Перевіряємо колізію з монстрами
                let blocked = false;
                for (const monster of this.monsters) {
                    const testX = player.x + stepX;
                    const testY = player.y + stepY;
                    const mDx = monster.x - testX;
                    const mDy = monster.y - testY;
                    const mDist = Math.sqrt(mDx*mDx + mDy*mDy);
                    
                    // Якщо гравець занадто близько до монстра
                    if (mDist < 35) { // Радіус колізії
                        // Перевіряємо, чи можемо атакувати
                        if (player.attackCooldown <= 0) {
                            this.performAttack(player);
                            player.attackCooldown = 20; // Кулдаун
                        }
                        blocked = true;
                        break;
                    }
                }
                
                if (!blocked) {
                    player.x += stepX;
                    player.y += stepY;
                }
            }
            
            // Зменшуємо кулдаун атаки
            if (player.attackCooldown > 0) {
                player.attackCooldown--;
            }
        }

        // Оновлюємо монстрів
        for (const monster of this.monsters) {
            monster.update();
        }
    }

    broadcastState() {
        const playersData = [];
        for (const [id, player] of this.players) {
            playersData.push({
                id: player.id,
                x: Math.round(player.x),
                y: Math.round(player.y),
                level: player.level,
                hp: player.hp,
                maxHp: player.maxHp,
                name: player.name || 'Player ' + player.id
            });
        }

        const monstersData = this.monsters.map(m => ({
            id: m.id,
            x: Math.round(m.x),
            y: Math.round(m.y),
            hp: m.hp,
            maxHp: m.maxHp
        }));

        const message = JSON.stringify({
            type: 'state',
            players: playersData,
            monsters: monstersData,
            timestamp: Date.now()
        });

        for (const [id, player] of this.players) {
            if (player.ws.readyState === 1) {
                player.ws.send(message);
            }
        }
    }
}

module.exports = World;
