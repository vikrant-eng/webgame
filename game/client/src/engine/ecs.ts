type ComponentMap = Map<string, unknown>;

export class ECSWorld {
  private components = new Map<string, ComponentMap>();
  private entityTags = new Map<string, Set<string>>();

  createEntity(entityId: string): string {
    if (!this.components.has(entityId)) {
      this.components.set(entityId, new Map());
    }
    if (!this.entityTags.has(entityId)) {
      this.entityTags.set(entityId, new Set());
    }
    return entityId;
  }

  removeEntity(entityId: string) {
    this.components.delete(entityId);
    this.entityTags.delete(entityId);
  }

  setComponent<T>(entityId: string, key: string, value: T) {
    this.createEntity(entityId);
    this.components.get(entityId)?.set(key, value);
  }

  getComponent<T>(entityId: string, key: string): T | undefined {
    return this.components.get(entityId)?.get(key) as T | undefined;
  }

  tag(entityId: string, tag: string) {
    this.createEntity(entityId);
    this.entityTags.get(entityId)?.add(tag);
  }

  queryByTag(tag: string): string[] {
    return [...this.entityTags.entries()]
      .filter(([, tags]) => tags.has(tag))
      .map(([entityId]) => entityId);
  }
}
