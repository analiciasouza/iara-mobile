import {
	deferred,
	errorResponse,
	FAKE_API_BASE_URL,
	type FakeApi,
	installFakeApi,
	queryParamsOf,
} from "./fake-api";

const LESSON_PLANS = { count: 0, results: [] };

describe("fake api (test support)", () => {
	let api: FakeApi;

	beforeEach(() => {
		api = installFakeApi();
	});

	it("points the app to the fake backend", () => {
		expect(process.env.EXPO_PUBLIC_API_BASE_URL).toBe(FAKE_API_BASE_URL);
	});

	it("answers a route with the status and the JSON body of its handler", async () => {
		api.on("GET", "/lesson-plans/", () => ({
			status: 200,
			body: LESSON_PLANS,
		}));

		const response = await fetch(`${FAKE_API_BASE_URL}/lesson-plans/`);

		expect(response.status).toBe(200);
		expect(response.ok).toBe(true);
		expect(JSON.parse(await response.text())).toEqual(LESSON_PLANS);
	});

	it("answers with an empty text when the handler gives no body", async () => {
		api.on("POST", "/auth/logout/", () => ({ status: 204 }));

		const response = await fetch(`${FAKE_API_BASE_URL}/auth/logout/`, {
			method: "POST",
		});

		await expect(response.text()).resolves.toBe("");
	});

	it("marks an error status as not ok and keeps the error envelope", async () => {
		api.on("GET", "/auth/me/", () =>
			errorResponse(401, "UNAUTHENTICATED", "Token expirado.", {
				token: ["Inválido."],
			}),
		);

		const response = await fetch(`${FAKE_API_BASE_URL}/auth/me/`);

		expect(response.ok).toBe(false);
		expect(JSON.parse(await response.text())).toEqual({
			error: {
				code: "UNAUTHENTICATED",
				message: "Token expirado.",
				details: { token: ["Inválido."] },
			},
		});
	});

	it("records the method, the path, the Bearer and the parsed body of each request", async () => {
		api.on("POST", "/auth/token/", () => ({ status: 200, body: {} }));

		await fetch(`${FAKE_API_BASE_URL}/auth/token/`, {
			method: "POST",
			headers: { Authorization: "Bearer access-token" },
			body: JSON.stringify({ email: "ana@escola.br" }),
		});

		expect(api.requestsTo("POST", "/auth/token/")).toEqual([
			{
				method: "POST",
				path: "/auth/token/",
				authorization: "Bearer access-token",
				body: { email: "ana@escola.br" },
			},
		]);
	});

	it("separates the requests of each route", async () => {
		api.on("GET", "/auth/me/", () => ({ status: 200, body: {} }));
		api.on("GET", "/lesson-plans/", () => ({
			status: 200,
			body: LESSON_PLANS,
		}));

		await fetch(`${FAKE_API_BASE_URL}/auth/me/`);
		await fetch(`${FAKE_API_BASE_URL}/lesson-plans/`);
		await fetch(`${FAKE_API_BASE_URL}/lesson-plans/`);

		expect(api.requestsTo("GET", "/auth/me/")).toHaveLength(1);
		expect(api.requestsTo("GET", "/lesson-plans/")).toHaveLength(2);
		expect(api.requestsTo("POST", "/lesson-plans/")).toHaveLength(0);
	});

	it("rejects like a network failure when asked to", async () => {
		api.failNetwork("GET", "/auth/me/");

		await expect(fetch(`${FAKE_API_BASE_URL}/auth/me/`)).rejects.toThrow(
			"Network request failed",
		);
	});

	it("rejects, naming the route, when no handler was defined for it", async () => {
		await expect(fetch(`${FAKE_API_BASE_URL}/auth/me/`)).rejects.toThrow(
			"fake api has no handler for GET /auth/me/",
		);
	});

	it("lets a handler hold its answer until the test releases it", async () => {
		const gate = deferred<{ status: number }>();
		api.on("GET", "/auth/me/", () => gate.promise);
		let answered = false;

		const request = fetch(`${FAKE_API_BASE_URL}/auth/me/`).then((response) => {
			answered = true;
			return response.status;
		});
		await Promise.resolve();
		const answeredBeforeRelease = answered;
		gate.resolve({ status: 204 });

		await expect(request).resolves.toBe(204);
		expect(answeredBeforeRelease).toBe(false);
	});

	describe("routes with any query", () => {
		it("answers every query of the path, and hands the query to the handler", async () => {
			api.onAnyQuery("GET", "/schedule/lessons/", (request) => ({
				status: 200,
				body: queryParamsOf(request),
			}));

			const response = await fetch(
				`${FAKE_API_BASE_URL}/schedule/lessons/?page=1&starts_after=2026-09-14T03%3A00%3A00.000Z`,
			);
			const other = await fetch(`${FAKE_API_BASE_URL}/schedule/lessons/`);

			expect(JSON.parse(await response.text())).toEqual({
				page: "1",
				starts_after: "2026-09-14T03:00:00.000Z",
			});
			expect(JSON.parse(await other.text())).toEqual({});
		});

		it("lets the exact route win over the path with any query", async () => {
			api.onAnyQuery("GET", "/schedule/lessons/", () => ({ status: 200 }));
			api.on("GET", "/schedule/lessons/?page=2", () => ({ status: 500 }));

			const exact = await fetch(
				`${FAKE_API_BASE_URL}/schedule/lessons/?page=2`,
			);
			const anyOther = await fetch(
				`${FAKE_API_BASE_URL}/schedule/lessons/?page=1`,
			);

			expect(exact.status).toBe(500);
			expect(anyOther.status).toBe(200);
		});

		it("records the requests of a path whatever their query", async () => {
			api.onAnyQuery("GET", "/schedule/lessons/", () => ({ status: 200 }));
			api.on("GET", "/schedule/lessons/x/", () => ({ status: 200 }));

			await fetch(`${FAKE_API_BASE_URL}/schedule/lessons/?page=1`);
			await fetch(`${FAKE_API_BASE_URL}/schedule/lessons/?page=2`);
			await fetch(`${FAKE_API_BASE_URL}/schedule/lessons/x/`);

			expect(
				api
					.requestsToAnyQuery("GET", "/schedule/lessons/")
					.map(({ path }) => path),
			).toEqual(["/schedule/lessons/?page=1", "/schedule/lessons/?page=2"]);
		});

		it("reads a parameter without value as empty text", () => {
			expect(
				queryParamsOf({
					method: "GET",
					path: "/schedule/lessons/?page=&flag",
					authorization: undefined,
					body: undefined,
				}),
			).toEqual({ page: "", flag: "" });
		});
	});
});
