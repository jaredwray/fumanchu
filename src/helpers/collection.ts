import Handlebars from "handlebars";
import type { Helper } from "../helper-registry.js";

const isEmpty = (collection?: unknown): boolean => {
	if (collection == null) return true;
	if (Array.isArray(collection)) return collection.length === 0;
	// A Set or a Map has no own keys, so use its size.
	if (collection instanceof Set || collection instanceof Map)
		return collection.size === 0;
	if (typeof collection === "object")
		return Object.keys(collection).length === 0;
	return false;
};

/**
 * The function returns the key and the value of each item of a collection.
 * For an array or other iterable, the key is the position of the item.
 */
const toEntries = (collection: unknown): Array<[string | number, unknown]> => {
	if (collection === null || typeof collection !== "object") return [];
	if (Symbol.iterator in collection) {
		return Array.from(collection as Iterable<unknown>, (value, index) => [
			index,
			value,
		]);
	}
	return Object.entries(collection);
};

const iterate = function (
	this: unknown,
	collection: unknown,
	options?: Handlebars.HelperOptions,
): string {
	if (typeof options?.fn !== "function") return "";
	const data = Object.assign(
		Handlebars.createFrame(options.data),
		options.hash,
	);
	const entries = toEntries(collection);
	if (entries.length === 0) {
		return options.inverse(this, { data });
	}

	let result = "";
	for (const [index, [key, value]] of entries.entries()) {
		// Set each loop variable, so that the block does not get one from an outer loop.
		data.key = key;
		data.index = index;
		data.first = index === 0;
		data.last = index === entries.length - 1;
		result += options.fn(value, { data, blockParams: [value, key] });
	}
	return result;
};

export const helpers: Helper[] = [
	{
		name: "isEmpty",
		category: "collection",
		compatibility: ["browser", "nodejs"],
		fn: isEmpty,
	},
	{
		name: "iterate",
		category: "collection",
		compatibility: ["browser", "nodejs"],
		fn: iterate,
	},
];

export { isEmpty, iterate };
