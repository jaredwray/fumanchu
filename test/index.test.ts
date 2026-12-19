import Handlebars from "handlebars";
import { describe, expect, test } from "vitest";
import {
	CacheableMemory,
	createHandlebars,
	type FumanchuOptions,
	fumanchu,
	HelperRegistry,
	handlebars,
	helpers,
} from "../src/index.node.js";

describe("fumanchu", () => {
	test("should have helpers", () => {
		expect(helpers).toBeDefined();
	});

	test("can use handlebars and helpers", async () => {
		const hb = handlebars;
		expect(hb).toBeDefined();
		const result = hb.compile("{{year}}");
		expect(result({})).toBe("");
		// and in helpers
		helpers({ handlebars: hb });
		const result2 = hb.compile("{{year}}");
		expect(result2({})).toBe(new Date().getFullYear().toString());
	});

	test("createHandlebars compiles the year helper", async () => {
		const handlebars = await createHandlebars();
		expect(handlebars).toBeDefined();
		const result = handlebars.compile("{{year}}");
		expect(result({})).toBe(new Date().getFullYear().toString());
	});

	test("createHandlebars compiles a template with year and name", async () => {
		const handlebars = await createHandlebars();
		expect(handlebars).toBeDefined();
		const year = new Date().getFullYear();
		const name = "Fumanchu";
		const result = handlebars.compile(
			"this is an amazing {{year}} for {{name}}",
		);

		expect(result({ name, year })).toBe(
			`this is an amazing ${year} for ${name}`,
		);
	});

	test("should be able to run fumanchu()", () => {
		const handlebars = fumanchu();
		expect(handlebars).toBeDefined();
		const result = handlebars.compile("{{year}}");
		expect(result({})).toBe(new Date().getFullYear().toString());
	});

	test("applies the helper filter", () => {
		const handlebars = fumanchu({ filter: { categories: ["math"] } });
		expect(typeof handlebars.helpers.add).toBe("function");
		expect(handlebars.helpers.uppercase).toBeUndefined();
		expect(handlebars.helpers.read).toBeUndefined();
		expect(handlebars.helpers.md).toBeUndefined();
	});

	test("should be able to set helpers", async () => {
		helpers({ handlebars });
		const result = handlebars.compile("{{year}}");
		expect(result({})).toBe(new Date().getFullYear().toString());
	});

	test("registers helpers when using hbs alias", () => {
		const hbs = Handlebars.create();

		expect(hbs.helpers.year).toBeUndefined();

		helpers({ hbs });

		expect(typeof hbs.helpers.year).toBe("function");
		const template = hbs.compile("{{year}}");
		expect(template({})).toBe(new Date().getFullYear().toString());
	});

	test("fumanchu should include existing partials", () => {
		Handlebars.registerPartial("fumanchuPartial", "Hello {{name}}");
		try {
			const instance = fumanchu();
			const template = instance.compile("{{> fumanchuPartial}}");
			expect(template({ name: "World" })).toBe("Hello World");
		} finally {
			Handlebars.unregisterPartial("fumanchuPartial");
		}
	});

	test("should be able to do markdown", async () => {
		const handlebars = await createHandlebars();
		expect(handlebars).toBeDefined();
		const result = handlebars.compile('{{md "# Hello World"}}');
		expect(result({})).toBe("<h1>Hello World</h1>\n");
	});

	test("createHandlebars should include existing partials", async () => {
		Handlebars.registerPartial("fumanchuCreatePartial", "Hi {{name}}");
		try {
			const instance = await createHandlebars();
			const template = instance.compile("{{> fumanchuCreatePartial}}");
			expect(template({ name: "World" })).toBe("Hi World");
		} finally {
			Handlebars.unregisterPartial("fumanchuCreatePartial");
		}
	});

	test("should export CacheableMemory", () => {
		expect(CacheableMemory).toBeDefined();
	});
});

