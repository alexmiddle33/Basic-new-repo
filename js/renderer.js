// renderer.js — all canvas draw calls, reads state only, never mutates it

const PLAYER_COLOR = '#FFD700';
const CAR_COLORS = ['#e74c3c', '#3498db', '#e67e22', '#9b59b6', '#1abc9c', '#e91e63'];
const GRASS_COLORS = ['#5a8c3a', '#4e7d31'];
const ROAD_COLOR = '#555555';
const ROAD_LINE_COLOR = '#ffffff';

export function draw(ctx, canvasWidth, canvasHeight, world, player, obstacles, score, state, cameraY) {
  // Clear
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  // Save and translate for world-space drawing
  ctx.save();
  ctx.translate(0, -cameraY);

  // Draw lanes
  for (const lane of world) {
    if (lane.type === 'grass') {
      ctx.fillStyle = lane.color;
      ctx.fillRect(0, lane.y, canvasWidth, lane.height);
    } else if (lane.type === 'road') {
      ctx.fillStyle = ROAD_COLOR;
      ctx.fillRect(0, lane.y, canvasWidth, lane.height);

      // Dashed center line
      ctx.save();
      ctx.strokeStyle = ROAD_LINE_COLOR;
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 14]);
      ctx.globalAlpha = 0.4;
      const midY = lane.y + lane.height / 2;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(canvasWidth, midY);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Draw cars
  for (const lane of world) {
    if (lane.type !== 'road') continue;
    const cars = obstacles.get(lane.laneIndex);
    if (!cars) continue;
    const carColor = CAR_COLORS[lane.laneIndex % CAR_COLORS.length];
    for (const car of cars) {
      // Car body
      ctx.fillStyle = carColor;
      ctx.fillRect(car.x, car.y, car.width, car.height);

      // Car outline
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(car.x, car.y, car.width, car.height);

      // Windshield
      ctx.fillStyle = 'rgba(200,230,255,0.6)';
      const wMargin = car.width * 0.15;
      const wTop = car.y + car.height * 0.15;
      const wH = car.height * 0.35;
      ctx.fillRect(car.x + wMargin, wTop, car.width - wMargin * 2, wH);
    }
  }

  // Draw player
  if (player.alive || state === 'GAME_OVER') {
    const px = player.renderX;
    const py = player.renderY;
    const size = player.size;

    ctx.fillStyle = PLAYER_COLOR;
    ctx.fillRect(px, py, size, size);

    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, size, size);

    // Eyes — indicate facing direction
    ctx.fillStyle = '#222';
    const eyeSize = 5;
    const ex = px + size * 0.25;
    const ey = py + size * 0.25;
    const ex2 = px + size * 0.6;
    ctx.fillRect(ex, ey, eyeSize, eyeSize);
    ctx.fillRect(ex2, ey, eyeSize, eyeSize);
  }

  ctx.restore(); // back to screen space

  // Score
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(8, 8, 120, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`Score: ${score}`, 16, 31);

  // GAME OVER overlay
  if (state === 'GAME_OVER') {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.fillStyle = '#ff4444';
    ctx.font = 'bold 52px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvasWidth / 2, canvasHeight / 2 - 30);

    ctx.fillStyle = '#ffffff';
    ctx.font = '22px monospace';
    ctx.fillText(`Score: ${score}`, canvasWidth / 2, canvasHeight / 2 + 20);

    ctx.fillStyle = '#aaaaaa';
    ctx.font = '18px monospace';
    ctx.fillText('Press R or Enter to restart', canvasWidth / 2, canvasHeight / 2 + 60);

    ctx.textAlign = 'left';
  }
}
