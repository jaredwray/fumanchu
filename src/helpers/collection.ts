import Handlebars from "handlebars";
import type { Helper } from "../helper-registry.js";

const isEmpty = (collection?: unknown): boolean => {
	if (collection == null) return true;
	if (Array.isArray(collection)) return collection.length === 0;
	if (typeof collection === "object")
		return Object.keys(collection).length === 0;
	return false;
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
	if (isEmpty(collection) || typeof collection !== "object") {
		return options.inverse(this, { data });
	}

	const isArray = Array.isArray(collection);
	const entries = isArray
		? collection.entries()
		: Object.entries(collection as object);
	let result = "";
	for (const [key, value] of entries) {
		data[isArray ? "index" : "key"] = key;
		result += options.fn(value, { data });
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