describe("fumanchu caching", () => {
	test("should accept caching as boolean", () => {
		const hbs = fumanchu({ caching: true });
		expect(hbs).toBeDefined();
		const result = hbs.compile("{{year}}");
		expect(result({})).toBe(new Date().getFullYear().toString());
	});

	test("should accept caching as CacheableMemory instance", () => {
		const cache = new CacheableMemory({
			ttl: "1h",
			lruSize: 100,
			useClone: false,
		});
		const hbs = fumanchu({ caching: cache });
		expect(hbs).toBeDefined();
		const result = hbs.compile("{{year}}");
		expect(result({})).toBe(new Date().getFullYear().toString());
	});

	test("should accept caching as CacheableMemoryOptions", () => {
		const hbs = fumanchu({ caching: { ttl: 1000 } });
		expect(hbs).toBeDefined();
		const result = hbs.compile("{{year}}");
		expect(result({})).toBe(new Date().getFullYear().toString());
	});

	test("caching returns same compiled function for same template", () => {
		const hbs = fumanchu({ caching: true });
		const first = hbs.compile("{{year}}");
		const second = hbs.compile("{{year}}");
		expect(first).toBe(second);
	});

	test("caching returns different functions for different templates", () => {
		const hbs = fumanchu({ caching: true });
		const yearTemplate = hbs.compile("{{year}}");
		const nameTemplate = hbs.compile("{{name}}");
		expect(yearTemplate).not.toBe(nameTemplate);
	});

	test("without caching compile returns new function each time", () => {
		const hbs = fumanchu();
		const first = hbs.compile("{{year}}");
		const second = hbs.compile("{{year}}");
		expect(first).not.toBe(second);
	});

	test("cached template renders correctly with different contexts", () => {
		const hbs = fumanchu({ caching: true });
		const template = hbs.compile("Hello {{name}}!");
		expect(template({ name: "Alice" })).toBe("Hello Alice!");
		expect(template({ name: "Bob" })).toBe("Hello Bob!");
		// second compile returns same function
		const template2 = hbs.compile("Hello {{name}}!");
		expect(template2).toBe(template);
		expect(template2({ name: "Charlie" })).toBe("Hello Charlie!");
	});

	test("shared CacheableMemory instance across multiple fumanchu calls", () => {
		const cache = new CacheableMemory({ useClone: false });
		const hbs1 = fumanchu({ caching: cache });
		const hbs2 = fumanchu({ caching: cache });
		const compiled1 = hbs1.compile("{{year}}");
		const compiled2 = hbs2.compile("{{year}}");
		expect(compiled1).toBe(compiled2);
	});

	test("separate caches do not share compiled templates", () => {
		const hbs1 = fumanchu({ caching: true });
		const hbs2 = fumanchu({ caching: true });
		const compiled1 = hbs1.compile("{{year}}");
		const compiled2 = hbs2.compile("{{year}}");
		expect(compiled1).not.toBe(compiled2);
	});

	test("caching with compile options creates separate cache entries", () => {
		const hbs = fumanchu({ caching: true });
		const withEscape = hbs.compile("{{name}}");
		const noEscape = hbs.compile("{{name}}", { noEscape: true });
		expect(withEscape).not.toBe(noEscape);
	});

	test("caching with same compile options returns cached function", () => {
		const hbs = fumanchu({ caching: true });
		const first = hbs.compile("{{name}}", { noEscape: true });
		const second = hbs.compile("{{name}}", { noEscape: true });
		expect(first).toBe(second);
	});

	test("caching works with helpers", () => {
		const hbs = fumanchu({ caching: true });
		const template = hbs.compile('{{#if (eq foo "bar")}}yes{{else}}no{{/if}}');
		expect(template({ foo: "bar" })).toBe("yes");
		expect(template({ foo: "baz" })).toBe("no");
	});

	test("caching with FumanchuCachingOptions lruSize", () => {
		const hbs = fumanchu({ caching: { lruSize: 2 } });
		const t1 = hbs.compile("{{a}}");
		const t2 = hbs.compile("{{b}}");
		expect(t1({ a: "1" })).toBe("1");
		expect(t2({ b: "2" })).toBe("2");
	});

	test("caching disabled with false", () => {
		const hbs = fumanchu({ caching: false });
		const first = hbs.compile("{{year}}");
		const second = hbs.compile("{{year}}");
		expect(first).not.toBe(second);
	});
});

