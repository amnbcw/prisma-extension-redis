import type { CacheAutoKeyParams, CacheKeyParams, CacheKeyPatternParams } from './types';
export declare enum CacheCase {
    CAMEL_CASE = "camelCase",
    KEBAB_CASE = "kebabCase",
    SNAKE_CASE = "snakeCase",
    START_CASE = "startCase"
}
export declare const caseMap: {
    camelCase: (string?: string) => string;
    kebabCase: (string?: string) => string;
    snakeCase: (string?: string) => string;
    startCase: (string?: string) => string;
};
export declare const getKeyGen: (delimiter?: string, cacheCase?: CacheCase, prefix?: string) => ({ params, model, operation: op }: CacheKeyParams) => string;
export declare const getAutoKeyGen: (getKey: (input: CacheKeyParams) => string) => ({ args, model, operation }: CacheAutoKeyParams) => string;
export declare const getKeyPatternGen: (delimiter?: string, cacheCase?: CacheCase, prefix?: string) => ({ params, model, operation: op }: CacheKeyPatternParams) => string;
