import { fireEvent, render, screen } from "@testing-library/react-native";
import Info from "lucide-react-native/icons/info";

import { Colors, Sizes, TextStyles } from "@/constants/theme";

import { TextLink, TextLinkAffordance } from "./text-link";

const LABEL = "Esqueci minha senha";

type HostElement = ReturnType<typeof screen.getByRole>;

function classesOf(element: HostElement) {
	return String(element.props.className).split(" ");
}

// Sem ícone, o único filho do controle é o texto.
function childrenOf(element: HostElement) {
	return element.children;
}

describe("TextLink", () => {
	it("is a link named by its label", async () => {
		await render(<TextLink label={LABEL} onPress={jest.fn()} />);

		expect(screen.getByRole("link", { name: LABEL })).toBeOnTheScreen();
		expect(screen.getByText(LABEL)).toBeOnTheScreen();
	});

	it("can be read with a longer name than the text it shows", async () => {
		await render(
			<TextLink
				label="Leia Mais"
				accessibilityLabel="Leia Mais: Respire"
				onPress={jest.fn()}
			/>,
		);

		expect(
			screen.getByRole("link", { name: "Leia Mais: Respire" }),
		).toBeOnTheScreen();
		expect(screen.getByText("Leia Mais")).toBeOnTheScreen();
	});

	it("can be a button, for an action that stays on the screen", async () => {
		await render(
			<TextLink label="Cancelar" role="button" onPress={jest.fn()} />,
		);

		expect(screen.getByRole("button", { name: "Cancelar" })).toBeOnTheScreen();
		expect(screen.queryByRole("link")).not.toBeOnTheScreen();
	});

	it("calls onPress when pressed", async () => {
		const onPress = jest.fn();
		await render(<TextLink label={LABEL} onPress={onPress} />);

		await fireEvent.press(screen.getByRole("link", { name: LABEL }));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("ignores the press and says it is disabled while disabled", async () => {
		const onPress = jest.fn();
		await render(<TextLink label={LABEL} disabled onPress={onPress} />);
		const link = screen.getByRole("link", { name: LABEL });

		await fireEvent.press(link);

		expect(onPress).not.toHaveBeenCalled();
		expect(link).toBeDisabled();
	});

	it("is enabled by default", async () => {
		await render(<TextLink label={LABEL} onPress={jest.fn()} />);

		expect(screen.getByRole("link", { name: LABEL })).toBeEnabled();
	});

	it("keeps the minimum touch height even with small text", async () => {
		await render(<TextLink label={LABEL} onPress={jest.fn()} />);

		expect(classesOf(screen.getByRole("link"))).toContain("min-h-touch");
		expect(Sizes.touch).toBeGreaterThanOrEqual(44);
	});

	it.each([
		{ tone: "link", labelClass: "text-link" },
		{ tone: "error", labelClass: "text-error" },
		{ tone: "neutral", labelClass: "text-neutral" },
	] as const)("uses the $tone color", async ({ tone, labelClass }) => {
		await render(<TextLink label={LABEL} tone={tone} onPress={jest.fn()} />);

		expect(classesOf(screen.getByText(LABEL))).toContain(labelClass);
	});

	it("uses the link color by default", async () => {
		await render(<TextLink label={LABEL} onPress={jest.fn()} />);

		expect(classesOf(screen.getByText(LABEL))).toContain("text-link");
	});

	it("hugs its text by default and fills the width when centered", async () => {
		const { rerender } = await render(
			<TextLink label={LABEL} onPress={jest.fn()} />,
		);
		expect(classesOf(screen.getByRole("link"))).toContain("self-start");

		await rerender(<TextLink label={LABEL} centered onPress={jest.fn()} />);

		const centeredClasses = classesOf(screen.getByRole("link"));
		expect(centeredClasses).toContain("self-stretch");
		expect(centeredClasses).toContain("justify-center");
		expect(centeredClasses).not.toContain("self-start");
	});

	it("shows no icon unless one is given", async () => {
		await render(<TextLink label={LABEL} onPress={jest.fn()} />);

		expect(childrenOf(screen.getByRole("link"))).toEqual([
			screen.getByText(LABEL),
		]);
	});

	it("shows the icon before the text, in its color and at the height of its line", async () => {
		await render(
			<TextLink label={LABEL} tone="error" icon={Info} onPress={jest.fn()} />,
		);

		const [icon, label] = childrenOf(screen.getByRole("link"));
		expect(label).toBe(screen.getByText(LABEL));
		expect(icon).toHaveProp("stroke", Colors.error);
		expect(icon).toHaveStyle({
			width: TextStyles.label.lineHeight,
			height: TextStyles.label.lineHeight,
		});
	});

	it("draws the icon in the neutral color with the neutral tone", async () => {
		await render(
			<TextLink label={LABEL} tone="neutral" icon={Info} onPress={jest.fn()} />,
		);

		const [icon] = childrenOf(screen.getByRole("link"));
		expect(icon).toHaveProp("stroke", Colors.neutral);
	});

	it("draws the icon in the link color by default", async () => {
		await render(<TextLink label={LABEL} icon={Info} onPress={jest.fn()} />);

		const [icon] = childrenOf(screen.getByRole("link"));
		expect(icon).toHaveProp("stroke", Colors.link);
	});
});

describe("TextLinkAffordance", () => {
	it("looks like the link's text, keeping its height and its width", async () => {
		await render(<TextLinkAffordance label={LABEL} />);
		const label = screen.getByText(LABEL);

		expect(classesOf(label)).toContain("text-link");
		const row = label.parent as HostElement;
		expect(classesOf(row)).toEqual(
			expect.arrayContaining(["min-h-touch", "self-start"]),
		);
	});

	it("is not a control of its own", async () => {
		await render(<TextLinkAffordance label={LABEL} />);

		expect(screen.queryByRole("link")).toBeNull();
		expect(screen.queryByRole("button")).toBeNull();
	});
});
