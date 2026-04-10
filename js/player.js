// player.js — player state, hop tween, movement

import { GRID_SIZE } from './world.js';

const HOP_DURATION = 0.12; // seconds
const PLAYER_MARGIN = 4;   // hitbox shrink on each side

export function createPlayer(startCol, startRow, canvasWidth) {
  const cols = Math.floor(canvasWidth / GRID_SIZE);
  const renderX = startCol * GRID_SIZE;
  const renderY = -startRow * GRID_SIZE; // world y: row 0 → y=0, row N → y=-N*GRID_SIZE

  return {
    gridCol: startCol,
    gridRow: startRow,
    renderX,
    renderY,
    targetX: renderX,
    targetY: renderY,
    prevX: renderX,
    prevY: renderY,
    hopProgress: 1,         // 1 = idle (no active hop)
    inputQueue: null,       // pending direction: 'up'|'down'|'left'|'right'|null
    alive: true,
    size: GRID_SIZE - 4,    // visual size (slightly smaller than grid cell)
    cols,
  };
}

export function resetPlayer(player, startCol, startRow) {
  player.gridCol = startCol;
  player.gridRow = startRow;
  player.renderX = startCol * GRID_SIZE;
  player.renderY = -startRow * GRID_SIZE;
  player.targetX = player.renderX;
  player.targetY = player.renderY;
  player.prevX = player.renderX;
  player.prevY = player.renderY;
  player.hopProgress = 1;
  player.inputQueue = null;
  player.alive = true;
}

export function enqueueInput(player, direction) {
  if (player.hopProgress < 1) {
    // Mid-hop: queue up to one pending input
    player.inputQueue = direction;
  } else {
    // Idle: start hop immediately
    startHop(player, direction);
  }
}

function startHop(player, direction) {
  const prevCol = player.gridCol;
  const prevRow = player.gridRow;

  let newCol = prevCol;
  let newRow = prevRow;

  if (direction === 'up')    newRow += 1;
  if (direction === 'down')  newRow -= 1;
  if (direction === 'left')  newCol -= 1;
  if (direction === 'right') newCol += 1;

  // Clamp horizontally
  newCol = Math.max(0, Math.min(player.cols - 1, newCol));
  // Don't allow moving behind start
  newRow = Math.max(0, newRow);

  player.gridCol = newCol;
  player.gridRow = newRow;

  player.prevX = player.renderX;
  player.prevY = player.renderY;
  player.targetX = newCol * GRID_SIZE;
  player.targetY = -newRow * GRID_SIZE;
  player.hopProgress = 0;
  player.inputQueue = null;
}

export function updatePlayer(player, dt) {
  if (player.hopProgress >= 1) {
    // Consume queued input
    if (player.inputQueue !== null) {
      startHop(player, player.inputQueue);
      player.inputQueue = null;
    }
    return;
  }

  player.hopProgress = Math.min(1, player.hopProgress + dt / HOP_DURATION);

  // Ease-out interpolation for a snappy feel
  const t = easeOut(player.hopProgress);
  player.renderX = lerp(player.prevX, player.targetX, t);
  player.renderY = lerp(player.prevY, player.targetY, t);

  if (player.hopProgress >= 1) {
    player.renderX = player.targetX;
    player.renderY = player.targetY;
    // Consume queued input on snap
    if (player.inputQueue !== null) {
      startHop(player, player.inputQueue);
      player.inputQueue = null;
    }
  }
}

// Returns AABB in world coordinates, shrunk by PLAYER_MARGIN for forgiving collisions
export function getPlayerRect(player) {
  return {
    x: player.renderX + PLAYER_MARGIN,
    y: player.renderY + PLAYER_MARGIN,
    w: player.size - PLAYER_MARGIN * 2,
    h: player.size - PLAYER_MARGIN * 2,
  };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOut(t) {
  return 1 - Math.pow(1 - t, 2);
}
