class Monster {
    constructor(x, y) {
        this.id = Math.random().toString(36).substr(2, 6);
        this.x = x;
        this.y = y;
        this.targetX = x;
        this.targetY = y;
        this.maxHp = 50 + Math.floor(Math.random() * 30);
        this.hp = this.maxHp;
        this.moveTimer = 0;
    }

    update() {
        this.moveTimer++;
        if (this.moveTimer > 60) {
            this.moveTimer = 0;
            this.targetX = Math.max(50, Math.min(950, this.x + (Math.random() - 0.5) * 200));
            this.targetY = Math.max(50, Math.min(750, this.y + (Math.random() - 0.5) * 200));
        }

        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (dist > 3) {
            const speed = 60 / 10;
            this.x += (dx / dist) * speed;
            this.y += (dy / dist) * speed;
        }
    }

    respawn() {
        this.x = Math.random() * 800 + 100;
        this.y = Math.random() * 600 + 100;
        this.maxHp = 50 + Math.floor(Math.random() * 30);
        this.hp = this.maxHp;
        this.targetX = this.x;
        this.targetY = this.y;
    }
}

module.exports = Monster;
