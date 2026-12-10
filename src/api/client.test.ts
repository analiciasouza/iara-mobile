import {
	ApiError,
	apiRequest,
	bindApiAuth,
	REQUEST_TIMEOUT_MS,
} from "./client";

const BASE_URL = "http://192.168.0.10:8000/api/v1";
const ACCESS_TOKEN = "access-token";
const RENEWED_ACCESS_TOKEN = "renewed-access-token";
const LESSON_PLAN_ID = "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11";

const fetchMock = jest.fn<
	Promise<Response>,
	[input: RequestInfo | URL, init?: RequestInit]
>();

// O client só lê `status`, `ok` e `text()`; o restante de `Response` não entra no teste.
function respondReading(status: number, readText: () => Promise<string>) {
	const response: Pick<Response, "status" | "ok" | "text"> = {
		status,
		ok: status >= 200 && status < 300,
		text: readText,
	};
	fetchMock.mockResolvedValueOnce(response as Response);
}

function respondWith(status: number, text = "") {
	respondReading(status, async () => text);
}

function respondWithJson(status: number, body: unknown) {
	respondWith(status, JSON.stringify(body));
}

function respondWithError(status: number, code: string, details?: unknown) {
	respondWithJson(status, {
		error: { code, message: "Mensagem do backend.", details },
	});
}

function sentRequest(callIndex = 0) {
	const [url, init] = fetchMock.mock.calls[callIndex];
	return {
		url,
		method: init?.method,
		headers: init?.headers as Record<string, string>,
		body: init?.body,
	};
}

async function captureApiError(request: Promise<unknown>): Promise<ApiError> {
	const error = await request.then(
		() => null,
		(reason: unknown) => reason,
	);
	if (!(error instanceof ApiError)) {
		throw new Error("expected the request to reject with an ApiError");
	}
	return error;
}

