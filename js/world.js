// world.js — lane generation, camera queries

export const GRID_SIZE = 48;

const GRASS_COLORS = ['#5a8c3a', '#4e7d31'];

// All lanes ever generated, indexed by laneIndex (0 = starting row, increases going forward)
const laneHistory = [];

// Track generation state
let segmentLanesLeft = 0;
let segmentType = 'grass';
let nextLaneIndex = 0;

export function initWorld() {
  laneHistory.length = 0;
  segmentLanesLeft = 0;
  segmentType = 'grass';
  nextLaneIndex = 0;

  // Pre-generate enough lanes to fill the screen + buffer
  for (let i = 0; i < 30; i++) {
    generateNextLane();
  }
}

function seededRandom(seed) {
  // Simple deterministic pseudo-random from a seed integer
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

function generateNextLane() {
  const index = nextLaneIndex;

  if (segmentLanesLeft <= 0) {
    // Start a new segment
    const r = seededRandom(index * 7 + 3);
    if (index < 3 || segmentType === 'road') {
      segmentType = 'grass';
      segmentLanesLeft = Math.floor(seededRandom(index * 3 + 1) * 3) + 2; // 2–4
    } else {
      segmentType = 'road';
      segmentLanesLeft = Math.floor(seededRandom(index * 5 + 2) * 4) + 2; // 2–5
    }
  }

  segmentLanesLeft--;

  // y in world space: row 0 is the starting position (bottom area of screen)
  // laneIndex increases going "forward" (up on screen), so y decreases
  const y = -index * GRID_SIZE;

  let lane;
  if (segmentType === 'grass') {
    lane = {
      type: 'grass',
      laneIndex: index,
      y,
      height: GRID_SIZE,
      color: GRASS_COLORS[index % 2],
      speed: 0,
      direction: 1,
    };
  } else {
    const speed = 80 + seededRandom(index * 11 + 7) * 140; // 80–220 px/s
    const direction = seededRandom(index * 13 + 5) > 0.5 ? 1 : -1;
    lane = {
      type: 'road',
      laneIndex: index,
      y,
      height: GRID_SIZE,
      color: '#555555',
      speed,
      direction,
    };
  }

  laneHistory[index] = lane;
  nextLaneIndex++;
  return lane;
}

export function ensureLanesGenerated(upToIndex) {
  while (nextLaneIndex <= upToIndex + 10) {
    generateNextLane();
  }
}

export function getLane(index) {
  return laneHistory[index];
}

// Returns all lanes currently visible given cameraY (world-space top of viewport)
export function getLanesInView(cameraY, canvasHeight) {
  const visible = [];
  for (let i = 0; i < laneHistory.length; i++) {
    const lane = laneHistory[i];
    if (!lane) continue;
    const laneBottom = lane.y + lane.height;
    const laneTop = lane.y;
    const viewTop = cameraY;
    const viewBottom = cameraY + canvasHeight;
    if (laneBottom >= viewTop && laneTop <= viewBottom) {
      visible.push(lane);
    }
  }
  return visible;
}
