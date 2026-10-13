import { fetchAllPages } from "./pagination";

const NEXT_PAGE_URL = "http://192.168.0.10:8000/api/v1/items/?page=2";

type Page = {
	next?: string | null;
	results: string[];
};

function pagesBackend(pages: Page[]) {
	return jest.fn(async (pageNumber: number) => pages[pageNumber - 1]);
}

describe("fetchAllPages", () => {
	it("returns the items of a single page and stops", async () => {
		const fetchPage = pagesBackend([{ next: null, results: ["a", "b"] }]);

		await expect(fetchAllPages(fetchPage)).resolves.toEqual(["a", "b"]);
		expect(fetchPage).toHaveBeenCalledTimes(1);
		expect(fetchPage).toHaveBeenCalledWith(1);
	});

	it("follows next until the last page, keeping the order of arrival", async () => {
		const fetchPage = pagesBackend([
			{ next: NEXT_PAGE_URL, results: ["a", "b"] },
			{ next: NEXT_PAGE_URL, results: ["c"] },
			{ next: null, results: ["d"] },
		]);

		await expect(fetchAllPages(fetchPage)).resolves.toEqual([
			"a",
			"b",
			"c",
			"d",
		]);
		expect(fetchPage.mock.calls).toEqual([[1], [2], [3]]);
	});

	it("returns an empty list when there is nothing", async () => {
		const fetchPage = pagesBackend([{ next: null, results: [] }]);

		await expect(fetchAllPages(fetchPage)).resolves.toEqual([]);
	});

	it("treats a page without next as the last one", async () => {
		const fetchPage = pagesBackend([{ results: ["a"] }]);

		await expect(fetchAllPages(fetchPage)).resolves.toEqual(["a"]);
		expect(fetchPage).toHaveBeenCalledTimes(1);
	});

	it("stops on an empty page even if it points to a next one", async () => {
		const fetchPage = pagesBackend([
			{ next: NEXT_PAGE_URL, results: ["a"] },
			{ next: NEXT_PAGE_URL, results: [] },
		]);

		await expect(fetchAllPages(fetchPage)).resolves.toEqual(["a"]);
		expect(fetchPage).toHaveBeenCalledTimes(2);
	});

	it("rejects with the error of the page that failed, without asking for more", async () => {
		const failure = new Error("page 2 failed");
		const fetchPage = jest.fn(async (pageNumber: number): Promise<Page> => {
			if (pageNumber === 2) {
				throw failure;
			}
			return { next: NEXT_PAGE_URL, results: ["a"] };
		});

		await expect(fetchAllPages(fetchPage)).rejects.toBe(failure);
		expect(fetchPage).toHaveBeenCalledTimes(2);
	});
});
