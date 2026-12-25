// 11000 is MongoDB's error code for breaking a unique index.
export const isDuplicateKey = (error) => error?.code === 11000;
