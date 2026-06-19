const WebSocket = require('ws');
const World = require('./src/World');

const PORT = process.env.PORT || 8080;
const world = new World();

const wss = new WebSocket.Server({ port: PORT });

console.log('MMORPG Server started on port ' + PORT);

wss.on('connection', (ws) => {
    console.log('New player connected');

    const player = world.addPlayer(ws);
    ws.send(JSON.stringify({ type: 'init', id: player.id }));

    ws.on('message', (rawData) => {
        try {
            const data = JSON.parse(rawData.toString());
            world.handlePlayerMessage(player.id, data);
        } catch (err) {
            console.error('Error:', err);
        }
    });

    ws.on('close', () => {
        console.log('Player ' + player.id + ' disconnected');
        world.removePlayer(player.id);
    });
});

setInterval(() => {
    world.update();
    world.broadcastState();
}, 100);

setInterval(() => {
    console.log('Online: ' + world.players.size + ' players, ' + world.monsters.length + ' monsters');
}, 5000);
