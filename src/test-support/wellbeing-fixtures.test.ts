import { ApiError, apiRequest } from "@/api/client";

import { type FakeApi, installFakeApi } from "./fake-api";
import {
	BALANCE,
	BREATHE,
	MENTAL_HEALTH,
	modulePath,
	pagePath,
	SLEEP_WELL,
	serveWellbeing,
} from "./wellbeing-fixtures";

describe("wellbeing fixtures", () => {
	let api: FakeApi;

	beforeEach(() => {
		api = installFakeApi();
	});

	it("builds the paths the app requests", () => {
		expect(pagePath("modules")).toBe("/wellbeing/modules/?page=1");
		expect(pagePath("categories", 2)).toBe("/wellbeing/categories/?page=2");
		expect(modulePath(BREATHE.id)).toBe(`/wellbeing/modules/${BREATHE.id}/`);
	});

	it("serves the default categories and modules in a single page", async () => {
		serveWellbeing(api);

		const categories = await apiRequest("get", "/wellbeing/categories/", {
			query: { page: 1 },
		});
		const modules = await apiRequest("get", "/wellbeing/modules/", {
			query: { page: 1 },
		});

		expect(categories).toMatchObject({
			count: 2,
			next: null,
			results: [MENTAL_HEALTH, BALANCE],
		});
		expect(modules.count).toBe(3);
		expect(modules.results[0]).toEqual(BREATHE);
	});

	it("serves the detail of each given module, and only of those", async () => {
		serveWellbeing(api, { modules: [SLEEP_WELL], categories: [] });

		await expect(
			apiRequest("get", "/wellbeing/modules/{id}/", {
				pathParams: { id: SLEEP_WELL.id },
			}),
		).resolves.toEqual(SLEEP_WELL);
		const missing = await apiRequest("get", "/wellbeing/modules/{id}/", {
			pathParams: { id: BREATHE.id },
		}).catch((error: unknown) => error);
		expect(missing).toBeInstanceOf(ApiError);
		expect((missing as ApiError).code).toBe("NETWORK_UNAVAILABLE");
	});
});
