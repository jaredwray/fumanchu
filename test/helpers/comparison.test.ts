import { describe, expect, it } from "vitest";
import { falsey, helpers } from "../../src/helpers/comparison.js";
import { fumanchu } from "../../src/index.node.js";

type HelperFn = (...args: unknown[]) => unknown;

const getHelper = (name: string): HelperFn => {
	const helper = helpers.find((h) => h.name === name);
	if (!helper) throw new Error(`Helper ${name} not found`);
	return helper.fn as HelperFn;
};

describe("and", () => {
	const fn = getHelper("and");
	it("returns true when all values are truthy", () => {
		expect(fn(true, 1, "foo")).toBe(true);
	});
	it("returns false when any value is falsy", () => {
		expect(fn(true, 0, "foo")).toBe(false);
	});
});

describe("compare", () => {
	const fn = getHelper("compare");
	it("supports == operator", () => {
		expect(fn("5", "==", 5)).toBe(true);
	});
	const cases: [unknown, string, unknown, boolean][] = [
		[5, "===", 5, true],
		[5, "!=", 6, true],
		[5, "!==", "5", true],
		[1, "<", 2, true],
		[2, ">", 1, true],
		[2, "<=", 2, true],
		[3, ">=", 5, false],
		["foo", "typeof", "string", true],
	];
	for (const [a, op, b, expected] of cases) {
		it(`${op} operator`, () => {
			expect(fn(a, op, b)).toBe(expected);
		});
	}
	it("throws on invalid operator", () => {
		expect(() => fn(1, "??", 2)).toThrow(
			/helper \{\{compare\}\}: invalid operator: '\?\?'/,
		);
	});
});

describe("contains", () => {
	const fn = getHelper("contains");
	it("detects values in strings", () => {
		expect(fn("abc", "b")).toBe(true);
		expect(fn("abc", "z")).toBe(false);
	});
	it("detects values in arrays", () => {
		expect(fn([1, 2, 3], 2)).toBe(true);
		expect(fn([1, 2, 3], 4)).toBe(false);
	});
	it("detects keys in objects", () => {
		expect(fn({ a: 1 }, "a")).toBe(true);
		expect(fn({ a: 1 }, "b")).toBe(false);
	});
	it("handles null and non-collections", () => {
		expect(fn(null, "a")).toBe(false);
		expect(fn(5, 1)).toBe(false);
	});
});

describe("default", () => {
	const fn = getHelper("default");
	it("returns first non-nullish value", () => {
		expect(fn(undefined, null, "a", "b")).toBe("a");
		expect(fn(undefined, null)).toBe("");
	});
});

describe("comparison basics", () => {
	it("eq", () => {
		const fn = getHelper("eq");
		expect(fn(1, 1)).toBe(true);
	});
	it("gt and gte", () => {
		const gt = getHelper("gt");
		const gte = getHelper("gte");
		expect(gt(5, 3)).toBe(true);
		expect(gte(3, 3)).toBe(true);
	});
	it("lt and lte", () => {
		const lt = getHelper("lt");
		const lte = getHelper("lte");
		expect(lt(1, 3)).toBe(true);
		expect(lte(3, 3)).toBe(true);
	});
});

