import { z } from "zod";

import type { paths } from "./types.gen";

// O schema declara os caminhos com o prefixo da versão, e `EXPO_PUBLIC_API_BASE_URL` já termina nele.
// O prefixo sai só do tipo: quem chama escreve "/schedule/lessons/", como na documentação da API.
type SchemaPathPrefix = "/api/v1";
type SchemaPath = keyof paths;
type HttpMethod = "get" | "post" | "put" | "patch" | "delete";

export type ApiPath = SchemaPath extends `${SchemaPathPrefix}${infer Path}`
	? Path
	: never;

type PathItem<Path extends ApiPath> = paths[Extract<
	SchemaPath,
	`${SchemaPathPrefix}${Path}`
>];

export type ApiMethod<Path extends ApiPath> = {
	[Method in HttpMethod]: PathItem<Path>[Method] extends { responses: unknown }
		? Method
		: never;
}[HttpMethod];

type OperationOf<
	Path extends ApiPath,
	Method extends HttpMethod,
> = PathItem<Path>[Method];

type JsonContent<Container> = Container extends {
	content: { "application/json": infer Json };
}
	? Json
	: never;

type IfEquals<Left, Right, Then, Else> =
	(<T>() => T extends Left ? 1 : 2) extends <T>() => T extends Right ? 1 : 2
		? Then
		: Else;

type WritableKeys<Shape> = {
	[Key in keyof Shape]-?: IfEquals<
		{ [Property in Key]: Shape[Key] },
		{ -readonly [Property in Key]: Shape[Key] },
		Key,
		never
	>;
}[keyof Shape];

// O gerador usa o mesmo tipo para o corpo enviado e para a resposta, e marca como `readonly` o que só o
// backend preenche (`id`, `access`, `created_at`). Esses campos saem do corpo da requisição.
type WritableBody<Body> = [Body] extends [never]
	? never
	: Pick<Body, WritableKeys<Body>>;

type PathParamsOf<Operation> = Operation extends {
	parameters: { path: infer PathParams };
}
	? PathParams
	: never;

type QueryOf<Operation> = Operation extends {
	parameters: { query?: infer Query };
}
	? NonNullable<Query>
	: never;

type BodyOf<Operation> = Operation extends { requestBody?: infer RequestBody }
	? WritableBody<JsonContent<NonNullable<RequestBody>>>
	: never;

type PathParamsOption<Operation> = [PathParamsOf<Operation>] extends [never]
	? { pathParams?: never }
	: { pathParams: PathParamsOf<Operation> };

type QueryOption<Operation> = [QueryOf<Operation>] extends [never]
	? { query?: never }
	: { query?: QueryOf<Operation> };

type BodyOption<Operation> = [BodyOf<Operation>] extends [never]
	? { body?: never }
	: Operation extends { requestBody: object }
		? { body: BodyOf<Operation> }
		: { body?: BodyOf<Operation> };

type SessionOption = {
	/** Requisição sem sessão (login e refresh): sai sem Bearer e o 401 não aciona a renovação. */
	anonymous?: boolean;
};

export type ApiRequestOptions<
	Path extends ApiPath,
	Method extends ApiMethod<Path>,
> = SessionOption &
	PathParamsOption<OperationOf<Path, Method>> &
	QueryOption<OperationOf<Path, Method>> &
	BodyOption<OperationOf<Path, Method>>;

type ApiRequestArguments<Options> =
	Record<never, never> extends Options
		? [options?: Options]
		: [options: Options];

// O schema declara o envelope de erro como resposta `default` de toda operação. O erro nunca chega
// a quem chama (vira `ApiError`), então o retorno só considera os status de sucesso.
type SuccessStatus = 200 | 201 | 202 | 204;

export type ApiResponse<Path extends ApiPath, Method extends ApiMethod<Path>> =
	OperationOf<Path, Method> extends { responses: infer Responses }
		? {
				[Status in Extract<
					keyof Responses,
					SuccessStatus
				>]: Responses[Status] extends {
					content: { "application/json": infer Json };
				}
					? Json
					: undefined;
			}[Extract<keyof Responses, SuccessStatus>]
		: never;

const BACKEND_ERROR_CODES = [
	"VALIDATION",
	"UNAUTHENTICATED",
	"FORBIDDEN",
	"NOT_FOUND",
	"RATE_LIMITED",
	"INTERNAL_ERROR",
] as const;

