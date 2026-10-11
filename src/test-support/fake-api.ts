// Apoio de teste: nenhum arquivo do app importa este módulo, e ele não entra no bundle.
// Backend de mentira para os testes: troca o `fetch` global, que é a fronteira do app com a rede.
// Do `client.ts` para dentro, tudo roda de verdade (Bearer, 401, renovação, tradução de erro).

export const FAKE_API_BASE_URL = "http://192.168.0.10:8000/api/v1";

export type FakeApiRequest = {
	method: string;
	path: string;
	authorization: string | undefined;
	body: unknown;
};

export type FakeApiResponse = {
	status: number;
	body?: unknown;
};

type FakeApiHandler = (
	request: FakeApiRequest,
) => FakeApiResponse | Promise<FakeApiResponse>;

export type FakeApi = {
	/** Define quem responde a uma rota, como em `on("GET", "/auth/me/", ...)`. */
	on: (method: string, path: string, handler: FakeApiHandler) => void;
	/** Faz a rota falhar sem resposta, como acontece sem rede. */
	failNetwork: (method: string, path: string) => void;
	/** Requisições recebidas por uma rota, na ordem de chegada. */
	requestsTo: (method: string, path: string) => FakeApiRequest[];
};

export function errorResponse(
	status: number,
	code: string,
	message: string,
	details?: Record<string, string[]>,
): FakeApiResponse {
	return { status, body: { error: { code, message, details } } };
}

export type Deferred<Value> = {
	promise: Promise<Value>;
	resolve: (value: Value) => void;
};

/** Promise que o teste resolve quando quiser, para segurar uma resposta no meio do caminho. */
export function deferred<Value>(): Deferred<Value> {
	// A atribuição acontece dentro do construtor da promise, antes de qualquer uso.
	let resolve!: (value: Value) => void;
	const promise = new Promise<Value>((resolvePromise) => {
		resolve = resolvePromise;
	});
	return { promise, resolve };
}

function routeKey(method: string, path: string) {
	return `${method} ${path}`;
}

export function installFakeApi(): FakeApi {
	const handlers = new Map<string, FakeApiHandler>();
	const received: FakeApiRequest[] = [];

	process.env.EXPO_PUBLIC_API_BASE_URL = FAKE_API_BASE_URL;
	globalThis.fetch = jest.fn(
		async (input: RequestInfo | URL, init?: RequestInit) => {
			const method = init?.method ?? "GET";
			const path = String(input).replace(FAKE_API_BASE_URL, "");
			const headers = (init?.headers ?? {}) as Record<string, string>;
			const request: FakeApiRequest = {
				method,
				path,
				authorization: headers.Authorization,
				body:
					typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
			};
			received.push(request);

			const handler = handlers.get(routeKey(method, path));
			if (!handler) {
				throw new Error(`fake api has no handler for ${method} ${path}`);
			}
			const { status, body } = await handler(request);
			// O client só lê `status`, `ok` e `text()`.
			const response: Pick<Response, "status" | "ok" | "text"> = {
				status,
				ok: status >= 200 && status < 300,
				text: async () => (body === undefined ? "" : JSON.stringify(body)),
			};
			return response as Response;
		},
	);

	return {
		on: (method, path, handler) => {
			handlers.set(routeKey(method, path), handler);
		},
		failNetwork: (method, path) => {
			handlers.set(routeKey(method, path), () => {
				throw new TypeError("Network request failed");
			});
		},
		requestsTo: (method, path) =>
			received.filter(
				(request) => request.method === method && request.path === path,
			),
	};
}