describe("api client", () => {
	let unbindAuth: () => void = () => {};

	beforeEach(() => {
		fetchMock.mockReset();
		globalThis.fetch = fetchMock;
		process.env.EXPO_PUBLIC_API_BASE_URL = BASE_URL;
	});

	afterEach(() => {
		unbindAuth();
		unbindAuth = () => {};
	});

	describe("url", () => {
		it("joins the base url and the path", async () => {
			respondWithJson(200, { id: "1" });

			await apiRequest("get", "/auth/me/");

			expect(sentRequest().url).toBe(`${BASE_URL}/auth/me/`);
			expect(sentRequest().method).toBe("GET");
		});

		it("ignores a trailing slash in the base url", async () => {
			process.env.EXPO_PUBLIC_API_BASE_URL = `${BASE_URL}/`;
			respondWithJson(200, { id: "1" });

			await apiRequest("get", "/auth/me/");

			expect(sentRequest().url).toBe(`${BASE_URL}/auth/me/`);
		});

		it("fills and encodes the path params", async () => {
			respondWith(204);

			await apiRequest("delete", "/wellbeing/modules/{id}/media/{media_id}/", {
				pathParams: { id: "module 1", media_id: "a/b" },
			});

			expect(sentRequest().url).toBe(
				`${BASE_URL}/wellbeing/modules/module%201/media/a%2Fb/`,
			);
			expect(sentRequest().method).toBe("DELETE");
		});

		it("appends the query and leaves out the params without value", async () => {
			respondWithJson(200, { count: 0, results: [] });

			await apiRequest("get", "/lesson-plans/", {
				query: { page: 2, page_size: undefined },
			});

			expect(sentRequest().url).toBe(`${BASE_URL}/lesson-plans/?page=2`);
		});

		it("sends no query string when every param is empty", async () => {
			respondWithJson(200, { count: 0, results: [] });

			await apiRequest("get", "/lesson-plans/", { query: {} });

			expect(sentRequest().url).toBe(`${BASE_URL}/lesson-plans/`);
		});

		it("fails before calling the network when the base url is not configured", async () => {
			delete process.env.EXPO_PUBLIC_API_BASE_URL;

			await expect(apiRequest("get", "/auth/me/")).rejects.toThrow(
				"EXPO_PUBLIC_API_BASE_URL is not set",
			);
			expect(fetchMock).not.toHaveBeenCalled();
		});
	});

	describe("body and response", () => {
		it("sends the body as JSON and returns the parsed response", async () => {
			const tokenPair = { access: "a", refresh: "r" };
			respondWithJson(200, tokenPair);

			const response = await apiRequest("post", "/auth/token/", {
				body: { email: "ana@escola.br", password: "secret" },
				anonymous: true,
			});

			expect(response).toEqual(tokenPair);
			expect(sentRequest().body).toBe(
				JSON.stringify({ email: "ana@escola.br", password: "secret" }),
			);
			expect(sentRequest().headers).toEqual({
				Accept: "application/json",
				"Content-Type": "application/json",
			});
		});

		it("sends no body and no content type when there is nothing to send", async () => {
			respondWithJson(200, { id: "1" });

			await apiRequest("get", "/auth/me/");

			expect(sentRequest().body).toBeUndefined();
			expect(sentRequest().headers).toEqual({ Accept: "application/json" });
		});

		it("returns undefined for a response without content", async () => {
			respondWith(204);

			const response = await apiRequest("delete", "/lesson-plans/{id}/", {
				pathParams: { id: LESSON_PLAN_ID },
			});

			expect(response).toBeUndefined();
		});

		it("rejects with UNEXPECTED_RESPONSE when a success response is not JSON", async () => {
			respondWith(200, "<html>gateway</html>");

			const error = await captureApiError(apiRequest("get", "/auth/me/"));

			expect(error.code).toBe("UNEXPECTED_RESPONSE");
			expect(error.status).toBe(200);
			expect(error.userMessage).toBeNull();
		});
	});

	describe("errors", () => {
		it.each([
			[400, "VALIDATION"],
			[401, "UNAUTHENTICATED"],
			[403, "FORBIDDEN"],
			[404, "NOT_FOUND"],
			[429, "RATE_LIMITED"],
			[500, "INTERNAL_ERROR"],
		] as const)(
			"translates a %i response into an ApiError with code %s",
			async (status, code) => {
				respondWithError(status, code);

				const error = await captureApiError(apiRequest("get", "/auth/me/"));

				expect(error.code).toBe(code);
				expect(error.status).toBe(status);
				expect(error.userMessage).toBe("Mensagem do backend.");
				expect(error.details).toEqual({});
			},
		);

		it("keeps the field errors of a validation response", async () => {
			const details = { title: ["Campo obrigatório."] };
			respondWithError(400, "VALIDATION", details);

			const error = await captureApiError(
				apiRequest("post", "/lesson-plans/{id}/retry/", {
					pathParams: { id: LESSON_PLAN_ID },
				}),
			);

			expect(error.details).toEqual(details);
		});

		it("treats null details as no field errors", async () => {
			respondWithError(404, "NOT_FOUND", null);

			const error = await captureApiError(apiRequest("get", "/auth/me/"));

			expect(error.code).toBe("NOT_FOUND");
			expect(error.details).toEqual({});
		});

		it("keeps the backend text out of the internal message", async () => {
			respondWithError(404, "NOT_FOUND");

			const error = await captureApiError(
				apiRequest("get", "/lesson-plans/{id}/", {
					pathParams: { id: LESSON_PLAN_ID },
				}),
			);

			expect(error.name).toBe("ApiError");
			expect(error.message).toBe(
				"GET /lesson-plans/{id}/ failed with NOT_FOUND",
			);
		});

		it.each([
			["a body that is not JSON", "<html>Bad Request</html>"],
			["an empty body", ""],
			["a JSON without the error envelope", JSON.stringify({ detail: "x" })],
			[
				"an unknown error code",
				JSON.stringify({ error: { code: "TEAPOT", message: "Chá." } }),
			],
			[
				"an envelope without message",
				JSON.stringify({ error: { code: "VALIDATION" } }),
			],
			[
				"details in another shape",
				JSON.stringify({
					error: { code: "VALIDATION", message: "x", details: ["a"] },
				}),
			],
		])("rejects with UNEXPECTED_RESPONSE for %s", async (_case, text) => {
			respondWith(400, text);

			const error = await captureApiError(apiRequest("get", "/auth/me/"));

			expect(error.code).toBe("UNEXPECTED_RESPONSE");
			expect(error.status).toBe(400);
			expect(error.userMessage).toBeNull();
			expect(error.details).toEqual({});
		});

		it("rejects with NETWORK_UNAVAILABLE when there is no response", async () => {
			const networkFailure = new TypeError("Network request failed");
			fetchMock.mockRejectedValueOnce(networkFailure);

			const error = await captureApiError(apiRequest("get", "/auth/me/"));

			expect(error.code).toBe("NETWORK_UNAVAILABLE");
			expect(error.status).toBeNull();
			expect(error.userMessage).toBeNull();
			expect(error.cause).toBe(networkFailure);
		});

		it("rejects with NETWORK_UNAVAILABLE when the connection drops while reading the body", async () => {
			respondReading(200, async () => {
				throw new TypeError("Network request failed");
			});

			const error = await captureApiError(apiRequest("get", "/auth/me/"));

			expect(error.code).toBe("NETWORK_UNAVAILABLE");
		});

		describe("timeout", () => {
			beforeEach(() => {
				jest.useFakeTimers();
			});

			afterEach(() => {
				jest.useRealTimers();
			});

			function neverRespondUntilAborted() {
				fetchMock.mockImplementationOnce(
					(_input, init) =>
						new Promise((_resolve, reject) => {
							init?.signal?.addEventListener("abort", () => {
								reject(new Error("Aborted"));
							});
						}),
				);
			}

			function sentSignal() {
				return fetchMock.mock.calls[0][1]?.signal;
			}

			it("keeps waiting until the time limit is reached", async () => {
				neverRespondUntilAborted();

				const pending = captureApiError(apiRequest("get", "/auth/me/"));
				await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS - 1);

				expect(sentSignal()?.aborted).toBe(false);

				await jest.advanceTimersByTimeAsync(1);
				await pending;
			});

			it("rejects with NETWORK_UNAVAILABLE when the server never answers", async () => {
				neverRespondUntilAborted();

				const pending = captureApiError(apiRequest("get", "/auth/me/"));
				await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
				const error = await pending;

				expect(sentSignal()?.aborted).toBe(true);
				expect(error.code).toBe("NETWORK_UNAVAILABLE");
				expect(error.status).toBeNull();
			});

			it("clears the time limit once the response arrives", async () => {
				respondWithJson(200, { id: "user-id" });

				await apiRequest("get", "/auth/me/");

				expect(jest.getTimerCount()).toBe(0);
			});
		});
	});

	describe("session binding", () => {
		it("sends no bearer and rejects the 401 when no session is bound", async () => {
			respondWithError(401, "UNAUTHENTICATED");

			const error = await captureApiError(apiRequest("get", "/auth/me/"));

			expect(error.code).toBe("UNAUTHENTICATED");
			expect(sentRequest().headers.Authorization).toBeUndefined();
			expect(fetchMock).toHaveBeenCalledTimes(1);
		});

		it("attaches the access token given by the session", async () => {
			unbindAuth = bindApiAuth({
				getAccessToken: () => ACCESS_TOKEN,
				onUnauthorized: async () => false,
			});
			respondWithJson(200, { id: "1" });

			await apiRequest("get", "/auth/me/");

			expect(sentRequest().headers.Authorization).toBe(
				`Bearer ${ACCESS_TOKEN}`,
			);
		});

		it("waits for an access token read asynchronously", async () => {
			unbindAuth = bindApiAuth({
				getAccessToken: async () => ACCESS_TOKEN,
				onUnauthorized: async () => false,
			});
			respondWithJson(200, { id: "1" });

			await apiRequest("get", "/auth/me/");

			expect(sentRequest().headers.Authorization).toBe(
				`Bearer ${ACCESS_TOKEN}`,
			);
		});

		it("sends no bearer when the session has no access token", async () => {
			unbindAuth = bindApiAuth({
				getAccessToken: () => null,
				onUnauthorized: async () => false,
			});
			respondWithJson(200, { id: "1" });

			await apiRequest("get", "/auth/me/");

			expect(sentRequest().headers.Authorization).toBeUndefined();
		});

		it("resends the request once with the new token after the session is renewed", async () => {
			let accessToken = ACCESS_TOKEN;
			const onUnauthorized = jest.fn(async () => {
				accessToken = RENEWED_ACCESS_TOKEN;
				return true;
			});
			unbindAuth = bindApiAuth({
				getAccessToken: () => accessToken,
				onUnauthorized,
			});
			respondWithError(401, "UNAUTHENTICATED");
			respondWithJson(200, { id: "1" });

			const response = await apiRequest("get", "/auth/me/");

			expect(response).toEqual({ id: "1" });
			expect(onUnauthorized).toHaveBeenCalledTimes(1);
			expect(fetchMock).toHaveBeenCalledTimes(2);
			expect(sentRequest(0).headers.Authorization).toBe(
				`Bearer ${ACCESS_TOKEN}`,
			);
			expect(sentRequest(1).headers.Authorization).toBe(
				`Bearer ${RENEWED_ACCESS_TOKEN}`,
			);
			expect(sentRequest(1).url).toBe(sentRequest(0).url);
		});

		it("does not renew a second time when the resent request is also refused", async () => {
			const onUnauthorized = jest.fn(async () => true);
			unbindAuth = bindApiAuth({
				getAccessToken: () => ACCESS_TOKEN,
				onUnauthorized,
			});
			respondWithError(401, "UNAUTHENTICATED");
			respondWithError(401, "UNAUTHENTICATED");

			const error = await captureApiError(apiRequest("get", "/auth/me/"));

			expect(error.code).toBe("UNAUTHENTICATED");
			expect(onUnauthorized).toHaveBeenCalledTimes(1);
			expect(fetchMock).toHaveBeenCalledTimes(2);
		});

		it("rejects with UNAUTHENTICATED without resending when the session is not renewed", async () => {
			const onUnauthorized = jest.fn(async () => false);
			unbindAuth = bindApiAuth({
				getAccessToken: () => ACCESS_TOKEN,
				onUnauthorized,
			});
			respondWithError(401, "UNAUTHENTICATED");

			const error = await captureApiError(apiRequest("get", "/auth/me/"));

			expect(error.code).toBe("UNAUTHENTICATED");
			expect(onUnauthorized).toHaveBeenCalledTimes(1);
			expect(fetchMock).toHaveBeenCalledTimes(1);
		});

		it("does not ask for renewal on errors other than 401", async () => {
			const onUnauthorized = jest.fn(async () => true);
			unbindAuth = bindApiAuth({
				getAccessToken: () => ACCESS_TOKEN,
				onUnauthorized,
			});
			respondWithError(403, "FORBIDDEN");

			const error = await captureApiError(apiRequest("get", "/auth/me/"));

			expect(error.code).toBe("FORBIDDEN");
			expect(onUnauthorized).not.toHaveBeenCalled();
		});

		it("keeps an anonymous request out of the session: no bearer and no renewal", async () => {
			const getAccessToken = jest.fn(() => ACCESS_TOKEN);
			const onUnauthorized = jest.fn(async () => true);
			unbindAuth = bindApiAuth({ getAccessToken, onUnauthorized });
			respondWithError(401, "UNAUTHENTICATED");

			const error = await captureApiError(
				apiRequest("post", "/auth/token/refresh/", {
					body: { refresh: "expired-refresh" },
					anonymous: true,
				}),
			);

			expect(error.code).toBe("UNAUTHENTICATED");
			expect(sentRequest().headers.Authorization).toBeUndefined();
			expect(getAccessToken).not.toHaveBeenCalled();
			expect(onUnauthorized).not.toHaveBeenCalled();
			expect(fetchMock).toHaveBeenCalledTimes(1);
		});

		it("stops using the session after it is unbound", async () => {
			const unbind = bindApiAuth({
				getAccessToken: () => ACCESS_TOKEN,
				onUnauthorized: async () => true,
			});
			unbind();
			respondWithJson(200, { id: "1" });

			await apiRequest("get", "/auth/me/");

			expect(sentRequest().headers.Authorization).toBeUndefined();
		});

		it("keeps the current session when an older binding is undone late", async () => {
			const unbindOlder = bindApiAuth({
				getAccessToken: () => "older-token",
				onUnauthorized: async () => false,
			});
			unbindAuth = bindApiAuth({
				getAccessToken: () => ACCESS_TOKEN,
				onUnauthorized: async () => false,
			});
			unbindOlder();
			respondWithJson(200, { id: "1" });

			await apiRequest("get", "/auth/me/");

			expect(sentRequest().headers.Authorization).toBe(
				`Bearer ${ACCESS_TOKEN}`,
			);
		});
	});
});
