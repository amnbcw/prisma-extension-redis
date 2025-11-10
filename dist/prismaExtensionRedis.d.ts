import Redis from 'iovalkey';
import type { ExtendedModel, PrismaExtensionRedisOptions } from './types';
export declare const PrismaExtensionRedis: (options: PrismaExtensionRedisOptions) => (client: any) => import("@prisma/client/extension").PrismaClientExtends<import("@prisma/client/runtime/library").InternalArgs<{}, {
    $allModels: ExtendedModel;
}, {}, {
    redis: Redis;
    getKey: ({ params, model, operation: op }: import("./types").CacheKeyParams) => string;
    getKeyPattern: ({ params, model, operation: op }: import("./types").CacheKeyPatternParams) => string;
    getAutoKey: ({ args, model, operation }: import("./types").CacheAutoKeyParams) => string;
}>>;
