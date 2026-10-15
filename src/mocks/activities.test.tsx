import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	renderHook,
	waitFor,
} from "@testing-library/react-native";
import type { ReactNode } from "react";

import {
	EXERCISES,
	PARENTS_MEETING,
	READING,
} from "@/test-support/activity-fixtures";
import { installFakeApi } from "@/test-support/fake-api";

import {
	mockedActivitiesByFilter,
	useEnableActivityReminder,
} from "./activities";

const ACTIVITIES = [READING, PARENTS_MEETING, EXERCISES];

describe("mockedActivitiesByFilter", () => {
	it("keeps every activity, in the order given, on Todas", () => {
		expect(mockedActivitiesByFilter(ACTIVITIES, "all")).toEqual(ACTIVITIES);
	});

	it("keeps only the activities linked to a lesson on Com aula", () => {
		expect(mockedActivitiesByFilter(ACTIVITIES, "with-lesson")).toEqual([
			READING,
			EXERCISES,
		]);
	});

	it("keeps only the activities without a lesson on Avulsas", () => {
		expect(mockedActivitiesByFilter(ACTIVITIES, "standalone")).toEqual([
			PARENTS_MEETING,
		]);
	});

	it("does not change the list it was given", () => {
		const activities = [...ACTIVITIES];

		const filtered = mockedActivitiesByFilter(activities, "all");
		filtered.pop();

		expect(activities).toEqual(ACTIVITIES);
	});
});

describe("useEnableActivityReminder", () => {
	let queryClient: QueryClient;

	function Provider({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		);
	}

	beforeEach(() => {
		queryClient = new QueryClient({
			defaultOptions: { mutations: { gcTime: Number.POSITIVE_INFINITY } },
		});
	});

	afterEach(async () => {
		await cleanup();
		queryClient.clear();
	});

	it("confirms the reminder without calling the network", async () => {
		installFakeApi();
		const onSuccess = jest.fn();
		const { result } = await renderHook(() => useEnableActivityReminder(), {
			wrapper: Provider,
		});

		await act(async () => {
			result.current.mutate(READING.id, { onSuccess });
		});

		await waitFor(() => expect(result.current.isSuccess).toBe(true));
		expect(onSuccess).toHaveBeenCalledTimes(1);
		expect(globalThis.fetch).not.toHaveBeenCalled();
	});
});
