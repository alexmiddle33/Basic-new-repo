// obstacles.js — car spawning, movement, recycling

import { GRID_SIZE } from './world.js';

const CAR_WIDTH  = Math.round(GRID_SIZE * 1.6);
const CAR_HEIGHT = Math.round(GRID_SIZE * 0.7);
const CARS_PER_LANE = 4;

// Map<laneIndex, Car[]>
const carMap = new Map();

function seededRandom(seed) {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

function spawnCarsForLane(lane, canvasWidth) {
  const cars = [];
  const gap = canvasWidth / CARS_PER_LANE;

  for (let i = 0; i < CARS_PER_LANE; i++) {
    const offset = seededRandom(lane.laneIndex * 31 + i * 17) * gap;
    const startX = lane.direction > 0
      ? -(i + 1) * gap + offset  // entering from left
      : canvasWidth + i * gap - offset; // entering from right

    const carY = lane.y + (lane.height - CAR_HEIGHT) / 2;

    cars.push({
      x: startX,
      y: carY,
      width: CAR_WIDTH,
      height: CAR_HEIGHT,
      speed: lane.speed * lane.direction,
      laneIndex: lane.laneIndex,
      canvasWidth,
    });
  }

  carMap.set(lane.laneIndex, cars);
}

export function initObstaclesForLane(lane, canvasWidth) {
  if (carMap.has(lane.laneIndex)) return;
  if (lane.type !== 'road') return;
  spawnCarsForLane(lane, canvasWidth);
}

export function updateObstacles(visibleLanes, dt) {
  for (const lane of visibleLanes) {
    if (lane.type !== 'road') continue;
    const cars = carMap.get(lane.laneIndex);
    if (!cars) continue;

    for (const car of cars) {
      car.x += car.speed * dt;

      // Recycle off-screen cars
      if (car.speed > 0 && car.x > car.canvasWidth + car.width) {
        car.x = -car.width - Math.random() * 80;
      } else if (car.speed < 0 && car.x < -car.width * 2) {
        car.x = car.canvasWidth + car.width + Math.random() * 80;
      }
    }
  }
}

export function getCarsInLane(laneIndex) {
  return carMap.get(laneIndex) || [];
}

export function resetObstacles() {
  carMap.clear();
}

// Returns the full car map for rendering
export function getObstacleMap() {
  return carMap;
}
