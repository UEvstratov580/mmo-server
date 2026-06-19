function distance(x1, y1, x2, y2) {
    return Math.sqrt((x2-x1)**2 + (y2-y1)**2);
}

function randomRange(min, max) {
    return Math.random() * (max - min) + min;
}

module.exports = { distance, randomRange };
