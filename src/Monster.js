class Monster {
    constructor(x, y, isBoss = false) {
        this.id = Math.random().toString(36).substr(2, 6);
        this.x = x;
        this.y = y;
        this.targetX = x;
        this.targetY = y;
        this.isBoss = isBoss;
        
        if (isBoss) {
            this.maxHp = 200 + Math.floor(Math.random() * 100);
            this.hp = this.maxHp;
            this.size = 40;
            this.speed = 30;
            this.color = '#FF6B00';
        } else {
            this.maxHp = 50 + Math.floor(Math.random() * 30);
            this.hp = this.maxHp;
            this.size = 25;
            this.speed = 60;
            this.color = '#FF0000';
        }
        
        this.moveTimer = 0;
    }

    update() {
        this.moveTimer++;
        if (this.moveTimer > (this.isBoss ? 120 : 60)) {
            this.moveTimer = 0;
            this.targetX = Math.max(50, Math.min(950, this.x + (Math.random() - 0.5) * (this.isBoss ? 100 : 200)));
            this.targetY = Math.max(50, Math.min(750, this.y + (Math.random() - 0.5) * (this.isBoss ? 100 : 200)));
        }

        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (dist > 5) {
            const speed = this.speed / 10;
            this.x += (dx / dist) * speed;
            this.y += (dy / dist) * speed;
        }
    }

    respawn() {
        this.x = Math.random() * 800 + 100;
        this.y = Math.random() * 600 + 100;
        if (this.isBoss) {
            this.maxHp = 200 + Math.floor(Math.random() * 100);
            this.hp = this.maxHp;
        } else {
            this.maxHp = 50 + Math.floor(Math.random() * 30);
            this.hp = this.maxHp;
        }
        this.targetX = this.x;
        this.targetY = this.y;
    }
}

module.exports = Monster;
