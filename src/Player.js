class Player {
    constructor(id, ws, x, y) {
        this.id = id;
        this.ws = ws;
        this.x = x;
        this.y = y;
        this.targetX = x;
        this.targetY = y;
        this.hp = 100;
        this.maxHp = 100;
        this.attack = 10;
        this.level = 1;
        this.exp = 0;
        this.maxExp = 50;
        this.name = 'Player ' + id;
    }
    
    addExp(amount) {
        this.exp += amount;
        while (this.exp >= this.maxExp) {
            this.exp -= this.maxExp;
            this.level++;
            this.maxExp = Math.floor(this.maxExp * 1.5);
            this.maxHp += 20;
            this.hp = this.maxHp;
            this.attack += 5;
            
            // Відправляємо повідомлення про підвищення рівня
            const levelUpMsg = JSON.stringify({
                type: 'level_up',
                playerId: this.id,
                level: this.level,
                maxHp: this.maxHp,
                attack: this.attack
            });
            if (this.ws.readyState === 1) {
                this.ws.send(levelUpMsg);
            }
        }
    }
}

module.exports = Player;
