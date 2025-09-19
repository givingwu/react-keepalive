/**
 * A tiny, allocation-friendly LRU (Least Recently Used) cache.
 *
 * The implementation relies on the insertion order semantics of `Map`.
 * This keeps the hot path (get/set/delete) at O(1) while staying GC friendly.
 */
export class LRUCache<K, V> {
  private capacity: number;
  private readonly store: Map<K, V>;

  constructor(capacity: number) {
    if (capacity <= 0) {
      throw new Error('LRUCache capacity must be greater than 0');
    }

    this.capacity = capacity;
    this.store = new Map<K, V>();
  }

  /**
   * Returns the cached value if present and promotes the entry to MRU position.
   */
  get(key: K): V | undefined {
    if (!this.store.has(key)) {
      return undefined;
    }

    const value = this.store.get(key) as V;
    // Move to the end to mark as most recently used.
    this.store.delete(key);
    this.store.set(key, value);
    return value;
  }

  /**
   * Reads a value without updating its recency.
   */
  peek(key: K): V | undefined {
    return this.store.get(key);
  }

  /**
   * Inserts or replaces an entry and evicts the LRU element if needed.
   */
  set(key: K, value: V): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    }

    this.store.set(key, value);
    this.trim();
  }

  /**
   * Removes an entry from the cache.
   */
  delete(key: K): boolean {
    return this.store.delete(key);
  }

  /**
   * Checks whether the cache contains the key.
   */
  has(key: K): boolean {
    return this.store.has(key);
  }

  /**
   * Clears the cache entirely.
   */
  clear(): void {
    this.store.clear();
  }

  /**
   * All keys ordered from LRU -> MRU.
   */
  keys(): K[] {
    return Array.from(this.store.keys());
  }

  /**
   * Iterator over keys ordered from LRU -> MRU.
   */
  keysIterable(): IterableIterator<K> {
    return this.store.keys();
  }

  /**
   * All values ordered from LRU -> MRU.
   */
  values(): V[] {
    return Array.from(this.store.values());
  }

  /**
   * Iterator over entries ordered from LRU -> MRU.
   */
  entries(): IterableIterator<[K, V]> {
    return this.store.entries();
  }

  /**
   * Current number of cached entries.
   */
  size(): number {
    return this.store.size;
  }

  /**
   * Returns the configured capacity.
   */
  getCapacity(): number {
    return this.capacity;
  }

  /**
   * Updates the cache capacity and evicts items if we already exceed it.
   */
  setCapacity(next: number): boolean {
    if (next <= 0) {
      throw new Error('LRUCache capacity must be greater than 0');
    }

    this.capacity = next;
    return this.trim();
  }

  private trim(): boolean {
    let trimmed = false;
    const iterator = this.store.keys();

    while (this.store.size > this.capacity) {
      const { done, value } = iterator.next();

      if (done) {
        break;
      }

      this.store.delete(value);
      trimmed = true;
    }

    return trimmed;
  }
}
