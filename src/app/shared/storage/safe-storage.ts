/** При ошибке хранилища данные продолжают работать в памяти текущей вкладки. */
const memory = new Map<string, string>();
let storageAvailable = true;

export const safeStorage = {
  get(key: string): string | null {
    if (storageAvailable) {
      try {
        const value = localStorage.getItem(key);
        if (value === null) memory.delete(key);
        else memory.set(key, value);
        return value;
      } catch {
        storageAvailable = false;
      }
    }
    return memory.get(key) ?? null;
  },
  set(key: string, value: string) {
    memory.set(key, value);
    if (storageAvailable) {
      try {
        localStorage.setItem(key, value);
      } catch {
        storageAvailable = false;
      }
    }
  },
  remove(key: string) {
    memory.delete(key);
    if (storageAvailable) {
      try {
        localStorage.removeItem(key);
      } catch {
        storageAvailable = false;
      }
    }
  },
};
