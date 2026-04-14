import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

type HumanoidMotion =
  | 'idle'
  | 'walking'
  | 'running'
  | 'aiming'
  | 'shooting'
  | 'driving'
  | 'sitting'
  | 'patrol'
  | 'wander'
  | 'chase'
  | 'flee';

export function HumanoidBody({
  motion,
  palette,
  posture = 'standing',
}: {
  motion: HumanoidMotion;
  palette: {
    skin: string;
    jacket: string;
    shirt: string;
    pants: string;
    boots: string;
    hair: string;
    gear: string;
  };
  posture?: 'standing' | 'seated';
}) {
  const armLeft = useRef<THREE.Group>(null);
  const armRight = useRef<THREE.Group>(null);
  const legLeft = useRef<THREE.Group>(null);
  const legRight = useRef<THREE.Group>(null);
  const chest = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const locomotion = motion === 'running' || motion === 'walking' || motion === 'patrol' || motion === 'wander' || motion === 'chase' || motion === 'flee';
    const pace = motion === 'running' || motion === 'chase' || motion === 'flee' ? 9 : 5;
    const swing = locomotion ? Math.sin(time * pace) : 0;
    const armSwing = locomotion ? swing * 0.55 : 0;
    const legSwing = locomotion ? swing * 0.8 : 0;
    const torsoBob = locomotion ? Math.abs(Math.sin(time * pace)) * 0.04 : 0;
    const isAiming = motion === 'aiming' || motion === 'shooting';
    const seated = posture === 'seated' || motion === 'sitting' || motion === 'driving';

    if (chest.current) {
      chest.current.position.y = THREE.MathUtils.lerp(chest.current.position.y, 1.42 + torsoBob, Math.min(1, delta * 8));
      chest.current.rotation.x = THREE.MathUtils.lerp(chest.current.rotation.x, seated ? -0.25 : locomotion ? -0.06 : 0, Math.min(1, delta * 7));
    }

    if (head.current) {
      head.current.rotation.y = THREE.MathUtils.lerp(head.current.rotation.y, isAiming ? 0.12 : 0, Math.min(1, delta * 8));
      head.current.rotation.x = THREE.MathUtils.lerp(head.current.rotation.x, isAiming ? -0.08 : 0, Math.min(1, delta * 8));
    }

    if (armLeft.current) {
      armLeft.current.rotation.x = THREE.MathUtils.lerp(
        armLeft.current.rotation.x,
        seated ? -0.75 : isAiming ? -1.15 : armSwing,
        Math.min(1, delta * 10),
      );
      armLeft.current.rotation.z = THREE.MathUtils.lerp(armLeft.current.rotation.z, isAiming ? 0.18 : 0.08, Math.min(1, delta * 10));
    }

    if (armRight.current) {
      const recoil = motion === 'shooting' ? 0.22 + Math.sin(time * 40) * 0.03 : 0;
      armRight.current.rotation.x = THREE.MathUtils.lerp(
        armRight.current.rotation.x,
        seated ? -0.85 : isAiming ? -1.22 - recoil : -armSwing * 0.92,
        Math.min(1, delta * 12),
      );
      armRight.current.rotation.z = THREE.MathUtils.lerp(armRight.current.rotation.z, isAiming ? -0.1 : -0.08, Math.min(1, delta * 10));
    }

    if (legLeft.current) {
      legLeft.current.rotation.x = THREE.MathUtils.lerp(
        legLeft.current.rotation.x,
        seated ? -1.45 : legSwing,
        Math.min(1, delta * 10),
      );
    }

    if (legRight.current) {
      legRight.current.rotation.x = THREE.MathUtils.lerp(
        legRight.current.rotation.x,
        seated ? -1.45 : -legSwing,
        Math.min(1, delta * 10),
      );
    }
  });

  return (
    <group>
      <group ref={chest} position={[0, 1.42, 0]}>
        <mesh castShadow position={[0, 0.08, 0]}>
          <capsuleGeometry args={[0.34, 0.78, 8, 14]} />
          <meshStandardMaterial color={palette.jacket} roughness={0.82} metalness={0.08} />
        </mesh>
        <mesh castShadow position={[0, 0.16, 0.26]} scale={[0.75, 0.72, 0.3]}>
          <boxGeometry args={[0.72, 0.78, 0.2]} />
          <meshStandardMaterial color={palette.shirt} roughness={0.9} metalness={0.02} />
        </mesh>
      </group>

      <group ref={head} position={[0, 2.36, 0.02]}>
        <mesh castShadow>
          <sphereGeometry args={[0.23, 24, 24]} />
          <meshStandardMaterial color={palette.skin} roughness={0.95} />
        </mesh>
        <mesh castShadow position={[0, 0.09, -0.02]} scale={[1.03, 0.55, 1.02]}>
          <sphereGeometry args={[0.23, 20, 20]} />
          <meshStandardMaterial color={palette.hair} roughness={0.88} />
        </mesh>
        <mesh castShadow position={[0, -0.02, 0.2]} scale={[0.64, 0.18, 0.12]}>
          <boxGeometry args={[0.28, 0.12, 0.08]} />
          <meshStandardMaterial color="#d7b090" roughness={0.94} />
        </mesh>
      </group>

      <group ref={armLeft} position={[-0.46, 1.82, 0]}>
        <mesh castShadow position={[0, -0.35, 0]}>
          <capsuleGeometry args={[0.1, 0.62, 6, 12]} />
          <meshStandardMaterial color={palette.jacket} roughness={0.84} metalness={0.04} />
        </mesh>
        <mesh castShadow position={[0, -0.75, 0.02]}>
          <capsuleGeometry args={[0.08, 0.34, 6, 12]} />
          <meshStandardMaterial color={palette.skin} roughness={0.96} />
        </mesh>
      </group>

      <group ref={armRight} position={[0.46, 1.82, 0.04]}>
        <mesh castShadow position={[0, -0.35, 0]}>
          <capsuleGeometry args={[0.1, 0.62, 6, 12]} />
          <meshStandardMaterial color={palette.jacket} roughness={0.84} metalness={0.04} />
        </mesh>
        <mesh castShadow position={[0, -0.75, 0.02]}>
          <capsuleGeometry args={[0.08, 0.34, 6, 12]} />
          <meshStandardMaterial color={palette.skin} roughness={0.96} />
        </mesh>
        <group position={[0.12, -0.64, 0.16]} rotation={[-0.14, 0.1, 0]}>
          <mesh castShadow position={[0.22, 0, 0]}>
            <boxGeometry args={[0.56, 0.11, 0.12]} />
            <meshStandardMaterial color={palette.gear} roughness={0.36} metalness={0.72} />
          </mesh>
          <mesh castShadow position={[0.02, -0.08, 0]}>
            <boxGeometry args={[0.12, 0.22, 0.08]} />
            <meshStandardMaterial color="#3b2f28" roughness={0.8} metalness={0.06} />
          </mesh>
          <mesh castShadow position={[0.48, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.028, 0.22, 12]} />
            <meshStandardMaterial color="#161c22" roughness={0.28} metalness={0.88} />
          </mesh>
        </group>
      </group>

      <group ref={legLeft} position={[-0.18, 0.92, 0]}>
        <mesh castShadow position={[0, -0.38, 0]}>
          <capsuleGeometry args={[0.12, 0.7, 6, 12]} />
          <meshStandardMaterial color={palette.pants} roughness={0.9} metalness={0.05} />
        </mesh>
        <mesh castShadow position={[0, -0.9, 0.08]}>
          <boxGeometry args={[0.2, 0.12, 0.38]} />
          <meshStandardMaterial color={palette.boots} roughness={0.8} metalness={0.16} />
        </mesh>
      </group>

      <group ref={legRight} position={[0.18, 0.92, 0]}>
        <mesh castShadow position={[0, -0.38, 0]}>
          <capsuleGeometry args={[0.12, 0.7, 6, 12]} />
          <meshStandardMaterial color={palette.pants} roughness={0.9} metalness={0.05} />
        </mesh>
        <mesh castShadow position={[0, -0.9, 0.08]}>
          <boxGeometry args={[0.2, 0.12, 0.38]} />
          <meshStandardMaterial color={palette.boots} roughness={0.8} metalness={0.16} />
        </mesh>
      </group>
    </group>
  );
}
