// game.js — entry point: game loop, state machine, score, collision, input

import { draw } from './renderer.js';
import {
  initWorld, ensureLanesGenerated, getLanesInView, getLane, GRID_SIZE
} from './world.js';
import {
  createPlayer, resetPlayer, enqueueInput, updatePlayer, getPlayerRect
} from './player.js';
import {
  initObstaclesForLane, updateObstacles, getCarsInLane,
  resetObstacles, getObstacleMap
} from './obstacles.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const CANVAS_WIDTH  = canvas.width;
const CANVAS_HEIGHT = canvas.height;

// Camera: keep player roughly 2/3 down the screen
const CAMERA_OFFSET = Math.floor(CANVAS_HEIGHT * 0.65);

// Starting grid position
const START_COL = Math.floor((CANVAS_WIDTH / GRID_SIZE) / 2);
const START_ROW = 0;

// States
const STATE_PLAYING   = 'PLAYING';
const STATE_GAME_OVER = 'GAME_OVER';

let state = STATE_PLAYING;
let score = 0;
let maxRow = 0;   // furthest row ever reached (score tracks this)
let cameraRow = 0; // camera tracks player row (discrete, not tween)
let cameraY = 0;

let player = createPlayer(START_COL, START_ROW, CANVAS_WIDTH);

// Input
const keysPressed = new Set();

document.addEventListener('keydown', (e) => {
  if (e.repeat) return;

  if (state === STATE_GAME_OVER) {
    if (e.key === 'r' || e.key === 'R' || e.key === 'Enter') {
      restart();
    }
    return;
  }

  if (state === STATE_PLAYING) {
    switch (e.key) {
      case 'ArrowUp':    case 'w': case 'W': enqueueInput(player, 'up');    break;
      case 'ArrowDown':  case 's': case 'S': enqueueInput(player, 'down');  break;
      case 'ArrowLeft':  case 'a': case 'A': enqueueInput(player, 'left');  break;
      case 'ArrowRight': case 'd': case 'D': enqueueInput(player, 'right'); break;
    }
    // Prevent page scrolling on arrow keys
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
    }
  }
});

function restart() {
  resetObstacles();
  initWorld();

  player = createPlayer(START_COL, START_ROW, CANVAS_WIDTH);
  score = 0;
  maxRow = 0;
  cameraRow = 0;
  cameraY = computeCameraY(0);
  state = STATE_PLAYING;
}

function computeCameraY(row) {
  // World y of the row: -row * GRID_SIZE
  // We want player to appear at CAMERA_OFFSET from top of canvas
  // screen_y = world_y - cameraY => cameraY = world_y - screen_y
  const worldY = -row * GRID_SIZE;
  return worldY - (CANVAS_HEIGHT - CAMERA_OFFSET);
}

function checkCollisions() {
  if (!player.alive) return;

  const pr = getPlayerRect(player);

  // Death by falling off bottom of viewport
  const playerScreenY = player.renderY - cameraY;
  if (playerScreenY > CANVAS_HEIGHT + GRID_SIZE) {
    player.alive = false;
    state = STATE_GAME_OVER;
    return;
  }

  // Death by car collision (AABB)
  const lane = getLane(player.gridRow);
  if (lane && lane.type === 'road') {
    const cars = getCarsInLane(lane.laneIndex);
    for (const car of cars) {
      if (aabbOverlap(pr, { x: car.x, y: car.y, w: car.width, h: car.height })) {
        player.alive = false;
        state = STATE_GAME_OVER;
        return;
      }
    }
  }
}

function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

let lastTime = null;

function tick(now) {
  requestAnimationFrame(tick);

  // Skip first frame to avoid huge dt
  if (lastTime === null) {
    lastTime = now;
    return;
  }

  const dt = Math.min((now - lastTime) / 1000, 0.1); // cap at 100ms
  lastTime = now;

  if (state === STATE_PLAYING) {
    updatePlayer(player, dt);

    // Advance camera discretely when player reaches a new row
    if (player.gridRow > cameraRow) {
      cameraRow = player.gridRow;
      cameraY = computeCameraY(cameraRow);
    }

    // Score: furthest row reached
    if (player.gridRow > maxRow) {
      maxRow = player.gridRow;
      score = maxRow;
    }

    // Ensure enough lanes are generated ahead
    ensureLanesGenerated(player.gridRow + 20);

    // Get visible lanes and init/update obstacles
    const visibleLanes = getLanesInView(cameraY, CANVAS_HEIGHT);
    for (const lane of visibleLanes) {
      initObstaclesForLane(lane, CANVAS_WIDTH);
    }
    updateObstacles(visibleLanes, dt);

    checkCollisions();
  }

  const visibleLanes = getLanesInView(cameraY, CANVAS_HEIGHT);
  draw(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, visibleLanes, player, getObstacleMap(), score, state, cameraY);
}

// Init and start
initWorld();
cameraY = computeCameraY(START_ROW);
requestAnimationFrame(tick);
