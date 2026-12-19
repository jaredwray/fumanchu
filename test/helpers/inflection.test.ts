import { describe, expect, it } from "vitest";
import { helpers } from "../../src/helpers/inflection.js";
import { fumanchu } from "../../src/index.node.js";

type HelperFn = (...args: unknown[]) => unknown;

const getHelper = (name: string): HelperFn => {
	const helper = helpers.find((h) => h.name === name);
	if (!helper) throw new Error(`Helper ${name} not found`);
	return helper.fn as HelperFn;
};

describe("inflect", () => {
	const inflectFn = getHelper("inflect");
	it("returns singular for count 1", () => {
		expect(inflectFn(1, "apple", "apples")).toBe("apple");
	});
	it("returns plural for count > 1", () => {
		expect(inflectFn(2, "apple", "apples")).toBe("apples");
	});
	it("returns plural for count 0", () => {
		expect(inflectFn(0, "apple", "apples")).toBe("apples");
	});
	it("includes the count when includeCount is true", () => {
		expect(inflectFn(2, "apple", "apples", true)).toBe("2 apples");
	});
	// Handlebars adds its options object as the last argument of each call from a template.
	it.each([
		['{{inflect 0 "apple" "apples"}}', "apples"],
		['{{inflect 1 "apple" "apples"}}', "apple"],
		['{{inflect 2 "apple" "apples"}}', "apples"],
		['{{inflect 1 "apple" "apples" true}}', "1 apple"],
		['{{inflect 2 "apple" "apples" true}}', "2 apples"],
	])("renders %s in a template", (source, expected) => {
		expect(fumanchu().compile(source)({})).toBe(expected);
	});
});

describe("ordinalize", () => {
	const ordinalizeFn = getHelper("ordinalize");
	it("returns ordinalized strings", () => {
		expect(ordinalizeFn(1)).toBe("1st");
		expect(ordinalizeFn(2)).toBe("2nd");
		expect(ordinalizeFn(3)).toBe("3rd");
		expect(ordinalizeFn(4)).toBe("4th");
		expect(ordinalizeFn(11)).toBe("11th");
		expect(ordinalizeFn(21)).toBe("21st");
	});
});
