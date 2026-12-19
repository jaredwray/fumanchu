// biome-ignore-all lint/suspicious/noExplicitAny: this is for handlebars
import { legacyFilter } from "./helpers/array.js";
import { legacyIsFalsey, legacyIsTruthy } from "./helpers/comparison.js";
import { toBlockHelper, toNumericStringHelper } from "./utils.js";

export enum HelperRegistryCompatibility {
	NODEJS = "nodejs",
	BROWSER = "browser",
}

export type Helper = {
	name: string;
	category: string;
	compatibility?: string[];
	fn: (...arguments_: any[]) => any;
};

export type HelperFilter = {
	names?: string[];
	categories?: string[];
	compatibility?: string[];
};

/**
 * The parts of the handlebars-helpers 0.10.0 behavior that the `legacy` option can set.
 */
export type LegacyOptions = {
	/**
	 * The comparison helpers, `isEmpty`, and `startsWith` also work as block helpers.
	 * For example, `{{#eq a b}}yes{{else}}no{{/eq}}` renders a block, not `true` or `false`.
	 */
	blockHelpers?: boolean;
	/**
	 * `isTruthy` and `isFalsey` use the falsey rules of handlebars-helpers 0.10.0.
	 */
	falsey?: boolean;
	/**
	 * `filter` renders its block for each item that matches, with the item as context.
	 */
	filter?: boolean;
	/**
	 * `bytes` and `fileSize` format a numeric string as a number, not as the length of the string.
	 */
	bytes?: boolean;
};

export type HelperLoadOptions = {
	/**
	 * Make the helpers work as in handlebars-helpers 0.10.0.
	 * `true` sets each part of `LegacyOptions`.
	 * An object sets only the parts that are `true` in the object.
	 * @default false
	 */
	legacy?: boolean | LegacyOptions;
	/**
	 * Make the comparison helpers, `isEmpty`, and `startsWith` also work as block helpers.
	 * This option does not change the other parts of the legacy behavior.
	 * @deprecated Use the `legacy` option.
	 * @default false
	 */
	legacyBlockHelpers?: boolean;
};

/**
 * The function returns the state of each part of the legacy behavior.
 * The deprecated `legacyBlockHelpers` option also sets the block usage.
 */
export const resolveLegacy = (
	options?: HelperLoadOptions,
): Required<LegacyOptions> => {
	const legacy = options?.legacy;
	const part = (name: keyof LegacyOptions): boolean =>
		Boolean(legacy && typeof legacy === "object" ? legacy[name] : legacy);
	return {
		blockHelpers: part("blockHelpers") || Boolean(options?.legacyBlockHelpers),
		falsey: part("falsey"),
		filter: part("filter"),
		bytes: part("bytes"),
	};
};

/**
 * These helpers are not in the comparison category.
 * In handlebars-helpers, they are also block helpers.
 */
const legacyBlockHelperNames = new Set(["isEmpty", "startsWith"]);

/**
 * Each entry gives a part of the legacy behavior, a helper as `category/name`,
 * and a function that returns the legacy function of the helper.
 */
const legacyHelpers: Array<
	[
		part: keyof LegacyOptions,
		helper: string,
		toLegacy: (fn: Helper["fn"]) => Helper["fn"],
	]
> = [
	["falsey", "comparison/isFalsey", () => legacyIsFalsey],
	["falsey", "comparison/isTruthy", () => legacyIsTruthy],
	["filter", "array/filter", () => legacyFilter],
	["bytes", "number/bytes", toNumericStringHelper],
	["bytes", "fs/fileSize", toNumericStringHelper],
];

/**
 * The function returns the function to register for a helper.
 * It uses the legacy function of a helper when that part of the legacy behavior is set.
 * With the block usage, it wraps each helper that returns a condition.
 */
const helperFunction = (
	helper: Helper,
	legacy: Required<LegacyOptions>,
): Helper["fn"] => {
	const key = `${helper.category}/${helper.name}`;
	const entry = legacyHelpers.find(
		([part, name]) => legacy[part] && name === key,
	);
	const fn = entry ? entry[2](helper.fn) : helper.fn;
	if (!legacy.blockHelpers) {
		return fn;
	}

	// The default helper returns a value, not a condition, so it is not a block helper.
	const isCondition =
		helper.category === "comparison"
			? helper.name !== "default"
			: legacyBlockHelperNames.has(helper.name);
	return isCondition ? toBlockHelper(fn) : fn;
};

/**
 * Base class for helper registries. Holds all state-management logic and
 * leaves `init()` empty so environment-specific subclasses decide which
 * helper sets to register. This lets the browser registry avoid importing
 * any Node-only helper files.
 */
export class HelperRegistryBase {
	protected readonly _helpers: Helper[] = [];

	constructor() {
		this.init();
	}

	/**
	 * Get all registered helpers.
	 */
	public get helpers(): Helper[] {
		return this._helpers;
	}

	/**
	 * Initialize the helper registry. Overridden by subclasses.
	 */
	public init(): void {
		// Intentionally empty; subclasses register helpers here.
	}

	/**
	 * Register a helper. Returns true if the helper was added, false if a
	 * helper with the same name was already present.
	 */
	public register(helper: Helper): boolean {
		if (this.has(helper.name)) {
			return false;
		}
		this._helpers.push(helper);
		return true;
	}

	/**
	 * Register multiple helpers.
	 */
	public registerHelpers(helpers: Helper[]) {
		for (const helper of helpers) {
			this.register(helper);
		}
	}

	/**
	 * Check if a helper is registered.
	 */
	public has(name: string): boolean {
		return this._helpers.some((helper) => helper.name === name);
	}

	/**
	 * Filter helpers by the given criteria.
	 */
	public filter(filter: HelperFilter): Helper[] {
		let result = this._helpers;
		if (filter.names) {
			const names = filter.names;
			result = result.filter((helper) => names.includes(helper.name));
		}
		if (filter.categories) {
			const categories = filter.categories;
			result = result.filter((helper) => categories.includes(helper.category));
		}
		if (filter.compatibility) {
			const compatibility = filter.compatibility;
			result = result.filter((helper) =>
				helper.compatibility?.some((c) => compatibility.includes(c)),
			);
		}
		return result;
	}

	/**
	 * Load Handlebars helpers.
	 */
	public load(
		handlebars: any,
		filters?: HelperFilter,
		options?: HelperLoadOptions,
	) {
		let helpers = this._helpers;

		if (filters) {
			helpers = this.filter(filters);
		}

		const legacy = resolveLegacy(options);
		for (const helper of helpers) {
			handlebars.registerHelper(helper.name, helperFunction(helper, legacy));
		}
	}

	/**
	 * Swap Handlebars helpers. This is used when you want to swap out legacy
	 * helpers for fumanchu helpers.
	 */
	public swap(handlebars: any, options?: HelperLoadOptions) {
		const legacy = resolveLegacy(options);
		for (const helper of this._helpers) {
			handlebars.registerHelper(helper.name, helperFunction(helper, legacy));
		}
	}
}
