"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrismaExtensionRedis = void 0;
const extension_1 = require("@prisma/client/extension");
const iovalkey_1 = __importDefault(require("iovalkey"));
const cacheUncache_1 = require("./cacheUncache");
const cacheKey_1 = require("./cacheKey");
const PrismaExtensionRedis = (options) => {
    const { config, config: { auto, cacheKey: { delimiter, case: cacheCase, prefix }, }, client: redisOptions, } = options;
    const redis = new iovalkey_1.default(redisOptions);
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
    const getKey = (0, cacheKey_1.getKeyGen)(delimiter, cacheCase, prefix);
    const getAutoKey = (0, cacheKey_1.getAutoKeyGen)(getKey);
    const getKeyPattern = (0, cacheKey_1.getKeyPatternGen)(delimiter, cacheCase, prefix);
    return extension_1.Prisma.defineExtension({
        name: 'prisma-extension-redis',
        client: {
            redis,
            getKey,
            getKeyPattern,
            getAutoKey,
        },
        model: {
            $allModels: {},
        },
        query: {
            $allModels: {
                async $allOperations(options) {
                    const { args, query } = options;
                    if ((0, cacheUncache_1.isAutoCacheEnabled)({ auto, options }))
                        return (0, cacheUncache_1.autoCacheAction)({
                            redis,
                            options,
                            config,
                        }, getAutoKey);
                    if ((0, cacheUncache_1.isCustomCacheEnabled)({ options }))
                        return (0, cacheUncache_1.customCacheAction)({
                            redis,
                            options,
                            config,
                        });
                    if ((0, cacheUncache_1.isCustomUncacheEnabled)({ options }))
                        return (0, cacheUncache_1.customUncacheAction)({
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
exports.PrismaExtensionRedis = PrismaExtensionRedis;
