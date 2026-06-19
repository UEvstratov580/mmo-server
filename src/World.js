const Player = require('./Player');
const Monster = require('./Monster');

class World {
    constructor() {
        this.players = new Map();
        this.monsters = [];
        this.nextId = 1;

        for (let i = 0; i < 3; i++) {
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
                    closest.hp -= 10;
                    if (closest.hp <= 0) {
                        closest.respawn();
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
                y: Math.round(player.y)
            });
        }

        const monstersData = this.monsters.map(m => ({
            id: m.id,
            x: Math.round(m.x),
            y: Math.round(m.y),
            hp: m.hp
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
