import {
	CacheableMemory,
	type CacheableMemoryOptions,
} from "@cacheable/memory";
import HandlebarsLib from "handlebars";
import {
	type HelperFilter,
	type LegacyOptions,
	resolveLegacy,
} from "./helper-registry-base.js";
import { HelperRegistryBrowser } from "./helper-registry-browser.js";

type HbsCompileFn = typeof HandlebarsLib.compile;
type HbsCompileOptions = Parameters<HbsCompileFn>[1];
type HbsCompiledTemplate = ReturnType<HbsCompileFn>;

/**
 * Handlebars library not initiated with helpers
 * @type {Handlebars}
 */
export const Handlebars = HandlebarsLib;

/**
 * Fumanchu Handlebars instance not initiated with helpers
 * @type {Handlebars}
 */
export const handlebars = HandlebarsLib.create();

/**
 * Fumanchu Handlebars helpers
 */
export type HelpersOptions = {
	handlebars?: typeof HandlebarsLib;
	hbs?: typeof HandlebarsLib;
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
 * Register Fumanchu browser-safe Handlebars helpers.
 */
export function helpers(options: HelpersOptions) {
	const registry = new HelperRegistryBrowser();
	registry.load(options.handlebars ?? options.hbs, undefined, {
		legacy: options.legacy,
		legacyBlockHelpers: options.legacyBlockHelpers,
	});
}

/**
 * Create a new Handlebars instance with Fumanchu browser-safe helpers.
 * @returns {Promise<Handlebars>}
 * @deprecated Will be deprecated in future versions, use `fumanchu()` instead.
 */
export async function createHandlebars() {
	const registry = new HelperRegistryBrowser();
	const handlebars = HandlebarsLib.create();
	if (Object.keys(HandlebarsLib.partials).length > 0) {
		handlebars.registerPartial(HandlebarsLib.partials);
	}
	registry.load(handlebars);
	/* c8 ignore start -- @preserve */
	if (
		typeof process !== "undefined" &&
		process.env?.NODE_ENV === "development"
	) {
		console.warn(
			"createHandlebars will be deprecated in future versions, use `fumanchu` instead.",
		);
	}
	/* c8 ignore stop */

	return handlebars;
}

export type FumanchuOptions = {
	handlebars?: typeof HandlebarsLib;
	filter?: HelperFilter;
	caching?: boolean | CacheableMemory | CacheableMemoryOptions;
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
 * Return a Handlebars instance with Fumanchu browser-safe helpers.
 */
export function fumanchu(options?: FumanchuOptions) {
	const registry = new HelperRegistryBrowser();
	let handlebars = HandlebarsLib.create();
	/* c8 ignore next -- @preserve */
	if (options?.handlebars) {
		handlebars = options.handlebars;
	} else if (Object.keys(HandlebarsLib.partials).length > 0) {
		handlebars.registerPartial(HandlebarsLib.partials);
	}
	// The helpers and the cache key use the same value, so that they always agree.
	const legacy = resolveLegacy(options);
	registry.load(handlebars, options?.filter, { legacy });

	if (options?.caching) {
		let cache: CacheableMemory;
		if (options.caching instanceof CacheableMemory) {
			cache = options.caching;
		} else if (typeof options.caching === "object") {
			cache = new CacheableMemory({
				useClone: false,
				...options.caching,
			});
		} else {
			cache = new CacheableMemory({ useClone: false });
		}

		const originalCompile = handlebars.compile.bind(handlebars);
		handlebars.compile = (
			input: string,
			compileOptions?: HbsCompileOptions,
		) => {
			// Instances can share a cache. Put the helper modes in the key,
			// so that the modes do not share compiled templates.
			// JSON encoding keeps the fields apart, so that two keys cannot be equal.
			const key = JSON.stringify([legacy, input, compileOptions ?? null]);
			const cached = cache.get<HbsCompiledTemplate>(key);
			if (cached) {
				return cached;
			}

			const compiled = originalCompile(input, compileOptions);
			cache.set(key, compiled);
			return compiled;
		};
	}

	return handlebars;
}

export {
	CacheableMemory,
	type CacheableMemoryOptions,
	type HelperFilter,
	HelperRegistryBrowser as HelperRegistry,
	type LegacyOptions,
};
