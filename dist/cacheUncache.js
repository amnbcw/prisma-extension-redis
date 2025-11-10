"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isCustomUncacheEnabled = exports.isCustomCacheEnabled = exports.isAutoCacheEnabled = exports.customUncacheAction = exports.customCacheAction = exports.autoCacheAction = exports.promiseCoalesceGetCache = exports.getCache = exports.setCache = exports.unlinkPatterns = exports.filterOperations = void 0;
const micromatch_1 = __importDefault(require("micromatch"));
const promise_coalesce_1 = require("promise-coalesce");
const types_1 = require("./types");
const filterOperations = (...ops) => (excluded) => excluded ? ops.filter(op => !excluded.includes(op)) : ops;
exports.filterOperations = filterOperations;
const unlinkPatterns = ({ patterns, redis }) => patterns.map(pattern => new Promise(resolve => {
    const stream = redis.scanStream({
        match: pattern,
    });
    stream.on('data', (keys) => {
        if (keys.length) {
            const pipeline = redis.pipeline();
            pipeline.unlink(keys);
            pipeline.exec();
        }
    });
    stream.on('end', () => resolve(true));
}));
exports.unlinkPatterns = unlinkPatterns;
const setCache = async (type, key, value, ttl, redis) => {
    switch (type) {
        case 'JSON': {
            if (ttl && ttl !== Number.POSITIVE_INFINITY)
                return redis
                    .multi()
                    .call('JSON.SET', key, '$', value)
                    .call('EXPIRE', key, ttl)
                    .exec();
            return redis.multi().call('JSON.SET', key, '$', value).exec();
        }
        case 'STRING': {
            if (ttl && ttl !== Number.POSITIVE_INFINITY)
                return redis
                    .multi()
                    .call('SET', key, value)
                    .call('EXPIRE', key, ttl)
                    .exec();
            return await redis.multi().call('SET', key, value).exec();
        }
        default:
            throw new Error('Incorrect CacheType provided! Supported values: JSON | STRING');
    }
};
exports.setCache = setCache;
const getCache = async ({ ttl, stale, config, key, redis, args: xArgs, query, }) => {
    const { onError, onHit, onMiss, transformer, type } = config;
    try {
        let cache = null;
        switch (type) {
            case 'JSON': {
                cache = await redis.multi().call('JSON.GET', key).exec();
                break;
            }
            case 'STRING': {
                cache = await redis.multi().call('GET', key).exec();
                break;
            }
            default:
                throw new Error('Incorrect CacheType provided! Supported values: JSON | STRING');
        }
        const [[error, cached]] = cache ?? [];
        if (onError && error)
            onError(error);
        const timestamp = Date.now();
        const args = {
            ...xArgs,
        };
        args.cache = undefined;
        if (cached) {
            if (onHit)
                onHit(key);
            const cacheContext = (transformer?.deserialize || JSON.parse)(cached);
            const { result, ttl: cacheTtl, stale: cacheStale } = cacheContext;
            if (timestamp < cacheTtl)
                return result;
            if (timestamp <= cacheStale) {
                query(args).then(result => {
                    const cacheContext = {
                        result,
                        isCached: true,
                        key,
                        ttl: ttl * 1000 + timestamp,
                        stale: (ttl + stale) * 1000 + timestamp,
                    };
                    const value = (transformer?.serialize || JSON.stringify)(cacheContext);
                    (0, exports.setCache)(type, key, value, ttl + stale, redis);
                });
                return result;
            }
        }
        else if (onMiss)
            onMiss(key);
        const result = await query(args);
        const cacheContext = {
            result,
            isCached: true,
            key,
            ttl: ttl * 1000 + timestamp,
            stale: (ttl + stale) * 1000 + timestamp,
        };
        const value = (transformer?.serialize || JSON.stringify)(cacheContext);
        (0, exports.setCache)(type, key, value, ttl + stale, redis);
        return result;
    }
    catch (error) {
        if (onError)
            onError(error);
        else
            throw error;
    }
};
exports.getCache = getCache;
const promiseCoalesceGetCache = ({ key, ...rest }) => (0, promise_coalesce_1.coalesceAsync)(key, async () => (0, exports.getCache)({ key, ...rest }));
exports.promiseCoalesceGetCache = promiseCoalesceGetCache;
const autoCacheAction = async ({ redis, options, config }, getAutoKey) => {
    const { auto } = config;
    const { args, model, operation, query } = options;
    const isAutoObject = typeof auto === 'object';
    const modelConfig = isAutoObject
        ? auto.models?.find(m => m.model === model)
        : null;
    const ttl = isAutoObject
        ? (modelConfig?.ttl ?? auto.ttl ?? config.ttl)
        : config.ttl;
    const stale = isAutoObject
        ? (modelConfig?.stale ?? auto.stale ?? config.stale)
        : config.stale;
    const key = getAutoKey({ args, model, operation: operation });
    return await (0, exports.promiseCoalesceGetCache)({
        ttl,
        stale,
        config,
        key,
        redis,
        args,
        query,
    });
};
exports.autoCacheAction = autoCacheAction;
const customCacheAction = async ({ redis, options: { args, query }, config, }) => {
    const { key, ttl: customTtl, stale: customStale, } = args.cache;
    const stale = customStale ?? config.stale ?? 0;
    const ttl = customTtl ?? config.ttl ?? Number.POSITIVE_INFINITY;
    return await (0, exports.promiseCoalesceGetCache)({
        ttl,
        stale,
        config,
        key,
        redis,
        args,
        query,
    });
};
exports.customCacheAction = customCacheAction;
const customUncacheAction = async ({ redis, options: { args, query }, config, }) => {
    const { onError } = config;
    try {
        const { uncacheKeys, hasPattern } = args.uncache;
        if (hasPattern) {
            const patternKeys = (0, micromatch_1.default)(uncacheKeys, ['*\\**', '*\\?*']);
            const plainKeys = (0, micromatch_1.default)(uncacheKeys, ['*', '!*\\**', '!*\\?*']);
            const unlinkPromises = [
                ...(0, exports.unlinkPatterns)({
                    redis,
                    patterns: patternKeys,
                }),
                ...(plainKeys.length ? [redis.unlink(plainKeys)] : []),
            ];
            await Promise.all(unlinkPromises);
        }
        else {
            await redis.unlink(uncacheKeys);
        }
    }
    catch (error) {
        if (onError)
            onError(error);
    }
    return query({ ...args, uncache: undefined });
};
exports.customUncacheAction = customUncacheAction;
const isAutoCacheEnabled = ({ auto, options: { args: xArgs, model, operation }, }) => {
    if (typeof xArgs.cache === 'object')
        return false;
    if (xArgs.cache !== undefined && typeof xArgs.cache === 'boolean')
        return xArgs.cache;
    if (auto) {
        if (typeof auto === 'object')
            return ((0, exports.filterOperations)(...types_1.AUTO_OPERATIONS)(auto.excludedOperations).includes(operation) &&
                !auto.excludedModels?.includes(model) &&
                !auto.models
                    ?.find(m => m.model === model)
                    ?.excludedOperations?.includes(operation));
        return true;
    }
    return false;
};
exports.isAutoCacheEnabled = isAutoCacheEnabled;
const isCustomCacheEnabled = ({ options: { args: xArgs, operation }, }) => !!xArgs.cache &&
    typeof xArgs.cache === 'object' &&
    types_1.CACHE_OPERATIONS.includes(operation);
exports.isCustomCacheEnabled = isCustomCacheEnabled;
const isCustomUncacheEnabled = ({ options: { args: xArgs, operation }, }) => !!xArgs.uncache &&
    typeof xArgs.uncache === 'object' &&
    types_1.UNCACHE_OPERATIONS.includes(operation);
exports.isCustomUncacheEnabled = isCustomUncacheEnabled;