// O schema publica o envelope (`Error` em `types.gen.ts`), mas tipa `details` como `unknown`, e tipo
// gerado não garante nada em tempo de execução. Por isso o corpo de erro é validado aqui, com `details`
// no formato de `architecture-core.md` §7.9: uma lista de mensagens por campo.
const errorEnvelopeSchema = z.object({
	error: z.object({
		code: z.enum(BACKEND_ERROR_CODES),
		message: z.string(),
		details: z.record(z.string(), z.array(z.string())).nullish(),
	}),
});

export type ApiErrorCode =
	| (typeof BACKEND_ERROR_CODES)[number]
	// Os dois códigos abaixo nascem no app, não no backend: sem resposta, ou resposta fora do contrato.
	| "NETWORK_UNAVAILABLE"
	| "UNEXPECTED_RESPONSE";

export type ApiErrorDetails = Record<string, string[]>;

type ApiErrorInit = {
	code: ApiErrorCode;
	request: string;
	status?: number;
	userMessage?: string;
	details?: ApiErrorDetails;
	cause?: unknown;
};

export class ApiError extends Error {
	readonly code: ApiErrorCode;
	/** Status HTTP; `null` quando a requisição não teve resposta. */
	readonly status: number | null;
	/** Mensagem do backend, em pt-BR e própria para exibir; `null` quando o erro não veio do backend. */
	readonly userMessage: string | null;
	/** Erros por campo do formulário; vazio quando o backend não os envia. */
	readonly details: ApiErrorDetails;

	constructor({
		code,
		request,
		status,
		userMessage,
		details,
		cause,
	}: ApiErrorInit) {
		super(`${request} failed with ${code}`, { cause });
		this.name = "ApiError";
		this.code = code;
		this.status = status ?? null;
		this.userMessage = userMessage ?? null;
		this.details = details ?? {};
	}
}

export type ApiAuthBinding = {
	/** Access token atual, ou `null` sem sessão. */
	getAccessToken: () => string | null | Promise<string | null>;
	/**
	 * Chamado quando uma requisição com sessão recebe 401. Resolve `true` se a sessão foi renovada (a
	 * requisição é reenviada uma vez, com o token novo) ou `false` se não foi (o erro segue para quem chamou).
	 * Garantir um único refresh para vários 401 simultâneos é papel de quem implementa esta função.
	 */
	onUnauthorized: () => Promise<boolean>;
};

let authBinding: ApiAuthBinding | null = null;

/**
 * Liga o client à sessão. Sem ligação, toda requisição sai sem Bearer e o 401 vira erro direto.
 * Devolve a função que desfaz a ligação.
 */
export function bindApiAuth(binding: ApiAuthBinding): () => void {
	authBinding = binding;
	return () => {
		if (authBinding === binding) {
			authBinding = null;
		}
	};
}

type PrimitiveParam = string | number | boolean | null | undefined;

type UntypedRequestOptions = {
	pathParams?: Record<string, string>;
	query?: Record<string, PrimitiveParam>;
	body?: unknown;
	anonymous?: boolean;
};

type RawResponse = {
	status: number;
	succeeded: boolean;
	text: string;
};

// Sem limite, um servidor inalcançável deixa a tela carregando sem fim. A geração de plano roda
// no worker e o `POST` responde na hora, então nenhuma chamada precisa de mais tempo que isso.
export const REQUEST_TIMEOUT_MS = 15_000;

const HTTP_STATUS_UNAUTHORIZED = 401;
const JSON_MEDIA_TYPE = "application/json";
const TRAILING_SLASHES = /\/+$/;
const PATH_PARAM_PLACEHOLDER = /\{(\w+)\}/g;

function baseUrl(): string {
	// O acesso precisa ser literal: o Expo troca `process.env.EXPO_PUBLIC_*` pelo valor no bundle.
	const configured = process.env.EXPO_PUBLIC_API_BASE_URL;
	if (!configured) {
		throw new Error("EXPO_PUBLIC_API_BASE_URL is not set");
	}
	return configured.replace(TRAILING_SLASHES, "");
}

function fillPathParams(
	path: string,
	pathParams: Record<string, string>,
): string {
	return path.replace(PATH_PARAM_PLACEHOLDER, (_placeholder, name: string) =>
		encodeURIComponent(pathParams[name]),
	);
}

