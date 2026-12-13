import { describe, expect, it } from "vitest";
import { helpers } from "../../src/helpers/collection.js";
import { fumanchu } from "../../src/index.node.js";

type HelperFn = (...args: unknown[]) => unknown;

const getHelper = (name: string): HelperFn => {
	const helper = helpers.find((h) => h.name === name);
	if (!helper) throw new Error(`Helper ${name} not found`);
	return helper.fn as HelperFn;
};

describe("isEmpty", () => {
	const isEmptyFn = getHelper("isEmpty");
	it("returns true for empty array", () => {
		expect(isEmptyFn([])).toBe(true);
	});
	it("returns true when no value is provided", () => {
		expect(isEmptyFn()).toBe(true);
	});
	it("returns false for non-empty array", () => {
		expect(isEmptyFn([1])).toBe(false);
	});
	it("returns false for non-empty object", () => {
		expect(isEmptyFn({ foo: "bar" })).toBe(false);
	});
	it("returns true for empty object", () => {
		expect(isEmptyFn({})).toBe(true);
	});
	it("returns false for non-collection values", () => {
		expect(isEmptyFn(5)).toBe(false);
	});
});

describe("iterate", () => {
	const render = (template: string, data: unknown): string =>
		fumanchu().compile(template)(data);

	it("renders the block for each array item with @index", () => {
		expect(
			render("{{#iterate list}}{{@index}}:{{name}} {{/iterate}}", {
				list: [{ name: "a" }, { name: "b" }],
			}),
		).toBe("0:a 1:b ");
		expect(
			render(
				"{{#iterate list}}{{#if (eq @index 1)}}{{this}}{{/if}}{{/iterate}}",
				{
					list: ["a", "b"],
				},
			),
		).toBe("b");
	});
	it("ignores named properties of an array", () => {
		expect(
			render("{{#iterate list}}{{@index}}:{{this}} {{/iterate}}", {
				list: Object.assign(["a"], { extra: "b" }),
			}),
		).toBe("0:a ");
	});
	it("renders the block for each object property with @key", () => {
		expect(
			render("{{#iterate person}}{{@key}}:{{this}} {{/iterate}}", {
				person: { name: "John", age: 30 },
			}),
		).toBe("name:John age:30 ");
	});
	it.each([
		["undefined", undefined],
		["null", null],
		["an empty array", []],
		["an empty object", {}],
		["a string", "abc"],
		["a number", 5],
	])("renders the inverse block for %s", (_name, value) => {
		expect(
			render("{{#iterate value}}item{{else}}none for {{user}}{{/iterate}}", {
				value,
				user: "Ann",
			}),
		).toBe("none for Ann");
		expect(render("{{#iterate value}}item{{/iterate}}", { value })).toBe("");
	});
	it("gives access to the outer loop, the root, and hash arguments", () => {
		expect(
			render(
				"{{#iterate rows}}{{#iterate this sep='-'}}{{@../index}}{{@sep}}{{@index}}{{@root.unit}} {{/iterate}}{{/iterate}}",
				{ rows: [["a"], ["b", "c"]], unit: "x" },
			),
		).toBe("0-0x 1-0x 1-1x ");
	});
	it("gives the inverse block access to hash arguments", () => {
		expect(
			render(
				"{{#iterate list sep=':'}}item{{else}}none{{@sep}}{{@root.unit}}{{/iterate}}",
				{ list: [], unit: "x" },
			),
		).toBe("none:x");
	});
	it("returns an empty string when it is not used as a block", () => {
		expect(render("{{iterate list}}", { list: ["a"] })).toBe("");
	});
});
