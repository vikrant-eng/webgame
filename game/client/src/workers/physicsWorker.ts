import { predictPlayer } from '../systems/prediction';

self.onmessage = (
  event: MessageEvent<{
    type: 'predict';
    payload: {
      player: Parameters<typeof predictPlayer>[0];
      input: Parameters<typeof predictPlayer>[1];
      dt: number;
      worldBounds: number;
    };
  }>,
) => {
  if (event.data.type !== 'predict') {
    return;
  }
  const { player, input, dt, worldBounds } = event.data.payload;
  const predicted = predictPlayer(player, input, dt, worldBounds);
  postMessage({ player: predicted });
};
