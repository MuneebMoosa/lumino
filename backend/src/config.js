import { resolve } from 'node:path';
import { z } from 'zod';

export function readConfig(env = process.env) {
  const schema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.enum(['127.0.0.1', '0.0.0.0']).default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
    FRONTEND_URL: z.url({ protocol: /^https?$/ }).default('http://localhost:3000'),
    SESSION_SECRET: z.string().min(32),
    REVALIDATION_SECRET: z.union([z.literal(''), z.string().min(32)]).default(''),
    FRONTEND_REVALIDATION_URL: z.url({ protocol: /^https?$/ }).optional(),
    TRUST_PROXY: z.enum(['0', '1']).default('0'),
    MEDIA_DIRECTORY: z.string().min(1).default('./uploads'),
    CLOUDINARY_URL: z.union([z.literal(''), z.string().regex(/^cloudinary:\/\/[^:\s]+:[^@\s]+@[a-z0-9-]+$/i)]).default(''),
    CLOUDINARY_FOLDER: z.string().regex(/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i).max(120).default('lumino/products'),
  });
  const result = schema.safeParse(env);
  if (!result.success) throw new Error('Invalid configuration: ' + result.error.issues.map(issue => issue.path.join('.')).join(', '));
  const config = result.data;
  if (config.NODE_ENV === 'production' && new URL(config.FRONTEND_URL).protocol !== 'https:') {
    throw new Error('FRONTEND_URL must use HTTPS in production.');
  }
  if (config.NODE_ENV === 'production' && !config.CLOUDINARY_URL && !env.MEDIA_DIRECTORY) {
    throw new Error('Invalid configuration: MEDIA_DIRECTORY must point to durable storage in production.');
  }
  return { ...config, FRONTEND_URL: new URL(config.FRONTEND_URL).origin, MEDIA_DIRECTORY: resolve(config.MEDIA_DIRECTORY) };
}
