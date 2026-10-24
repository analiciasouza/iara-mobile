import { fireEvent, render, screen } from "@testing-library/react-native";

import { Colors, Sizes } from "@/constants/theme";

import { AVATAR_TEST_ID, Avatar } from "./avatar";

const PHOTO_URL = "http://192.168.0.10:8000/media/users/ana.jpg";
const OTHER_PHOTO_URL = "http://192.168.0.10:8000/media/users/ana-2.jpg";
const IMAGE_TEST_ID = "expo-image";

function photo() {
	return screen.queryByTestId(IMAGE_TEST_ID, { includeHiddenElements: true });
}

async function failPhoto() {
	await fireEvent(
		screen.getByTestId(IMAGE_TEST_ID, { includeHiddenElements: true }),
		"error",
		{ error: "404" },
	);
}

function avatar() {
	return screen.getByTestId(AVATAR_TEST_ID, { includeHiddenElements: true });
}

describe("Avatar", () => {
	it("shows the initials it receives inside the circle", async () => {
		await render(<Avatar initials="AB" />);

		expect(avatar()).toHaveTextContent("AB");
	});

	it("stays out of the screen reader, which already reads the name beside it", async () => {
		await render(<Avatar initials="AB" />);

		expect(screen.queryByText("AB")).toBeNull();
		expect(screen.queryByTestId(AVATAR_TEST_ID)).toBeNull();
	});

	it("shows a person icon instead of empty initials", async () => {
		await render(<Avatar initials="" />);

		const [icon] = avatar().children;

		expect(avatar()).toHaveTextContent("");
		expect(icon).toHaveProp("stroke", Colors["primary-dark"]);
		expect(icon).toHaveStyle({ width: Sizes.icon, height: Sizes.icon });
	});

	it("shows the photo instead of the initials when there is one", async () => {
		await render(<Avatar initials="AB" photoUrl={PHOTO_URL} />);

		expect(photo()).toHaveProp("source", PHOTO_URL);
		expect(photo()).toHaveProp("contentFit", "cover");
		expect(avatar()).not.toHaveTextContent("AB");
	});

	it("keeps the photo out of the screen reader too", async () => {
		await render(<Avatar initials="AB" photoUrl={PHOTO_URL} />);

		expect(
			screen.queryByTestId(IMAGE_TEST_ID, { includeHiddenElements: false }),
		).toBeNull();
	});

	it("shows the initials when the photo is null", async () => {
		await render(<Avatar initials="AB" photoUrl={null} />);

		expect(photo()).toBeNull();
		expect(avatar()).toHaveTextContent("AB");
	});

	it("falls back to the initials when the photo fails to load", async () => {
		await render(<Avatar initials="AB" photoUrl={PHOTO_URL} />);

		await failPhoto();

		expect(photo()).toBeNull();
		expect(avatar()).toHaveTextContent("AB");
	});

	it("tries a new photo after the previous one failed", async () => {
		await render(<Avatar initials="AB" photoUrl={PHOTO_URL} />);
		await failPhoto();

		await screen.rerender(<Avatar initials="AB" photoUrl={OTHER_PHOTO_URL} />);

		expect(photo()).toHaveProp("source", OTHER_PHOTO_URL);
	});
});
