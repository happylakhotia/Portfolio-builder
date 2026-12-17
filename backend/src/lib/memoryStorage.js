const bufferMap = new Map();

/**
 * Ephemeral in-memory PDF buffer store used only in local dev when Supabase Storage
 * keys are not configured. Never writes to local disk and deletes buffers after extraction.
 */
export const memoryStorageClient = {
  isMemoryFallback: true,
  storage: {
    from(bucket) {
      return {
        async upload(key, buf) {
          bufferMap.set(`${bucket}/${key}`, Buffer.from(buf));
          return { data: { path: key }, error: null };
        },
        async download(key) {
          const fullKey = `${bucket}/${key}`;
          const buf = bufferMap.get(fullKey);
          if (!buf) {
            return { data: null, error: { message: 'PDF buffer not found in memory store' } };
          }
          bufferMap.delete(fullKey);
          return {
            data: {
              async arrayBuffer() {
                return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
              },
            },
            error: null,
          };
        },
        async remove(keys) {
          for (const k of keys) {
            bufferMap.delete(`${bucket}/${k}`);
          }
          return { data: keys, error: null };
        },
        async createSignedUrl(key) {
          return { data: { signedUrl: `/api/v1/resumes/local/${encodeURIComponent(key)}` }, error: null };
        },
      };
    },
  },
};

