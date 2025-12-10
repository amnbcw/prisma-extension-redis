import { Prisma } from '@prisma/client/extension';
import Redis from 'iovalkey';

import {
  autoCacheAction,
  customCacheAction,
  customUncacheAction,
  isAutoCacheEnabled,
  isCustomCacheEnabled,
  isCustomUncacheEnabled,
} from './cacheUncache';
import { getAutoKeyGen, getKeyGen, getKeyPatternGen } from './cacheKey';

import type { ExtendedModel, PrismaExtensionRedisOptions } from './types';

export const PrismaExtensionRedis = (options: PrismaExtensionRedisOptions) => {
  const {
    config,
    config: {
      auto,
      cacheKey: { delimiter, case: cacheCase, prefix },
    },
    client: redisOptions,
  } = options;

  const redis = new Redis(redisOptions);

  // 🔍 Connection event hooks
  redis.on('connect', () => {
    console.log('[Redis] Connected ✅');
  });

  redis.on('ready', () => {
    console.log('[Redis] Ready to use 🚀');
  });

  redis.on('error', (err) => {
    console.error('[Redis] Connection error ❌', err.message);
  });

  redis.on('close', () => {
    console.warn('[Redis] Connection closed ⚠️');
  });

  const getKey = getKeyGen(delimiter, cacheCase, prefix);
  const getAutoKey = getAutoKeyGen(getKey);
  const getKeyPattern = getKeyPatternGen(delimiter, cacheCase, prefix);

  return Prisma.defineExtension({
    name: 'prisma-extension-redis',
    client: {
      redis,
      getKey,
      getKeyPattern,
      getAutoKey,
    },
    model: {
      $allModels: {} as ExtendedModel,
    },
    query: {
      $allModels: {
        async $allOperations(options) {
          const { args, query } = options;

          if (isAutoCacheEnabled({ auto, options }))
            return autoCacheAction(
              {
                redis,
                options,
                config,
              },
              getAutoKey
            );

          if (isCustomCacheEnabled({ options }))
            return customCacheAction({
              redis,
              options,
              config,
            });

          if (isCustomUncacheEnabled({ options }))
            return customUncacheAction({
              redis,
              options,
              config,
            });

          return query({ ...args, cache: undefined });
        },
      },
    },
  });
};
