// biome-ignore-all lint/suspicious/noExplicitAny lint/suspicious/noDoubleEquals: helpers accept any values
import type { Helper } from "../helper-registry.js";
import { isHandlebarsOptions } from "../utils.js";
import { typeOf } from "./misc.js";

/**
 * The function returns the second value of a comparison.
 * Handlebars adds its options object after the values of the template.
 * When a template gives only one value, the options object is in `b` and `options` is not defined.
 * Then the second value is the `compare` hash argument, as in handlebars-helpers.
 * When `options` is defined, `b` is a value of the template, and the function does not change it.
 */
const secondValue = (b: any, options: unknown): any =>
	options === undefined && isHandlebarsOptions(b) ? b.hash.compare : b;

const and = (...values: any[]): boolean => values.every(Boolean);

const compare = (a: any, operator: string, b: any): boolean => {
	switch (operator) {
		case "==":
			return a == b;
		case "===":
			return a === b;
		case "!=":
			return a != b;
		case "!==":
			return a !== b;
		case "<":
			return a < b;
		case ">":
			return a > b;
		case "<=":
			return a <= b;
		case ">=":
			return a >= b;
		case "typeof":
			return typeof a === b;
		default:
			throw new Error(`helper {{compare}}: invalid operator: '${operator}'`);
	}
};

const contains = (collection: any, value: any, startIndex = 0): boolean => {
	if (collection == null) return false;
	if (typeof collection === "string" || Array.isArray(collection)) {
		return collection.indexOf(value, startIndex) > -1;
	}
	if (typeof collection === "object") {
		return value in collection;
	}
	return false;
};

const defaultHelper = (...values: any[]): any => {
	for (const val of values) {
		if (val != null) return val;
	}
	return "";
};

const eq = (a: any, b: any, options?: unknown): boolean =>
	a === secondValue(b, options);

const gt = (a: any, b: any, options?: unknown): boolean =>
	a > secondValue(b, options);

const gte = (a: any, b: any, options?: unknown): boolean =>
	a >= secondValue(b, options);

const has = (value: any, pattern: any): boolean => {
	if (value == null || pattern == null) return false;
	if (Array.isArray(value) || typeof value === "string") {
		return value.indexOf(pattern) > -1;
	}
	if (typeof value === "object") {
		return pattern in value;
	}
	return false;
};

const falsey = (val: any, keywords?: string | string[]): boolean => {
	if (!val) return true;
	const words: string[] = Array.isArray(keywords)
		? keywords
		: keywords != null
			? [keywords]
			: [
					"0",
					"false",
					"nada",
					"nil",
					"nay",
					"nah",
					"negative",
					"no",
					"none",
					"nope",
					"nul",
					"null",
					"nix",
					"nyet",
					"uh-uh",
					"veto",
					"zero",
				];
	const lower = typeof val === "string" ? val.toLowerCase() : null;
	for (const word of words) {
		if (word === val) return true;
		if (lower != null && word === lower) return true;
	}
	return false;
};

const isFalsey = (val: any): boolean => falsey(val);

const isTruthy = (val: any): boolean => !falsey(val);

/**
 * The falsey words of handlebars-helpers 0.10.0, from the `falsey` package 0.3.2.
 */
const legacyFalseyWords = ["none", "nil", "nope", "no", "nada", "0", "false"];

/**
 * The function uses the rules of `falsey` 0.3.2, as in handlebars-helpers 0.10.0.
 * An empty array, an empty `arguments` object, and an empty plain object are falsey.
 * A string is falsey when its lowercase value is in `legacyFalseyWords`.
 */
const legacyFalsey = (val: any): boolean => {
	if (!val) return true;
	const type = typeOf(val);
	if (type === "array" || type === "arguments") return val.length === 0;
	if (type === "object") return Object.keys(val).length === 0;
	const value = typeof val.toLowerCase === "function" ? val.toLowerCase() : val;
	return legacyFalseyWords.includes(value);
};

