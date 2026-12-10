import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { UNAVAILABLE_IMAGE_LABEL, WellbeingCover } from "./wellbeing-cover";

const IMAGE_URL = "http://192.168.0.10:8000/media/wellbeing/respire.jpg";
const OTHER_IMAGE_URL = "http://192.168.0.10:8000/media/wellbeing/postura.jpg";
const IMAGE_TEST_ID = "expo-image";

type HostElement = ReturnType<typeof screen.getByTestId>;

function classesOf(element: HostElement | null) {
	return String(element?.props.className).split(" ");
}

function image() {
	return screen.getByTestId(IMAGE_TEST_ID, { includeHiddenElements: true });
}

async function failImage() {
	await fireEvent(image(), "error", { error: "404" });
}

describe("WellbeingCover", () => {
	it("shows the image from the URL the API returned, untouched", async () => {
		await render(<WellbeingCover imageUrl={IMAGE_URL} />);

		expect(image()).toHaveProp("source", IMAGE_URL);
		expect(image()).toHaveProp("contentFit", "cover");
	});

	it("reads the caption as the name of the image", async () => {
		await render(
			<WellbeingCover imageUrl={IMAGE_URL} description="Mãos em meditação" />,
		);

		expect(
			screen.getByRole("image", { name: "Mãos em meditação" }),
		).toBeOnTheScreen();
	});

	it("keeps an image without caption out of the screen reader", async () => {
		await render(<WellbeingCover imageUrl={IMAGE_URL} />);

		expect(screen.queryByRole("image")).toBeNull();
		expect(image()).toHaveProp("accessible", false);
	});

	it("shows a neutral placeholder, silent to the screen reader, when there is no image", async () => {
		await render(<WellbeingCover imageUrl={null} />);

		expect(screen.queryByTestId(IMAGE_TEST_ID)).toBeNull();
		expect(screen.queryByRole("image")).toBeNull();
		expect(screen.queryByLabelText(UNAVAILABLE_IMAGE_LABEL)).toBeNull();
	});

	it("replaces an image that fails to load by a placeholder that says so", async () => {
		await render(
			<WellbeingCover imageUrl={IMAGE_URL} description="Mãos em meditação" />,
		);

		await failImage();

		expect(screen.queryByTestId(IMAGE_TEST_ID)).toBeNull();
		expect(
			screen.getByRole("image", { name: UNAVAILABLE_IMAGE_LABEL }),
		).toBeOnTheScreen();
	});

	it("tries again when the screen gives it another image", async () => {
		const { rerender } = await render(<WellbeingCover imageUrl={IMAGE_URL} />);
		await failImage();

		await rerender(<WellbeingCover imageUrl={OTHER_IMAGE_URL} />);

		expect(image()).toHaveProp("source", OTHER_IMAGE_URL);
		expect(screen.queryByLabelText(UNAVAILABLE_IMAGE_LABEL)).toBeNull();
	});

	it.each([
		{ tone: "neutral" as const, backgroundClass: "bg-surface-input" },
		{ tone: "contrast" as const, backgroundClass: "bg-primary-dark" },
	])(
		"draws the $tone placeholder on $backgroundClass",
		async ({ tone, backgroundClass }) => {
			await render(
				<WellbeingCover imageUrl={null} tone={tone}>
					<Text>por cima</Text>
				</WellbeingCover>,
			);

			const frame = screen.getByText("por cima").parent;

			expect(classesOf(frame)).toEqual(
				expect.arrayContaining([
					backgroundClass,
					"rounded-card",
					"aspect-video",
				]),
			);
		},
	);

	it("uses the neutral placeholder by default", async () => {
		await render(
			<WellbeingCover imageUrl={null}>
				<Text>por cima</Text>
			</WellbeingCover>,
		);

		expect(classesOf(screen.getByText("por cima").parent)).toContain(
			"bg-surface-input",
		);
	});

	it("draws its children over the image", async () => {
		await render(
			<WellbeingCover imageUrl={IMAGE_URL}>
				<Text>Respire</Text>
			</WellbeingCover>,
		);

		expect(screen.getByText("Respire")).toBeOnTheScreen();
		expect(image()).toBeOnTheScreen();
	});
});
