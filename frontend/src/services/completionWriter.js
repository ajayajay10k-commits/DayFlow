// Writes for the same checkbox stay ordered while the UI updates immediately.
export function createCompletionWriter() {
  const entries = new Map();
  return function write(key, initial, desired, { save, read, restore }) {
    let entry = entries.get(key);
    if (!entry) {
      entry = { confirmed: initial, revision: 0, tail: Promise.resolve() };
      entries.set(key, entry);
    }
    const revision = ++entry.revision;
    const task = entry.tail.then(async () => {
      try {
        await save(desired);
        entry.confirmed = desired;
      } catch (error) {
        if (revision !== entry.revision) return;
        let actual = entry.confirmed;
        try { actual = await read(); } catch {
          error = new Error("Could not confirm the save. Check your connection and refresh your habits.");
        }
        if (revision !== entry.revision) return;
        restore(actual);
        throw error;
      }
    });
    const tail = task.catch(() => {});
    entry.tail = tail;
    void tail.then(() => {
      if (entry.tail === tail) entries.delete(key);
    });
    return task;
  };
}
