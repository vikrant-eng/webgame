export class ObjectPool<T> {
  private available: T[] = [];
  private active = new Set<T>();

  constructor(private readonly factory: () => T, private readonly reset: (item: T) => void, initialSize = 0) {
    for (let index = 0; index < initialSize; index += 1) {
      this.available.push(factory());
    }
  }

  acquire(): T {
    const item = this.available.pop() ?? this.factory();
    this.active.add(item);
    return item;
  }

  release(item: T) {
    if (!this.active.has(item)) {
      return;
    }
    this.reset(item);
    this.active.delete(item);
    this.available.push(item);
  }

  stats() {
    return {
      active: this.active.size,
      available: this.available.length,
    };
  }
}
