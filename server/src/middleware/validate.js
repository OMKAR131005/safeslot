import { AppError } from '../utils/AppError.js';

// Checks one part of the request and stores the cleaned result on req.valid.
// Unknown fields are dropped, so a client cannot send "role": "admin".
export const validate = (part, schema) => (req, res, next) => {
  const result = schema.safeParse(req[part] ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      fields[issue.path.join('.') || 'form'] ??= issue.message;
    }
    throw new AppError(400, Object.values(fields)[0], fields);
  }
  req.valid = { ...req.valid, [part]: result.data };
  next();
};