describe("fumanchu legacyBlockHelpers", () => {
	const data = {
		a: 5,
		b: 3,
		yes: true,
		no: false,
		list: ["x", "y"],
		text: "hello",
	};

	// Each helper that the option changes, with arguments that give true and arguments that give false.
	const cases: Array<[name: string, trueArgs: string, falseArgs: string]> = [
		["and", "yes yes", "yes no"],
		["compare", 'a ">" b', 'a "<" b'],
		["contains", 'list "x"', 'list "z"'],
		["eq", "a 5", "a 4"],
		["gt", "a b", "b a"],
		["gte", "a 5", "b a"],
		["has", 'text "ell"', 'text "z"'],
		["ifEven", "4", "a"],
		["ifNth", "2 4", "2 5"],
		["ifOdd", "a", "4"],
		["is", 'a "5"', "a 4"],
		["isEmpty", "missing", "list"],
		["isFalsey", "no", "yes"],
		["isnt", "a 4", "a 5"],
		["isTruthy", "yes", "no"],
		["lt", "b a", "a b"],
		["lte", "b a", "a b"],
		["neither", "no no", "yes no"],
		["not", "no", "yes"],
		["or", "no yes", "no no"],
		["startsWith", '"he" text', '"zz" text'],
		["unlessEq", "a 4", "a 5"],
		["unlessGt", "b a", "a b"],
		["unlessGteq", "b a", "a b"],
		["unlessLt", "a b", "b a"],
		["unlessLteq", "a b", "b a"],
	];

	const render = (hbs: typeof Handlebars, template: string) =>
		hbs.compile(template)(data);

	test("the cases include each helper that the option changes", () => {
		const names = new HelperRegistry()
			.filter({ categories: ["comparison"] })
			.map((helper) => helper.name)
			.filter((name) => name !== "default")
			.concat(["isEmpty", "startsWith"]);
		expect(cases.map(([name]) => name).sort()).toEqual(names.sort());
	});

	test.each(cases)(
		"%s renders the block or the inverse block when the option is set",
		(name, trueArgs, falseArgs) => {
			const hbs = fumanchu({ legacyBlockHelpers: true });
			const block = (args: string) =>
				`{{#${name} ${args}}}YES{{else}}NO{{/${name}}}`;
			expect(render(hbs, block(trueArgs))).toBe("YES");
			expect(render(hbs, block(falseArgs))).toBe("NO");
		},
	);

	test.each(cases)(
		"%s keeps the inline and subexpression results when the option is set",
		(name, trueArgs, falseArgs) => {
			const hbs = fumanchu({ legacyBlockHelpers: true });
			const subexpression = (args: string) =>
				`{{#if (${name} ${args})}}YES{{else}}NO{{/if}}`;
			expect(render(hbs, `{{${name} ${trueArgs}}}`)).toBe("true");
			expect(render(hbs, `{{${name} ${falseArgs}}}`)).toBe("false");
			expect(render(hbs, subexpression(trueArgs))).toBe("YES");
			expect(render(hbs, subexpression(falseArgs))).toBe("NO");
		},
	);

	test.each([
		["is not set", undefined],
		["is false", false],
	])("block usage prints the boolean when the option %s", (_label, value) => {
		const hbs = fumanchu({ legacyBlockHelpers: value });
		expect(render(hbs, "{{#eq a 5}}YES{{else}}NO{{/eq}}")).toBe("true");
	});

	test("does not change the default helper", () => {
		const hbs = fumanchu({ legacyBlockHelpers: true });
		expect(render(hbs, '{{default missing "fallback"}}')).toBe("fallback");
		// The default helper returns a value, not a condition, also when the value is a boolean.
		expect(render(hbs, "{{#default no}}YES{{else}}NO{{/default}}")).toBe(
			"false",
		);
		expect(render(hbs, "{{#default yes}}YES{{else}}NO{{/default}}")).toBe(
			"true",
		);
	});

	test("a shared cache keeps the result of each legacyBlockHelpers mode", () => {
		const template = "{{#eq a 5}}YES{{else}}NO{{/eq}}";
		const cache = new CacheableMemory({ useClone: false });
		const modern = fumanchu({ caching: cache });
		const legacy = fumanchu({ caching: cache, legacyBlockHelpers: true });

		expect(render(modern, template)).toBe("true");
		expect(render(legacy, template)).toBe("YES");
		expect(render(modern, template)).toBe("true");
		// A JavaScript caller can set the option to a truthy value that is not `true`.
		const truthy = fumanchu({
			caching: cache,
			legacyBlockHelpers: 1 as unknown as boolean,
		});
		expect(render(truthy, template)).toBe("YES");
		// A template must not get the key of a different template in a different mode.
		const collision = `legacyBlockHelpers\0${template}`;
		expect(() => render(modern, collision)).toThrow(/Lexical error/);
	});

	test("helpers() applies the option to a Handlebars instance", () => {
		const hbs = Handlebars.create();
		helpers({ handlebars: hbs, legacyBlockHelpers: true });
		expect(render(hbs, "{{#gt a b}}YES{{else}}NO{{/gt}}")).toBe("YES");
		expect(render(hbs, "{{#gt b a}}YES{{else}}NO{{/gt}}")).toBe("NO");
	});
});

