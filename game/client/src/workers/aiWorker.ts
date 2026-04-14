self.onmessage = (
  event: MessageEvent<{
    type: 'analyze';
    payload: {
      playerPosition: { x: number; y: number; z: number };
      npcs: { id: string; position: { x: number; y: number; z: number } }[];
      chunkKeys: string[];
    };
  }>,
) => {
  if (event.data.type !== 'analyze') {
    return;
  }

  const { playerPosition, npcs, chunkKeys } = event.data.payload;
  const npcIds = npcs
    .filter((npc) => {
      const dx = npc.position.x - playerPosition.x;
      const dz = npc.position.z - playerPosition.z;
      return Math.hypot(dx, dz) <= 96;
    })
    .map((npc) => npc.id);

  postMessage({
    chunkKeys: chunkKeys.slice(0, 25),
    npcIds,
  });
};
