import { firstName, nameInitials } from "./person-name";

describe("firstName", () => {
	it("returns the first word of the full name", () => {
		expect(firstName("Alessandra Andrade Bastos")).toBe("Alessandra");
	});

	it("ignores spaces around and between the words", () => {
		expect(firstName("   Ana   Lúcia ")).toBe("Ana");
	});

	it("returns an empty text when there is no name", () => {
		expect(firstName("   ")).toBe("");
	});
});

describe("nameInitials", () => {
	it("joins the initials of the first and the last name", () => {
		expect(nameInitials("Alessandra Andrade Bastos")).toBe("AB");
	});

	it("uses a single letter for a single name", () => {
		expect(nameInitials("Ana")).toBe("A");
	});

	it("upper-cases the initials, accents included", () => {
		expect(nameInitials("érica ávila")).toBe("ÉÁ");
	});

	it("returns an empty text when there is no name", () => {
		expect(nameInitials("")).toBe("");
	});
});
