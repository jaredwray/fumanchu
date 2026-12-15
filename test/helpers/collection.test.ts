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
	it.each([
		["a Set with items", new Set(["a"]), false],
		["a Map with items", new Map([["a", 1]]), false],
		["an empty Set", new Set(), true],
		["an empty Map", new Map(), true],
	])("uses the size of %s", (_name, collection, expected) => {
		expect(isEmptyFn(collection)).toBe(expected);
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
		["an empty array", []],
		["an empty object", {}],
		["a string", "abc"],
	])("renders the inverse block for %s", (_name, value) => {
		expect(
			render("{{#iterate value}}item{{else}}none for {{user}}{{/iterate}}", {
				value,
				user: "Ann",
			}),
		).toBe("none for Ann");
	});
	it("renders nothing for an empty collection with no inverse block", () => {
		expect(render("{{#iterate list}}item{{/iterate}}", { list: [] })).toBe("");
	});
	it("iterates the items of other iterables, as each does", () => {
		expect(
			render("{{#iterate set}}{{@index}}:{{this}} {{else}}none{{/iterate}}", {
				set: new Set(["a", "b"]),
			}),
		).toBe("0:a 1:b ");
		expect(
			render("{{#iterate map}}{{this.[0]}}={{this.[1]}} {{/iterate}}", {
				map: new Map([["name", "John"]]),
			}),
		).toBe("name=John ");
	});
	it("sets its own loop variables inside an outer loop", () => {
		expect(
			render(
				"{{#each rows}}{{#iterate this}}{{#if @first}}[{{/if}}{{this}}{{#if @last}}]{{else}},{{/if}}{{/iterate}}{{/each}}",
				{ rows: [["a", "b"], { c: "c", d: "d" }] },
			),
		).toBe("[a,b][c,d]");
		expect(
			render(
				"{{#iterate rows}}{{#iterate this}}{{@key}}/{{@index}} {{/iterate}}{{/iterate}}",
				{ rows: { p: ["a", "b"], q: { x: 1, y: 2 } } },
			),
		).toBe("0/0 1/1 x/0 y/1 ");
	});
	it("gives the item and its key to block parameters", () => {
		expect(
			render("{{#iterate list as |item i|}}{{i}}:{{item}} {{/iterate}}", {
				list: ["a", "b"],
			}),
		).toBe("0:a 1:b ");
		expect(
			render(
				"{{#iterate person as |value name|}}{{name}}={{value}} {{/iterate}}",
				{ person: { name: "John", age: 30 } },
			),
		).toBe("name=John age=30 ");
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
