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
                // Шукаємо найближчого монстра в радіусі 80
                let closest = null;
                let minDist = 80;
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
                    for (const [id, p] of this.players) {
                        if (p.ws.readyState === 1) {
                            p.ws.send(attackMsg);
                        }
                    }
                    
                    // Якщо монстр помер
                    if (closest.hp <= 0) {
                        // Даємо досвід гравцю
                        const expGain = 10 + Math.floor(Math.random() * 10);
                        player.addExp(expGain);
                        
                        // Відправляємо повідомлення про смерть монстра
                        const deathMsg = JSON.stringify({
                            type: 'monster_death',
                            monsterId: closest.id,
                            playerId: player.id,
                            expGain: expGain,
                            level: player.level
                        });
                        for (const [id, p] of this.players) {
                            if (p.ws.readyState === 1) {
                                p.ws.send(deathMsg);
                            }
                        }
                        
                        // Респавнимо монстра
                        closest.respawn();
                    }
                }
                break;
            
            case 'chat':
                // Розсилаємо повідомлення всім гравцям
                const chatMsg = JSON.stringify({
                    type: 'chat',
                    playerId: player.id,
                    playerName: player.name || 'Player ' + player.id,
                    message: data.message,
                    timestamp: Date.now()
                });
                for (const [id, p] of this.players) {
                    if (p.ws.readyState === 1) {
                        p.ws.send(chatMsg);
                    }
                }
                break;
        }
    }

    update() {
        for (const [id, player] of this.players) {
            const dx = player.targetX - player.x;
            const dy = player.targetY - player.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist > 2) {
                const speed = 150 / 10;
                player.x += (dx / dist) * speed;
                player.y += (dy / dist) * speed;
            }
        }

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
