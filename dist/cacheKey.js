"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getKeyPatternGen = exports.getAutoKeyGen = exports.getKeyGen = exports.caseMap = exports.CacheCase = void 0;
const lodash_1 = require("lodash");
const object_code_1 = require("object-code");
const globCheckRegex = /[*?]/;
const globCheck = (s) => globCheckRegex.test(s);
var CacheCase;
(function (CacheCase) {
    CacheCase["CAMEL_CASE"] = "camelCase";
    CacheCase["KEBAB_CASE"] = "kebabCase";
    CacheCase["SNAKE_CASE"] = "snakeCase";
    CacheCase["START_CASE"] = "startCase";
})(CacheCase || (exports.CacheCase = CacheCase = {}));
exports.caseMap = {
    [CacheCase.CAMEL_CASE]: lodash_1.camelCase,
    [CacheCase.KEBAB_CASE]: lodash_1.kebabCase,
    [CacheCase.SNAKE_CASE]: lodash_1.snakeCase,
    [CacheCase.START_CASE]: lodash_1.startCase,
};
const getKeyGen = (delimiter = ':', cacheCase = CacheCase.CAMEL_CASE, prefix = 'prisma') => ({ params, model, operation: op }) => [...(model ? [{ [prefix]: model }] : []), ...(op ? [{ op }] : []), ...params]
    .map(obj => Object.entries(obj)
    .map(([key, value]) => `${exports.caseMap[cacheCase](key)}${delimiter}${exports.caseMap[cacheCase](value)}`)
    .join(delimiter))
    .join(delimiter);
exports.getKeyGen = getKeyGen;
const getAutoKeyGen = (getKey) => ({ args, model, operation }) => getKey({
    params: [{ key: (0, object_code_1.hash)({ ...args, cache: undefined }).toString() }],
    model,
    operation,
});
exports.getAutoKeyGen = getAutoKeyGen;
const getKeyPatternGen = (delimiter = ':', cacheCase = CacheCase.CAMEL_CASE, prefix = 'prisma') => ({ params, model, operation: op }) => [
    ...(model && prefix ? [{ [prefix]: model }] : []),
    ...(op ? [{ op }] : []),
    ...params,
]
    .map(obj => Object.entries(obj)
    .map(([key, value]) => {
    if (key.toLowerCase() === 'glob')
        return value;
    const formattedKey = globCheck(key) ? key : exports.caseMap[cacheCase](key);
    const formattedValue = globCheck(value)
        ? value
        : exports.caseMap[cacheCase](value);
    return `${formattedKey}${delimiter}${formattedValue}`;
})
    .join(delimiter))
    .join(delimiter);
exports.getKeyPatternGen = getKeyPatternGen;
