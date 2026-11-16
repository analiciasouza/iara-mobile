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
import { READING } from "@/test-support/activity-fixtures";
import { installFakeApi } from "@/test-support/fake-api";
import {
	freezeDateAt,
	HISTORY,
	PHILOSOPHY,
	SOCIOLOGY,
	weekWindow,
} from "@/test-support/lesson-fixtures";
import { COLD_WAR, ETHICS } from "@/test-support/lesson-plan-fixtures";

// Arquivo à parte de `schedule.test.tsx` de propósito: o persister é único no módulo e grava no
// máximo uma vez por intervalo, contado pelo `Date.now()`. Com a data parada pelos testes de aula,
// só a primeira gravação do arquivo acontece; aqui ela é a deste teste.

const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };

describe("schedule screen opened from the persisted cache", () => {
	afterEach(async () => {
		await cleanup();
		await queryClient.cancelQueries();
		queryClient.clear();
		await act(async () => onlineManager.setOnline(true));
		await clearTokenPair();
		await AsyncStorage.clear();
		jest.useRealTimers();
	});

	it("shows the week saved on the device, without connection and without calling the API", async () => {
		freezeDateAt();
		installFakeApi();
		await saveTokenPair(TOKEN_PAIR);
		// O que uma visita anterior, com rede, deixou gravado no aparelho.
		queryClient.setQueryData(queryKeys.lessonsInWindow(weekWindow()), [
			PHILOSOPHY,
			HISTORY,
			SOCIOLOGY,
		]);
		queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR, ETHICS]);
		queryClient.setQueryData(queryKeys.activitiesList("all"), [READING]);
		await persistQueryClientSave({ queryClient, ...queryPersistOptions });
		// O app foi fechado: nada sobra na memória, só no aparelho.
		queryClient.clear();
		onlineManager.setOnline(false);

		await renderRouter("./src/app", { initialUrl: "/schedule" });

		expect(await screen.findByTestId("schedule-list")).toBeOnTheScreen();
		expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
		expect(
			screen.getByText(
				"Você possui o total de 3 aulas programadas para essa semana",
			),
		).toBeOnTheScreen();
		expect(
			screen.getByRole("link", { name: /^Filosofia, .*Hoje, 14 de setembro/ }),
		).toBeOnTheScreen();
		expect(
			screen.getByRole("link", {
				name: /^Sociologia, .*Amanhã, 15 de setembro/,
			}),
		).toBeOnTheScreen();
		expect(
			screen.getByRole("link", { name: /^Leitura Cap\. 4, .*Hoje, 10:00/ }),
		).toBeOnTheScreen();
		expect(globalThis.fetch).not.toHaveBeenCalled();
	});
});
