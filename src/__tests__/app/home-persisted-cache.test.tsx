import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager } from "@tanstack/react-query";
import { persistQueryClientSave } from "@tanstack/react-query-persist-client";
import {
	act,
	cleanup,
	renderRouter,
	screen,
} from "expo-router/testing-library";

import { queryKeys } from "@/api/query-keys";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { queryClient, queryPersistOptions } from "@/lib/query-client";
import {
	EXERCISES,
	PARENTS_MEETING,
	READING,
} from "@/test-support/activity-fixtures";
import { installFakeApi } from "@/test-support/fake-api";
import {
	CANCELED_BIOLOGY,
	dayWindow,
	freezeDateAt,
	HISTORY,
	instantAt,
	PHILOSOPHY,
} from "@/test-support/lesson-fixtures";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	ETHICS,
	lessonPlansPage,
} from "@/test-support/lesson-plan-fixtures";
import { BREATHE, MENTAL_HEALTH } from "@/test-support/wellbeing-fixtures";

// Arquivo à parte de `home.test.tsx` de propósito: o persister é único no módulo e grava no
// máximo uma vez por intervalo, contado pelo `Date.now()`. Com a data parada pelos testes do
// Início, só a primeira gravação do arquivo acontece; aqui ela é a deste teste.

const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: "ana.souza@escola.br",
	name: "Ana Lúcia Souza",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const PLANS = [
	{ ...BRAZIL_EMPIRE, created_at: instantAt(0, 8) },
	COLD_WAR,
	ETHICS,
];

describe("home screen opened from the persisted cache", () => {
	afterEach(async () => {
		await cleanup();
		await queryClient.cancelQueries();
		queryClient.clear();
		await act(async () => onlineManager.setOnline(true));
		await clearTokenPair();
		await AsyncStorage.clear();
		jest.useRealTimers();
	});

	it("shows every block saved on the device, without connection and without calling the API", async () => {
		freezeDateAt();
		installFakeApi();
		await saveTokenPair(TOKEN_PAIR);
		// O que uma visita anterior, com rede, deixou gravado no aparelho.
		queryClient.setQueryData(queryKeys.me, TEACHER);
		queryClient.setQueryData(queryKeys.lessonPlansAll, PLANS);
		queryClient.setQueryData(queryKeys.lessonPlansList, {
			pages: [lessonPlansPage(PLANS)],
			pageParams: [1],
		});
		queryClient.setQueryData(queryKeys.lessonsInWindow(dayWindow()), [
			PHILOSOPHY,
			HISTORY,
			CANCELED_BIOLOGY,
		]);
		queryClient.setQueryData(queryKeys.activitiesList("all"), [
			READING,
			EXERCISES,
			PARENTS_MEETING,
		]);
		queryClient.setQueryData(queryKeys.wellbeingCategories, [MENTAL_HEALTH]);
		queryClient.setQueryData(queryKeys.wellbeingModules, [BREATHE]);
		await persistQueryClientSave({ queryClient, ...queryPersistOptions });
		// O app foi fechado: nada sobra na memória, só no aparelho.
		queryClient.clear();
		onlineManager.setOnline(false);

		const router = renderRouter("./src/app", { initialUrl: "/" });
		await router;

		expect(
			await screen.findByRole("header", { name: "Olá, Ana!" }),
		).toBeOnTheScreen();
		expect(await screen.findByLabelText("1 Planos")).toBeOnTheScreen();
		expect(screen.getByLabelText("2 Aulas")).toBeOnTheScreen();
		expect(screen.getByLabelText("2 Atividades")).toBeOnTheScreen();
		expect(
			screen.getByRole("link", { name: new RegExp(`^${COLD_WAR.title},`) }),
		).toBeOnTheScreen();
		expect(
			screen.getByRole("link", { name: "Leia Mais: Respire" }),
		).toBeOnTheScreen();
		expect(screen.getAllByLabelText(OFFLINE_NOTICE_MESSAGE)).toHaveLength(1);
		expect(globalThis.fetch).not.toHaveBeenCalled();
	});
});
