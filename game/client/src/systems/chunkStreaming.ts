import type { Vec3 } from '../types';

export type ChunkDescriptor = {
  key: string;
  coord: { x: number; z: number };
  center: Vec3;
  roads: { position: Vec3; scale: Vec3 }[];
  trees: Vec3[];
  rocks: Vec3[];
  buildings: { id: string; position: Vec3; scale: Vec3 }[];
};

const CHUNK_SIZE = 48;

const seeded = (seed: number) => {
  const x = Math.sin(seed * 9999) * 43758.5453123;
  return x - Math.floor(x);
};

export const getChunkKey = (x: number, z: number) => `${x}:${z}`;

export const chunkCoordFromPosition = (position: Vec3) => ({
  x: Math.floor(position.x / CHUNK_SIZE),
  z: Math.floor(position.z / CHUNK_SIZE),
});

export function buildChunk(coordX: number, coordZ: number): ChunkDescriptor {
  const key = getChunkKey(coordX, coordZ);
  const center = {
    x: coordX * CHUNK_SIZE + CHUNK_SIZE * 0.5,
    y: 0,
    z: coordZ * CHUNK_SIZE + CHUNK_SIZE * 0.5,
  };
  const seedBase = coordX * 197 + coordZ * 307;
  const trees: Vec3[] = [];
  const rocks: Vec3[] = [];
  const buildings: ChunkDescriptor['buildings'] = [];
  const roads = [
    {
      position: { x: center.x, y: 0.01, z: center.z },
      scale: { x: CHUNK_SIZE, y: 0.02, z: 8 },
    },
    {
      position: { x: center.x, y: 0.011, z: center.z },
      scale: { x: 8, y: 0.02, z: CHUNK_SIZE },
    },
  ];

  for (let index = 0; index < 14; index += 1) {
    const offsetSeed = seeded(seedBase + index);
    const x = center.x + (offsetSeed - 0.5) * (CHUNK_SIZE - 10);
    const z = center.z + (seeded(seedBase + index * 4) - 0.5) * (CHUNK_SIZE - 10);
    trees.push({ x, y: 0, z });
  }

  for (let index = 0; index < 8; index += 1) {
    rocks.push({
      x: center.x + (seeded(seedBase + index * 7) - 0.5) * (CHUNK_SIZE - 12),
      y: 0,
      z: center.z + (seeded(seedBase + index * 13) - 0.5) * (CHUNK_SIZE - 12),
    });
  }

  for (let index = 0; index < 4; index += 1) {
    const x = center.x - 16 + index * 10;
    const height = 8 + Math.floor(seeded(seedBase + index * 11) * 20);
    buildings.push({
      id: `${key}-building-${index}`,
      position: { x, y: height * 0.5, z: center.z + (index % 2 === 0 ? -14 : 14) },
      scale: { x: 7, y: height, z: 7 },
    });
  }

  return {
    key,
    coord: { x: coordX, z: coordZ },
    center,
    roads,
    trees,
    rocks,
    buildings,
  };
}

export function getChunksAround(position: Vec3, radius = 2) {
  const origin = chunkCoordFromPosition(position);
  const chunks: ChunkDescriptor[] = [];
  for (let z = origin.z - radius; z <= origin.z + radius; z += 1) {
    for (let x = origin.x - radius; x <= origin.x + radius; x += 1) {
      chunks.push(buildChunk(x, z));
    }
  }
  return chunks;
}
