import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";

import {
	FAILED_FALLBACK_MESSAGE,
	FAILED_WITHOUT_RETRY_FALLBACK_MESSAGE,
	GENERATING_MESSAGE,
	LessonPlanGenerationStatus,
	TAKING_TOO_LONG_MESSAGE,
} from "./lesson-plan-generation-status";

const ERROR_MESSAGE = "O modelo não respondeu a tempo.";

type StatusProps = Partial<Parameters<typeof LessonPlanGenerationStatus>[0]>;

function renderStatus(props: StatusProps = {}) {
	return render(
		<LessonPlanGenerationStatus
			status="PENDING"
			errorMessage=""
			isTakingTooLong={false}
			onReload={jest.fn()}
			isReloading={false}
			onRetry={jest.fn()}
			isRetrying={false}
			{...props}
		/>,
	);
}

describe("LessonPlanGenerationStatus", () => {
	const originalPlatform = Platform.OS;
	let announce: jest.SpyInstance;

	beforeEach(() => {
		announce = jest
			.spyOn(AccessibilityInfo, "announceForAccessibility")
			.mockImplementation(() => {});
	});

	afterEach(() => {
		Platform.OS = originalPlatform;
		announce.mockRestore();
	});

	describe("generating", () => {
		it.each(["PENDING", "PROCESSING"] as const)(
			"says that IARA is preparing a %s plan, with no button",
			async (status) => {
				await renderStatus({ status });

				expect(screen.getByText(GENERATING_MESSAGE)).toBeOnTheScreen();
				expect(screen.queryByRole("button")).toBeNull();
				expect(screen.queryByText(TAKING_TOO_LONG_MESSAGE)).toBeNull();
			},
		);

		it("announces the message as a live region", async () => {
			await renderStatus();

			expect(screen.getByText(GENERATING_MESSAGE)).toHaveProp(
				"accessibilityLiveRegion",
				"polite",
			);
		});
	});

	describe("taking too long", () => {
		it("changes the message and offers the manual reload", async () => {
			await renderStatus({ isTakingTooLong: true });

			expect(screen.getByText(TAKING_TOO_LONG_MESSAGE)).toBeOnTheScreen();
			expect(screen.queryByText(GENERATING_MESSAGE)).toBeNull();
			expect(screen.getByRole("button", { name: "Atualizar" })).toBeEnabled();
		});

		it("reloads when Atualizar is pressed", async () => {
			const onReload = jest.fn();
			await renderStatus({ isTakingTooLong: true, onReload });

			await fireEvent.press(screen.getByRole("button", { name: "Atualizar" }));

			expect(onReload).toHaveBeenCalledTimes(1);
		});

		it("shows progress and ignores the press while reloading", async () => {
			const onReload = jest.fn();
			await renderStatus({
				isTakingTooLong: true,
				isReloading: true,
				onReload,
			});
			const button = screen.getByRole("button", {
				name: "Atualizar",
				busy: true,
			});

			await fireEvent.press(button);

			expect(button).toBeDisabled();
			expect(onReload).not.toHaveBeenCalled();
		});

		it("announces the new message on iOS, which has no live region", async () => {
			Platform.OS = "ios";

			await renderStatus({ isTakingTooLong: true });

			expect(announce).toHaveBeenCalledWith(TAKING_TOO_LONG_MESSAGE);
		});
	});

	describe("failed", () => {
		it("shows the error message of the plan as an alert, with the retry button", async () => {
			await renderStatus({ status: "FAILED", errorMessage: ERROR_MESSAGE });

			expect(screen.getByRole("alert")).toHaveTextContent(ERROR_MESSAGE);
			expect(
				screen.getByRole("button", { name: "Tentar novamente" }),
			).toBeEnabled();
			expect(screen.queryByText(GENERATING_MESSAGE)).toBeNull();
		});

		it("still explains the failure when the plan comes without an error message", async () => {
			await renderStatus({ status: "FAILED", errorMessage: "" });

			expect(screen.getByRole("alert")).toHaveTextContent(
				FAILED_FALLBACK_MESSAGE,
			);
			expect(
				screen.getByRole("button", { name: "Tentar novamente" }),
			).toBeOnTheScreen();
		});

		it("retries when Tentar novamente is pressed", async () => {
			const onRetry = jest.fn();
			await renderStatus({
				status: "FAILED",
				errorMessage: ERROR_MESSAGE,
				onRetry,
			});

			await fireEvent.press(
				screen.getByRole("button", { name: "Tentar novamente" }),
			);

			expect(onRetry).toHaveBeenCalledTimes(1);
		});

		it("keeps Tentar novamente disabled, without retrying, when retrying is not possible", async () => {
			const onRetry = jest.fn();
			await renderStatus({
				status: "FAILED",
				errorMessage: ERROR_MESSAGE,
				isRetryDisabled: true,
				onRetry,
			});
			const button = screen.getByRole("button", { name: "Tentar novamente" });

			await fireEvent.press(button);

			expect(button).toBeDisabled();
			expect(onRetry).not.toHaveBeenCalled();
		});

		it("shows progress and ignores the press while retrying", async () => {
			const onRetry = jest.fn();
			await renderStatus({
				status: "FAILED",
				errorMessage: ERROR_MESSAGE,
				isRetrying: true,
				onRetry,
			});
			const button = screen.getByRole("button", {
				name: "Tentar novamente",
				busy: true,
			});

			await fireEvent.press(button);

			expect(button).toBeDisabled();
			expect(onRetry).not.toHaveBeenCalled();
		});

		it("shows only the error of the plan when no new attempt can fix it", async () => {
			await renderStatus({
				status: "FAILED",
				errorMessage: ERROR_MESSAGE,
				canRetry: false,
			});

			expect(screen.getByRole("alert")).toHaveTextContent(ERROR_MESSAGE);
			expect(screen.queryByRole("button")).toBeNull();
		});

		it("does not ask to try again when no new attempt can fix it and the plan has no error message", async () => {
			await renderStatus({
				status: "FAILED",
				errorMessage: "",
				canRetry: false,
			});

			expect(screen.getByRole("alert")).toHaveTextContent(
				FAILED_WITHOUT_RETRY_FALLBACK_MESSAGE,
			);
			expect(screen.queryByText(/Tente novamente/)).toBeNull();
		});

		it("is a failure even if the wait had already been given up", async () => {
			await renderStatus({
				status: "FAILED",
				errorMessage: ERROR_MESSAGE,
				isTakingTooLong: true,
			});

			expect(screen.getByRole("alert")).toHaveTextContent(ERROR_MESSAGE);
			expect(screen.queryByRole("button", { name: "Atualizar" })).toBeNull();
		});
	});
});
