import { render, screen } from "@testing-library/react-native";

import { Colors, Sizes } from "@/constants/theme";

import { AVATAR_TEST_ID, Avatar } from "./avatar";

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
});