describe("utility helpers", () => {
	it("has", () => {
		const fn = getHelper("has");
		expect(fn([1, 2, 3], 2)).toBe(true);
		expect(fn({ a: 1 }, "a")).toBe(true);
		expect(fn({ a: 1 }, "b")).toBe(false);
		expect(fn(5, 1)).toBe(false);
		expect(fn(null, "a")).toBe(false);
		expect(fn([1, 2, 3], null)).toBe(false);
	});
	it("isFalsey/isTruthy", () => {
		const isFalsey = getHelper("isFalsey");
		const isTruthy = getHelper("isTruthy");
		expect(isFalsey(0)).toBe(true);
		expect(isFalsey("NO")).toBe(true);
		expect(isTruthy(1)).toBe(true);
	});
	it("falsey with custom keywords", () => {
		expect(falsey("foo", ["foo"])).toBe(true);
		expect(falsey("bar", "bar")).toBe(true);
	});
	it("ifEven/ifOdd", () => {
		const ifEven = getHelper("ifEven");
		const ifOdd = getHelper("ifOdd");
		expect(ifEven(2)).toBe(true);
		expect(ifOdd(3)).toBe(true);
	});
	it("ifNth", () => {
		const ifNth = getHelper("ifNth");
		expect(ifNth(2, 4)).toBe(true);
		expect(ifNth(3, 4)).toBe(false);
	});
	it("is/isnt", () => {
		const is = getHelper("is");
		const isnt = getHelper("isnt");
		expect(is("1", 1)).toBe(true);
		expect(isnt("1", 1)).toBe(false);
	});
	it("neither", () => {
		const fn = getHelper("neither");
		expect(fn(false, 0)).toBe(true);
		expect(fn(true, 0)).toBe(false);
	});
	it("not", () => {
		const fn = getHelper("not");
		expect(fn(true)).toBe(false);
	});
	it("or", () => {
		const fn = getHelper("or");
		expect(fn(false, 0, "a")).toBe(true);
		expect(fn(false, 0, "")).toBe(false);
		expect(fn(null)).toBe(false);
		expect(fn(false, { a: 1 })).toBe(true);
	});
	it("or ignores the Handlebars options object", () => {
		const handlebars = fumanchu();
		const template = handlebars.compile("{{#if (or a b)}}yes{{else}}no{{/if}}");
		expect(template({ a: false, b: false })).toBe("no");
		expect(template({ a: false, b: true })).toBe("yes");
		expect(handlebars.compile("{{#if (or)}}yes{{else}}no{{/if}}")({})).toBe(
			"no",
		);
	});
	// Each helper with a `compare` value that gives true and a value that gives false, for `a` = 5.
	const compareHashCases: Array<
		[name: string, trueValue: number, falseValue: number]
	> = [
		["eq", 5, 4],
		["gt", 3, 5],
		["gte", 5, 7],
		["is", 5, 4],
		["isnt", 4, 5],
		["lt", 7, 5],
		["lte", 5, 3],
		["unlessEq", 4, 5],
		["unlessGt", 5, 3],
		["unlessGteq", 7, 5],
		["unlessLt", 5, 7],
		["unlessLteq", 3, 5],
	];
	it.each(compareHashCases)(
		"%s reads the second value from the compare hash argument",
		(name, trueValue, falseValue) => {
			const data = { a: 5 };
			const modern = fumanchu();
			expect(modern.compile(`{{${name} a compare=${trueValue}}}`)(data)).toBe(
				"true",
			);
			expect(modern.compile(`{{${name} a compare=${falseValue}}}`)(data)).toBe(
				"false",
			);

			const legacy = fumanchu({ legacyBlockHelpers: true });
			const block = (value: number) =>
				`{{#${name} a compare=${value}}}YES{{else}}NO{{/${name}}}`;
			expect(legacy.compile(block(trueValue))(data)).toBe("YES");
			expect(legacy.compile(block(falseValue))(data)).toBe("NO");
		},
	);
	it.each(compareHashCases)(
		"%s keeps a second value that has a lookupProperty function",
		(name) => {
			// Handlebars options have a `lookupProperty` function. A data object can also have one.
			const template = fumanchu().compile(`{{${name} a b}}`);
			const plain = {};
			const lookalike = { lookupProperty: () => undefined };
			expect(template({ a: lookalike, b: lookalike })).toBe(
				template({ a: plain, b: plain }),
			);
		},
	);
	it("unless helpers", () => {
		const unlessEq = getHelper("unlessEq");
		const unlessGt = getHelper("unlessGt");
		const unlessLt = getHelper("unlessLt");
		const unlessGteq = getHelper("unlessGteq");
		const unlessLteq = getHelper("unlessLteq");
		expect(unlessEq(1, 2)).toBe(true);
		expect(unlessGt(1, 2)).toBe(true);
		expect(unlessLt(2, 1)).toBe(true);
		expect(unlessGteq(1, 2)).toBe(true);
		expect(unlessLteq(2, 1)).toBe(true);
	});
});
