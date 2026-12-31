export const uploadToR2 = async (bucket: R2Bucket, key: string, data: ArrayBuffer, contentType: string) => {
  return await bucket.put(key, data, {
    httpMetadata: { contentType },
  });
};

export const getFromR2 = async (bucket: R2Bucket, key: string) => {
  return await bucket.get(key);
};

export const deleteFromR2 = async (bucket: R2Bucket, key: string) => {
  return await bucket.delete(key);
};
