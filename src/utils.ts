/**
 * The function returns true for keys that can change a prototype.
 */
export const isBlockedPropertyKey = (key: string): boolean =>
	key === "__proto__" || key === "prototype" || key === "constructor";

/**
 * Native implementation to replace get-value module
 * Safely gets nested object properties using dot notation or array paths
 * @param object - The object to traverse
 * @param path - Dot notation string or array of keys
 * @returns The value at the path or undefined if not found
 */
// biome-ignore lint/suspicious/noExplicitAny: handlebars helpers use any for context
export const get = (object: any, path: string | string[]): any => {
	if (!object || typeof object !== "object") return undefined;

	const keys = Array.isArray(path) ? path : path.split(".");
	let result = object;

	for (const key of keys) {
		if (isBlockedPropertyKey(key)) return undefined;
		if (result == null || typeof result !== "object") return undefined;
		result = result[key];
	}

	return result;
};

/**
 * Native implementation to replace get-object module
 * Returns an object containing the key-value pair at the specified path
 * @param object - The object to traverse
 * @param path - Dot notation string or array of keys
 * @returns An object containing the key-value pair, or undefined if not found
 */
// biome-ignore lint/suspicious/noExplicitAny: handlebars helpers use any for context
export const getObject = (object: any, path: string | string[]): any => {
	if (!object || typeof object !== "object") return undefined;

	const keys = Array.isArray(path) ? path : path.split(".");
	if (keys.length === 0) return undefined;

	let current = object;

	// Navigate to the parent of the target
	for (let i = 0; i < keys.length - 1; i++) {
		if (isBlockedPropertyKey(keys[i])) return undefined;
		if (current == null || typeof current !== "object") return undefined;
		current = current[keys[i]];
	}

	// Get the final key and return the key-value pair
	const finalKey = keys[keys.length - 1];
	if (
		isBlockedPropertyKey(finalKey) ||
		current == null ||
		typeof current !== "object" ||
		!(finalKey in current)
	) {
		return undefined;
	}

	return { [finalKey]: current[finalKey] };
};

/**
 * Merges options from multiple sources for Handlebars helpers
 * Replaces handlebars-utils util.options()
 * @param thisArg - The context (this) from the helper, may have an options property
 * @param locals - Local options or a Handlebars options object with hash
 * @param opts - Additional options or a Handlebars options object with hash
 * @returns Merged options object
 */
// biome-ignore lint/suspicious/noExplicitAny: handlebars helpers use any for context
export const options = (thisArg: any, locals?: any, opts?: any): any => {
	// biome-ignore lint/suspicious/noExplicitAny: result needs to be flexible object type
	const result: any = {};

	// Extract options from thisArg if it has an options property
	if (thisArg && typeof thisArg === "object" && thisArg.options) {
		Object.assign(result, thisArg.options);
	}

	// Handle locals - could be a Handlebars options object with hash, or direct options
	if (locals && typeof locals === "object") {
		if ("hash" in locals) {
			Object.assign(result, locals.hash);
		} else {
			Object.assign(result, locals);
		}
	}

	// Handle opts parameter - similar logic
	if (opts && typeof opts === "object") {
		if ("hash" in opts) {
			Object.assign(result, opts.hash);
		} else {
			Object.assign(result, opts);
		}
	}

	return result;
};

/**
 * The function returns true for a number and for a string that holds a number.
 * It returns false for `NaN` and for an empty or blank string.
 */
export const isNumeric = (value: unknown): value is number | string =>
	(typeof value === "number" && !Number.isNaN(value)) ||
	(typeof value === "string" &&
		value.trim() !== "" &&
		!Number.isNaN(Number(value)));

/**
 * The function returns true when the value is the Handlebars options object.
 */
export const isHandlebarsOptions = (value: unknown): boolean =>
	typeof (value as { lookupProperty?: unknown } | null)?.lookupProperty ===
	"function";

type BlockOptions = {
	fn?: (context?: unknown) => string;
	inverse: (context?: unknown) => string;
};

/**
 * Wrap a helper that returns a boolean, so that it also works as a block helper.
 * In a block, the wrapper renders `options.fn` for true and `options.inverse` for false.
 * In all other uses, the wrapper returns the result of the helper.
 * @param fn - The helper function to wrap
 * @returns The wrapped helper function
 */
export const toBlockHelper = (fn: (...arguments_: unknown[]) => unknown) =>
	function (this: unknown, ...arguments_: unknown[]): unknown {
		const result = fn.apply(this, arguments_);
		const options = arguments_[arguments_.length - 1] as
			| BlockOptions
			| undefined;
		if (typeof result === "boolean" && typeof options?.fn === "function") {
			return result ? options.fn(this) : options.inverse(this);
		}

		return result;
	};

/**
 * Wrap a helper, so that it uses a numeric string as a number.
 * In handlebars-helpers 0.10.0, `bytes` and `fileSize` format a numeric string as a number.
 * @param fn - The helper function to wrap
 * @returns The wrapped helper function
 */
export const toNumericStringHelper = (
	fn: (...arguments_: unknown[]) => unknown,
) =>
	function (this: unknown, value: unknown, ...rest: unknown[]): unknown {
		const number =
			typeof value === "string" && isNumeric(value) ? Number(value) : value;
		return fn.call(this, number, ...rest);
	};
