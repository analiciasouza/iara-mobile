import { BREATHE } from "@/test-support/wellbeing-fixtures";

import { linkDomainOf, wellbeingLinkOf } from "./wellbeing-link";

const LINK_URL = "https://www.youtube.com/watch?v=abc123";
const LINK_TITLE = "Meditação guiada de 10 minutos";

describe("linkDomainOf", () => {
	it("reads the domain without the www prefix", () => {
		expect(linkDomainOf(LINK_URL)).toBe("youtube.com");
	});

	it("drops the port, the credentials and the path, in lower case", () => {
		expect(linkDomainOf("https://user:secret@Exemplo.COM.br:8443/a?b#c")).toBe(
			"exemplo.com.br",
		);
	});

	it("keeps a domain that has no path", () => {
		expect(linkDomainOf("https://gov.br")).toBe("gov.br");
	});

	it("falls back to the URL itself when it has no host to read", () => {
		expect(linkDomainOf("not a url")).toBe("not a url");
	});
});

describe("wellbeingLinkOf", () => {
	it("is the URL, the title and the domain when the module has a link", () => {
		expect(
			wellbeingLinkOf({
				...BREATHE,
				link_url: LINK_URL,
				link_title: LINK_TITLE,
			}),
		).toEqual({ url: LINK_URL, title: LINK_TITLE, domain: "youtube.com" });
	});

	it("is null when the module has no link", () => {
		expect(wellbeingLinkOf(BREATHE)).toBeNull();
	});

	it("is null for a module cached before the link existed", () => {
		const { link_url: _linkUrl, ...cachedBeforeLink } = BREATHE;

		expect(
			wellbeingLinkOf(cachedBeforeLink as typeof BREATHE), // forma antiga gravada no cache, sem o campo
		).toBeNull();
	});

	it("names the link by its domain when the title is missing", () => {
		expect(
			wellbeingLinkOf({ ...BREATHE, link_url: LINK_URL, link_title: "" }),
		).toEqual({ url: LINK_URL, title: "youtube.com", domain: "youtube.com" });
	});
});
