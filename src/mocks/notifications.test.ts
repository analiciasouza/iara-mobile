import { useNotifications } from "./notifications";

describe("useNotifications", () => {
	it("returns the example notifications, each with its own id, title and message", () => {
		const { data } = useNotifications();

		expect(data.length).toBeGreaterThan(0);
		expect(new Set(data.map(({ id }) => id)).size).toBe(data.length);
		for (const notification of data) {
			expect(notification.title).not.toBe("");
			expect(notification.message).not.toBe("");
		}
	});
});