/**
 * With the `legacyFalsey` option, the registry uses this function for `isFalsey`.
 */
const legacyIsFalsey = (val: any): boolean => legacyFalsey(val);

/**
 * With the `legacyFalsey` option, the registry uses this function for `isTruthy`.
 */
const legacyIsTruthy = (val: any): boolean => !legacyFalsey(val);

const ifEven = (num: any): boolean => typeof num === "number" && num % 2 === 0;

const ifNth = (a: any, b: any): boolean =>
	typeof a === "number" && typeof b === "number" && b % a === 0;

const ifOdd = (val: any): boolean =>
	typeof val === "number" && Math.abs(val % 2) === 1;

const is = (a: any, b: any, options?: unknown): boolean =>
	a == secondValue(b, options);

const isnt = (a: any, b: any, options?: unknown): boolean =>
	a != secondValue(b, options);

const lt = (a: any, b: any, options?: unknown): boolean =>
	a < secondValue(b, options);

const lte = (a: any, b: any, options?: unknown): boolean =>
	a <= secondValue(b, options);

const neither = (a: any, b: any): boolean => !a && !b;

const not = (val: any): boolean => !val;

const or = (...values: any[]): boolean => {
	const last = values[values.length - 1];
	const args = isHandlebarsOptions(last) ? values.slice(0, -1) : values;
	return args.some(Boolean);
};

const unlessEq = (a: any, b: any, options?: unknown): boolean =>
	a !== secondValue(b, options);

const unlessGt = (a: any, b: any, options?: unknown): boolean =>
	a <= secondValue(b, options);

const unlessLt = (a: any, b: any, options?: unknown): boolean =>
	a >= secondValue(b, options);

const unlessGteq = (a: any, b: any, options?: unknown): boolean =>
	a < secondValue(b, options);

const unlessLteq = (a: any, b: any, options?: unknown): boolean =>
	a > secondValue(b, options);

export const helpers: Helper[] = [
	{
		name: "and",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: and,
	},
	{
		name: "compare",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: compare,
	},
	{
		name: "contains",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: contains,
	},
	{
		name: "default",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: defaultHelper,
	},
	{
		name: "eq",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: eq,
	},
	{
		name: "gt",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: gt,
	},
	{
		name: "gte",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: gte,
	},
	{
		name: "has",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: has,
	},
	{
		name: "isFalsey",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: isFalsey,
	},
	{
		name: "isTruthy",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: isTruthy,
	},
	{
		name: "ifEven",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: ifEven,
	},
	{
		name: "ifNth",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: ifNth,
	},
	{
		name: "ifOdd",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: ifOdd,
	},
	{
		name: "is",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: is,
	},
	{
		name: "isnt",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: isnt,
	},
	{
		name: "lt",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: lt,
	},
	{
		name: "lte",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: lte,
	},
	{
		name: "neither",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: neither,
	},
	{
		name: "not",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: not,
	},
	{
		name: "or",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: or,
	},
	{
		name: "unlessEq",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: unlessEq,
	},
	{
		name: "unlessGt",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: unlessGt,
	},
	{
		name: "unlessLt",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: unlessLt,
	},
	{
		name: "unlessGteq",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: unlessGteq,
	},
	{
		name: "unlessLteq",
		category: "comparison",
		compatibility: ["browser", "nodejs"],
		fn: unlessLteq,
	},
];

export {
	and,
	compare,
	contains,
	defaultHelper as default,
	eq,
	falsey,
	gt,
	gte,
	has,
	ifEven,
	ifNth,
	ifOdd,
	is,
	isFalsey,
	isnt,
	isTruthy,
	legacyIsFalsey,
	legacyIsTruthy,
	lt,
	lte,
	neither,
	not,
	or,
	unlessEq,
	unlessGt,
	unlessGteq,
	unlessLt,
	unlessLteq,
};
