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
    }
}

module.exports = Player;
