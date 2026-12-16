// biome-ignore-all lint/suspicious/noExplicitAny: this is for handlebars
import { legacyIsFalsey, legacyIsTruthy } from "./helpers/comparison.js";
import { toBlockHelper } from "./utils.js";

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

export type HelperLoadOptions = {
	/**
	 * Make the helpers work as in handlebars-helpers 0.10.0.
	 * The comparison helpers, `isEmpty`, and `startsWith` also work as block helpers.
	 * For example, `{{#eq a b}}yes{{else}}no{{/eq}}` renders a block, not `true` or `false`.
	 * `isTruthy` and `isFalsey` use the falsey rules of handlebars-helpers 0.10.0.
	 * @default false
	 */
	legacy?: boolean;
	/**
	 * Make the comparison helpers, `isEmpty`, and `startsWith` also work as block helpers.
	 * This option does not change the falsey rules.
	 * @deprecated Use the `legacy` option.
	 * @default false
	 */
	legacyBlockHelpers?: boolean;
};

/**
 * These helpers are not in the comparison category.
 * In handlebars-helpers, they are also block helpers.
 */
const legacyBlockHelperNames = new Set(["isEmpty", "startsWith"]);

/**
 * With `legacy`, these comparison helpers use the falsey rules of handlebars-helpers 0.10.0.
 */
const legacyFalseyHelpers = new Map<string, Helper["fn"]>([
	["isFalsey", legacyIsFalsey],
	["isTruthy", legacyIsTruthy],
]);

/**
 * The function returns the function to register for a helper.
 * With `legacy`, it uses the legacy function of `isTruthy` and `isFalsey`.
 * With `legacy` or `legacyBlockHelpers`, it wraps each helper that returns a condition.
 */
const helperFunction = (
	helper: Helper,
	options?: HelperLoadOptions,
): Helper["fn"] => {
	const legacyFn =
		options?.legacy && helper.category === "comparison"
			? legacyFalseyHelpers.get(helper.name)
			: undefined;
	const fn = legacyFn ?? helper.fn;
	if (!options?.legacy && !options?.legacyBlockHelpers) {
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

		for (const helper of helpers) {
			handlebars.registerHelper(helper.name, helperFunction(helper, options));
		}
	}

	/**
	 * Swap Handlebars helpers. This is used when you want to swap out legacy
	 * helpers for fumanchu helpers.
	 */
	public swap(handlebars: any, options?: HelperLoadOptions) {
		for (const helper of this._helpers) {
			handlebars.registerHelper(helper.name, helperFunction(helper, options));
		}
	}
}
