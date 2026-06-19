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
        this.attackCooldown = 0;
        
        // Нові параметри
        this.viewRadius = 150;      // Радіус огляду (пікселі)
        this.shootRadius = 200;     // Радіус стрільби
        this.ammo = 10;             // Поточні набої
        this.maxAmmo = 10;          // Максимум набоїв
        this.reloadTimer = 0;       // Таймер перезарядки
        this.reloadSpeed = 3;       // Секунд на перезарядку
        this.coins = 0;             // Очки за вбивство
        this.shootCooldown = 0;     // Кулдаун між пострілами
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
            this.coins += 5; // Бонус за рівень
            
            const levelUpMsg = JSON.stringify({
                type: 'level_up',
                playerId: this.id,
                level: this.level,
                maxHp: this.maxHp,
                attack: this.attack,
                coins: this.coins
            });
            if (this.ws.readyState === 1) {
                this.ws.send(levelUpMsg);
            }
        }
    }

    // Додаємо очки за вбивство
    addCoins(amount) {
        this.coins += amount;
        const coinMsg = JSON.stringify({
            type: 'coins_update',
            coins: this.coins
        });
        if (this.ws.readyState === 1) {
            this.ws.send(coinMsg);
        }
    }

    // Перезарядка
    reload() {
        if (this.reloadTimer <= 0 && this.ammo < this.maxAmmo) {
            this.reloadTimer = this.reloadSpeed * 10; // *10 для оновлень
            return true;
        }
        return false;
    }

    // Постріл
    shoot() {
        if (this.ammo > 0 && this.shootCooldown <= 0) {
            this.ammo--;
            this.shootCooldown = 5; // Кулдаун між пострілами
            return true;
        }
        return false;
    }

    update() {
        // Оновлюємо кулдаун
        if (this.shootCooldown > 0) this.shootCooldown--;
        if (this.attackCooldown > 0) this.attackCooldown--;
        
        // Перезарядка
        if (this.reloadTimer > 0) {
            this.reloadTimer--;
            if (this.reloadTimer === 0) {
                this.ammo = this.maxAmmo;
                // Відправляємо повідомлення про перезарядку
                const reloadMsg = JSON.stringify({
                    type: 'reload_complete',
                    ammo: this.ammo,
                    maxAmmo: this.maxAmmo
                });
                if (this.ws.readyState === 1) {
                    this.ws.send(reloadMsg);
                }
            }
        }
    }
}

module.exports = Player;
