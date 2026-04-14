import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';

import { useGameStore } from '../store/gameStore';

type Tracer = {
  id: string;
  from: [number, number, number];
  to: [number, number, number];
  expiresAt: number;
  color: string;
};

export function CombatEffects() {
  const recentEvents = useGameStore((state) => state.recentEvents);
  const players = useGameStore((state) => state.players);
  const npcs = useGameStore((state) => state.npcs);
  const [tracers, setTracers] = useState<Tracer[]>([]);

  useEffect(() => {
    if (recentEvents.length === 0) {
      return;
    }

    const next = recentEvents.flatMap((event, index) => {
      if (event.type !== 'damage' && event.type !== 'miss') {
        return [];
      }

      const attackerId = typeof event.payload.attackerId === 'string' ? event.payload.attackerId : null;
      if (!attackerId) {
        return [];
      }

      const attacker = players[attackerId];
      if (!attacker) {
        return [];
      }

      const origin = new THREE.Vector3(attacker.position.x, attacker.position.y + 1.62, attacker.position.z);
      const forward = new THREE.Vector3(Math.sin(attacker.yaw), 0.03, Math.cos(attacker.yaw)).normalize();
      const targetId = typeof event.payload.targetId === 'string' ? event.payload.targetId : null;
      const target = (targetId ? players[targetId] : null) ?? (targetId ? npcs[targetId] : null);
      const destination = target
        ? new THREE.Vector3(target.position.x, target.position.y + 1.2, target.position.z)
        : origin.clone().add(forward.multiplyScalar(18));
      const now = performance.now();

      const from: [number, number, number] = [origin.x, origin.y, origin.z];
      const to: [number, number, number] = [destination.x, destination.y, destination.z];

      return [
        {
          id: `${attackerId}-${event.type}-${index}-${now}`,
          from,
          to,
          expiresAt: now + 110,
          color: event.type === 'damage' ? '#ffd79a' : '#d8ecff',
        },
      ];
    });

    if (next.length === 0) {
      return;
    }

    setTracers((current) => [...current.filter((tracer) => tracer.expiresAt > performance.now()), ...next]);
  }, [npcs, players, recentEvents]);

  useEffect(() => {
    if (tracers.length === 0) {
      return;
    }

    const interval = window.setInterval(() => {
      const now = performance.now();
      setTracers((current) => current.filter((tracer) => tracer.expiresAt > now));
    }, 40);

    return () => window.clearInterval(interval);
  }, [tracers.length]);

  const lineWidth = 0.028;

  return (
    <group>
      {tracers.map((tracer) => {
        const start = new THREE.Vector3(...tracer.from);
        const end = new THREE.Vector3(...tracer.to);
        const delta = end.clone().sub(start);
        const length = delta.length();
        const midpoint = start.clone().add(end).multiplyScalar(0.5);
        const rotation = new THREE.Euler(0, Math.atan2(delta.x, delta.z), 0);

        return (
          <group key={tracer.id} position={midpoint.toArray() as [number, number, number]} rotation={rotation}>
            <mesh>
              <boxGeometry args={[lineWidth, lineWidth, length]} />
              <meshBasicMaterial color={tracer.color} transparent opacity={0.9} />
            </mesh>
            <mesh position={[0, 0, length * 0.5]}>
              <sphereGeometry args={[0.06, 10, 10]} />
              <meshBasicMaterial color={tracer.color} transparent opacity={0.95} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