function toQueryString(query: Record<string, PrimitiveParam>): string {
	const pairs = Object.entries(query)
		.filter(([, value]) => value !== undefined && value !== null)
		.map(
			([name, value]) =>
				`${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`,
		);
	return pairs.length > 0 ? `?${pairs.join("&")}` : "";
}

async function buildHeaders(
	options: UntypedRequestOptions,
): Promise<Record<string, string>> {
	const headers: Record<string, string> = { Accept: JSON_MEDIA_TYPE };
	if (options.body !== undefined) {
		headers["Content-Type"] = JSON_MEDIA_TYPE;
	}
	const accessToken = options.anonymous
		? null
		: await authBinding?.getAccessToken();
	if (accessToken) {
		headers.Authorization = `Bearer ${accessToken}`;
	}
	return headers;
}

async function send(
	method: string,
	url: string,
	request: string,
	options: UntypedRequestOptions,
): Promise<RawResponse> {
	const headers = await buildHeaders(options);
	const abortController = new AbortController();
	const timeout = setTimeout(() => abortController.abort(), REQUEST_TIMEOUT_MS);
	try {
		const response = await fetch(url, {
			method,
			headers,
			body:
				options.body === undefined ? undefined : JSON.stringify(options.body),
			signal: abortController.signal,
		});
		return {
			status: response.status,
			succeeded: response.ok,
			text: await response.text(),
		};
	} catch (cause) {
		// O `fetch` só rejeita quando não há resposta: sem rede, servidor inacessível, conexão interrompida ou tempo esgotado.
		throw new ApiError({ code: "NETWORK_UNAVAILABLE", request, cause });
	} finally {
		clearTimeout(timeout);
	}
}

function parseJson(text: string): { valid: boolean; value: unknown } {
	if (text === "") {
		return { valid: true, value: undefined };
	}
	try {
		return { valid: true, value: JSON.parse(text) };
	} catch {
		return { valid: false, value: undefined };
	}
}

function readResponse(response: RawResponse, request: string): unknown {
	const { status } = response;
	const json = parseJson(response.text);
	if (response.succeeded && json.valid) {
		return json.value;
	}
	if (response.succeeded) {
		throw new ApiError({ code: "UNEXPECTED_RESPONSE", request, status });
	}
	const envelope = errorEnvelopeSchema.safeParse(json.value);
	if (!envelope.success) {
		throw new ApiError({
			code: "UNEXPECTED_RESPONSE",
			request,
			status,
			cause: envelope.error,
		});
	}
	const { code, message, details } = envelope.data.error;
	throw new ApiError({
		code,
		request,
		status,
		userMessage: message,
		details: details ?? undefined,
	});
}

async function shouldResend(
	response: RawResponse,
	options: UntypedRequestOptions,
): Promise<boolean> {
	if (response.status !== HTTP_STATUS_UNAUTHORIZED || options.anonymous) {
		return false;
	}
	return (await authBinding?.onUnauthorized()) ?? false;
}

async function requestJson(
	method: string,
	path: string,
	options: UntypedRequestOptions,
): Promise<unknown> {
	const httpMethod = method.toUpperCase();
	const resolvedPath = fillPathParams(path, options.pathParams ?? {});
	const url = `${baseUrl()}${resolvedPath}${toQueryString(options.query ?? {})}`;
	// Identifica a requisição na mensagem interna do erro. Sem a query e sem o corpo, que podem levar dado pessoal.
	const request = `${httpMethod} ${path}`;

	const response = await send(httpMethod, url, request, options);
	if (await shouldResend(response, options)) {
		return readResponse(await send(httpMethod, url, request, options), request);
	}
	return readResponse(response, request);
}

/**
 * Única porta de saída para a API. Caminho, parâmetros, corpo e resposta são tipados pelo schema gerado.
 * Todo erro de resposta ou de rede sai como `ApiError`: quem chama decide pelo `code`, nunca pelo status
 * ou pelo texto.
 */
export function apiRequest<
	Path extends ApiPath,
	Method extends ApiMethod<Path>,
>(
	method: Method,
	path: Path,
	...[options]: ApiRequestArguments<ApiRequestOptions<Path, Method>>
): Promise<ApiResponse<Path, Method>> {
	// As duas conversões ligam o tipo do schema ao transporte, que é genérico. O corpo de sucesso não é
	// validado em tempo de execução: quem garante o formato é o schema que gerou o tipo.
	return requestJson(
		method,
		path,
		(options ?? {}) as UntypedRequestOptions,
	) as Promise<ApiResponse<Path, Method>>;
}
