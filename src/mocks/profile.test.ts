import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	ETHICS,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

import { mockedProfileHistory } from "./profile";

const OLDEST = { ...COLD_WAR, created_at: "2026-09-01T12:00:00Z" };
const MIDDLE = { ...ETHICS, created_at: "2026-09-10T12:00:00Z" };
// Mesmo instante de `MIDDLE` com outro deslocamento: a ordem compara o instante, não o texto.
const NEWEST = { ...VARGAS_ERA, created_at: "2026-09-12T09:00:00-03:00" };

describe("mockedProfileHistory", () => {
	it("lists the plans from the most recently created to the oldest", () => {
		expect(mockedProfileHistory([OLDEST, NEWEST, MIDDLE], "")).toEqual([
			NEWEST,
			MIDDLE,
			OLDEST,
		]);
	});

	it("keeps only the plans whose title matches the search, ignoring accents and case", () => {
		const SECOND_EMPIRE = { ...BRAZIL_EMPIRE, title: "Política no Império" };

		expect(
			mockedProfileHistory([OLDEST, SECOND_EMPIRE, NEWEST], "  politica "),
		).toEqual([SECOND_EMPIRE, OLDEST]);
	});

	it("does not change the list it receives", () => {
		const plans = [OLDEST, NEWEST];

		mockedProfileHistory(plans, "");

		expect(plans).toEqual([OLDEST, NEWEST]);
	});

	it("returns an empty list when nothing matches", () => {
		expect(mockedProfileHistory([OLDEST, MIDDLE], "química")).toEqual([]);
	});
});