describe("fumanchu legacy", () => {
	const emptyArguments = (function () {
		// biome-ignore lint/complexity/noArguments: falsey 0.3.2 has a rule for an arguments object
		return arguments;
	})();

	// The value, the isTruthy result by default, and the isTruthy result of handlebars-helpers 0.10.0.
	const cases: Array<
		[label: string, value: unknown, modern: boolean, legacy: boolean]
	> = [
		["an empty array", [], true, false],
		["an array with an item", ["x"], true, true],
		["an empty arguments object", emptyArguments, true, false],
		["an empty object", {}, true, false],
		["an object with a key", { a: 1 }, true, true],
		["an empty Set", new Set(), true, true],
		['"Negative"', "Negative", false, true],
		['"Zero"', "Zero", false, true],
		['"null"', "null", false, true],
		['"NO"', "NO", false, false],
		['"0"', "0", false, false],
		['"false"', "false", false, false],
		['"yes"', "yes", true, true],
		["0", 0, false, false],
		["1", 1, true, true],
	];

	// With `legacy`, a helper renders a block. An empty array gives the inverse block.
	const blockTemplate = "{{#isTruthy items}}LIST{{else}}EMPTY{{/isTruthy}}";

	test.each(cases)(
		"isTruthy and isFalsey give the expected result for %s",
		(_label, value, modern, legacy) => {
			const template = "{{isTruthy value}} {{isFalsey value}}";
			const expected = (truthy: boolean) => `${truthy} ${!truthy}`;
			expect(fumanchu().compile(template)({ value })).toBe(expected(modern));
			expect(fumanchu({ legacy: true }).compile(template)({ value })).toBe(
				expected(legacy),
			);
		},
	);

	test("sets the block usage and the legacy falsey rules together", () => {
		const template = fumanchu({ legacy: true }).compile(blockTemplate);
		expect(template({ items: [] })).toBe("EMPTY");
		expect(template({ items: ["x"] })).toBe("LIST");
	});

	test("legacyBlockHelpers sets the block usage and keeps the default falsey rules", () => {
		const template = fumanchu({ legacyBlockHelpers: true }).compile(
			blockTemplate,
		);
		expect(template({ items: [] })).toBe("LIST");
	});

	test("a shared cache keeps the result of each mode", () => {
		const cache = new CacheableMemory({ useClone: false });
		const modern = fumanchu({ caching: cache });
		const blockOnly = fumanchu({ caching: cache, legacyBlockHelpers: true });
		const legacy = fumanchu({ caching: cache, legacy: true });

		expect(modern.compile(blockTemplate)({ items: [] })).toBe("true");
		expect(blockOnly.compile(blockTemplate)({ items: [] })).toBe("LIST");
		expect(legacy.compile(blockTemplate)({ items: [] })).toBe("EMPTY");
		expect(modern.compile(blockTemplate)({ items: [] })).toBe("true");
		// An object sets only its parts. Without the block usage, the block shows the boolean.
		const falseyOnly = fumanchu({ caching: cache, legacy: { falsey: true } });
		expect(falseyOnly.compile(blockTemplate)({ items: [] })).toBe("false");
	});

	test("helpers() applies the option to a Handlebars instance", () => {
		const hbs = Handlebars.create();
		helpers({ handlebars: hbs, legacy: true });
		expect(hbs.compile(blockTemplate)({ items: [] })).toBe("EMPTY");
	});

	// One segment for each part of the legacy behavior: blockHelpers, falsey, filter, bytes, bytes.
	const partsTemplate = [
		"{{#eq a 5}}YES{{else}}NO{{/eq}}",
		"{{isTruthy empty}}",
		'{{#filter rows "A" property="name"}}{{v}};{{else}}none{{/filter}}',
		'{{bytes "1234567"}}',
		'{{fileSize "1234567"}}',
	].join("|");
	const partsData = {
		a: 5,
		empty: [],
		v: 0,
		rows: [
			{ name: "A", v: 10 },
			{ name: "B", v: 20 },
			{ name: "A", v: 30 },
		],
	};

	test.each<[legacy: FumanchuOptions["legacy"], expected: string]>([
		[undefined, "true|true|0;|7 B|7 B"],
		[false, "true|true|0;|7 B|7 B"],
		[{}, "true|true|0;|7 B|7 B"],
		[true, "YES|false|10;30;|1.23 MB|1.23 MB"],
		[{ blockHelpers: true }, "YES|true|0;|7 B|7 B"],
		[{ falsey: true }, "true|false|0;|7 B|7 B"],
		[{ filter: true }, "true|true|10;30;|7 B|7 B"],
		[{ bytes: true }, "true|true|0;|1.23 MB|1.23 MB"],
		[
			{ blockHelpers: false, falsey: true, filter: false, bytes: true },
			"true|false|0;|1.23 MB|1.23 MB",
		],
	])("legacy %j sets only its parts", (legacy, expected) => {
		expect(fumanchu({ legacy }).compile(partsTemplate)(partsData)).toBe(
			expected,
		);
	});

	test("the bytes part changes only a string that holds a number", () => {
		const template = fumanchu({ legacy: true }).compile(
			'{{bytes "foo"}}|{{bytes 1234567}}|{{fileSize "foo"}}|{{fileSize 1234567}}',
		);
		expect(template({})).toBe("3 B|1.23 MB|3 B|1.23 MB");
	});

	test("the filter part renders the inverse block when no item matches", () => {
		const template = fumanchu({ legacy: true }).compile(
			'{{#filter rows "Z" property="name"}}{{v}};{{else}}none{{/filter}}',
		);
		expect(template(partsData)).toBe("none");
	});
});
