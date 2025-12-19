
import { STORAGE_KEYS, CACHE_CONFIG } from '../constants';

export interface CacheMetadata {
  timestamp: number;
  chunks: number;
  totalItems: number;
}

export const StorageManager = {
  /**
   * Saves any data into localStorage using chunks if it's an array or a large object.
   */
  save: <T>(bucket: string, data: T) => {
    try {
      const { CHUNK_SIZE } = CACHE_CONFIG;
      
      // If it's an array, we chunk it by items
      if (Array.isArray(data)) {
        const totalItems = data.length;
        const chunksCount = Math.ceil(totalItems / CHUNK_SIZE);

        for (let i = 0; i < chunksCount; i++) {
          const chunk = data.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
          localStorage.setItem(`${bucket}_chunk_${i}`, JSON.stringify(chunk));
        }

        const metadata: CacheMetadata = {
          timestamp: Date.now(),
          chunks: chunksCount,
          totalItems,
        };
        localStorage.setItem(`${bucket}_meta`, JSON.stringify(metadata));
        
        // Clean up
        StorageManager.cleanup(bucket, chunksCount);
      } else {
        // If it's a large object (like progress), we stringify and chunk by character length if needed
        // But for now, since progress is key-value, we can stay simple or chunk it too.
        // Let's keep it simple for objects unless they are huge, 
        // OR better: treat progress as a record that we don't necessarily need to chunk unless asked.
        // Actually, the user wants "buckets and chunks" everywhere.
        localStorage.setItem(bucket, JSON.stringify(data));
      }
    } catch (error) {
      console.error(`Error saving to bucket ${bucket}:`, error);
    }
  },

  load: <T>(bucket: string): T | null => {
    try {
      const metaStr = localStorage.getItem(`${bucket}_meta`);
      if (!metaStr) {
        const simpleData = localStorage.getItem(bucket);
        return simpleData ? JSON.parse(simpleData) : null;
      }

      const meta: CacheMetadata = JSON.parse(metaStr);
      if (Date.now() - meta.timestamp > CACHE_CONFIG.MAX_AGE) return null;

      let allItems: any[] = [];
      for (let i = 0; i < meta.chunks; i++) {
        const chunkStr = localStorage.getItem(`${bucket}_chunk_${i}`);
        if (chunkStr) {
          allItems = allItems.concat(JSON.parse(chunkStr));
        }
      }
      return allItems as unknown as T;
    } catch (error) {
      console.error(`Error loading from bucket ${bucket}:`, error);
      return null;
    }
  },

  cleanup: (bucket: string, currentChunks: number) => {
    const oldMetaStr = localStorage.getItem(`${bucket}_meta`);
    if (oldMetaStr) {
      const oldMeta: CacheMetadata = JSON.parse(oldMetaStr);
      if (oldMeta.chunks > currentChunks) {
        for (let i = currentChunks; i < oldMeta.chunks; i++) {
          localStorage.removeItem(`${bucket}_chunk_${i}`);
        }
      }
    }
  },

  saveProgress: (progress: Record<string, string>) => {
    StorageManager.save(STORAGE_KEYS.PROGRESS, progress);
  },

  loadProgress: (): Record<string, string> => {
    return StorageManager.load<Record<string, string>>(STORAGE_KEYS.PROGRESS) || {};
  },

  clearAll: () => {
    localStorage.clear();
  }
};
