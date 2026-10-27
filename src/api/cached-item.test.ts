import { QueryClient } from "@tanstack/react-query";

import { newestCachedItem } from "./cached-item";

type Item = { id: string; title: string };

const LISTS_PREFIX = ["items", "list"] as const;
const FIRST_ID = "item-1";
const SECOND_ID = "item-2";
const OLDER = 1_000;
const NEWER = 2_000;

describe("newestCachedItem", () => {
	let queryClient: QueryClient;

	beforeEach(() => {
		queryClient = new QueryClient();
	});

	afterEach(() => {
		queryClient.clear();
	});

	it("finds the item by its id in a cached list under the prefix", () => {
		const item = { id: SECOND_ID, title: "Segundo" };
		queryClient.setQueryData(
			[...LISTS_PREFIX, "all"],
			[{ id: FIRST_ID, title: "Primeiro" }, item],
			{ updatedAt: OLDER },
		);

		expect(
			newestCachedItem<Item>(queryClient, LISTS_PREFIX, SECOND_ID),
		).toEqual({ item, updatedAt: OLDER });
	});

	it("takes the item from the newest list when more than one has it", () => {
		const older = { id: FIRST_ID, title: "Antigo" };
		const newer = { id: FIRST_ID, title: "Novo" };
		queryClient.setQueryData([...LISTS_PREFIX, "newer"], [newer], {
			updatedAt: NEWER,
		});
		queryClient.setQueryData([...LISTS_PREFIX, "older"], [older], {
			updatedAt: OLDER,
		});

		expect(newestCachedItem<Item>(queryClient, LISTS_PREFIX, FIRST_ID)).toEqual(
			{ item: newer, updatedAt: NEWER },
		);
	});

	it("ignores lists outside the prefix", () => {
		queryClient.setQueryData(["other", "list"], [{ id: FIRST_ID, title: "X" }]);

		expect(
			newestCachedItem<Item>(queryClient, LISTS_PREFIX, FIRST_ID),
		).toBeUndefined();
	});

	it("is undefined when no list has the item, or a list has no data yet", async () => {
		queryClient.setQueryData(
			[...LISTS_PREFIX, "all"],
			[{ id: FIRST_ID, title: "Primeiro" }],
		);
		// Busca registrada no cache e ainda sem resposta: a lista existe, sem dado.
		const pending = queryClient.prefetchQuery({
			queryKey: [...LISTS_PREFIX, "pending"],
			queryFn: () => new Promise<Item[]>(() => {}),
		});

		expect(
			newestCachedItem<Item>(queryClient, LISTS_PREFIX, SECOND_ID),
		).toBeUndefined();
		queryClient.cancelQueries();
		await pending;
	});
});
