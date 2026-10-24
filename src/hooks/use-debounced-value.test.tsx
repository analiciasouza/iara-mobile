import { act, renderHook } from "@testing-library/react-native";

import { useDebouncedValue } from "./use-debounced-value";

const DELAY_MS = 400;
const ONE_MILLISECOND = 1;

// O relógio é falso: a espera só anda quando o teste avança o tempo.
async function advanceTime(milliseconds: number) {
	await act(async () => {
		await jest.advanceTimersByTimeAsync(milliseconds);
	});
}

async function renderDebounced(initialValue: string) {
	return renderHook(
		({ value }: { value: string }) => useDebouncedValue(value, DELAY_MS),
		{ initialProps: { value: initialValue } },
	);
}

describe("useDebouncedValue", () => {
	beforeEach(() => {
		jest.useFakeTimers();
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it("starts with the value it receives", async () => {
		const { result } = await renderDebounced("guerra");

		expect(result.current).toBe("guerra");
	});

	it("keeps the previous value until the delay has passed without changes", async () => {
		const { result, rerender } = await renderDebounced("");

		await rerender({ value: "gue" });
		await advanceTime(DELAY_MS - ONE_MILLISECOND);
		expect(result.current).toBe("");

		await advanceTime(ONE_MILLISECOND);
		expect(result.current).toBe("gue");
	});

	it("restarts the wait at each change and delivers only the last value", async () => {
		const { result, rerender } = await renderDebounced("");

		await rerender({ value: "g" });
		await advanceTime(DELAY_MS - ONE_MILLISECOND);
		await rerender({ value: "gu" });
		await advanceTime(DELAY_MS - ONE_MILLISECOND);
		expect(result.current).toBe("");

		await advanceTime(ONE_MILLISECOND);
		expect(result.current).toBe("gu");
	});

	it("delivers nothing after the component is gone", async () => {
		const { result, rerender, unmount } = await renderDebounced("");
		await rerender({ value: "guerra" });

		await unmount();
		await advanceTime(DELAY_MS);

		expect(result.current).toBe("");
		expect(jest.getTimerCount()).toBe(0);
	});
});
