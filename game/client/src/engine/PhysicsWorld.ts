import * as CANNON from 'cannon-es';

type BoxBodyOptions = {
  mass?: number;
  type?: CANNON.BodyType;
  material?: CANNON.Material;
  linearDamping?: number;
  angularDamping?: number;
};

export class PhysicsWorld {
  readonly world: CANNON.World;
  private readonly bodies = new Map<string, CANNON.Body>();
  readonly groundMaterial: CANNON.Material;
  readonly dynamicMaterial: CANNON.Material;
  readonly vehicleMaterial: CANNON.Material;

  constructor() {
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -18, 0),
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;

    this.groundMaterial = new CANNON.Material('ground');
    this.dynamicMaterial = new CANNON.Material('dynamic');
    this.vehicleMaterial = new CANNON.Material('vehicle');

    this.world.defaultContactMaterial.friction = 0.5;
    this.world.defaultContactMaterial.restitution = 0.02;
    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.groundMaterial, this.dynamicMaterial, {
        friction: 0.68,
        restitution: 0.04,
      }),
    );
    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.groundMaterial, this.vehicleMaterial, {
        friction: 0.8,
        restitution: 0.01,
      }),
    );
  }

  step(delta: number) {
    this.world.step(1 / 60, delta, 3);
  }

  addBody(id: string, body: CANNON.Body) {
    this.bodies.set(id, body);
    this.world.addBody(body);
  }

  removeBody(id: string) {
    const body = this.bodies.get(id);
    if (!body) {
      return;
    }
    this.world.removeBody(body);
    this.bodies.delete(id);
  }

  getBody(id: string) {
    return this.bodies.get(id);
  }

  createGround(id: string) {
    if (this.bodies.has(id)) {
      return this.bodies.get(id)!;
    }
    const body = new CANNON.Body({
      mass: 0,
      material: this.groundMaterial,
      shape: new CANNON.Plane(),
    });
    body.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.addBody(id, body);
    return body;
  }

  createBoxBody(id: string, size: [number, number, number], position: [number, number, number], options: BoxBodyOptions = {}) {
    if (this.bodies.has(id)) {
      return this.bodies.get(id)!;
    }

    const body = new CANNON.Body({
      mass: options.mass ?? 0,
      type: options.type,
      material: options.material ?? this.dynamicMaterial,
      linearDamping: options.linearDamping ?? 0.18,
      angularDamping: options.angularDamping ?? 0.2,
    });
    body.addShape(new CANNON.Box(new CANNON.Vec3(size[0] * 0.5, size[1] * 0.5, size[2] * 0.5)));
    body.position.set(position[0], position[1], position[2]);
    body.sleepSpeedLimit = 0.15;
    body.sleepTimeLimit = 0.8;
    this.addBody(id, body);
    return body;
  }

  syncBody(id: string, position: [number, number, number], yaw = 0, velocity?: [number, number, number]) {
    const body = this.bodies.get(id);
    if (!body) {
      return;
    }
    body.position.set(position[0], position[1], position[2]);
    body.quaternion.setFromEuler(0, yaw, 0);
    if (velocity) {
      body.velocity.set(velocity[0], velocity[1], velocity[2]);
    }
  }
}
