import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { View } from "react-native";
import { z } from "zod";

import { useCurrentUser, useUpdateCurrentUser } from "@/api/auth";
import { CurvedHeader } from "@/components/curved-header";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { OfflineNotice } from "@/components/ui/offline-notice";
import { TextField } from "@/components/ui/text-field";
import { useCanWrite } from "@/hooks/use-can-write";
import { useGoBack } from "@/hooks/use-go-back";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { formApiErrors } from "@/lib/form-api-errors";
import { SETTINGS_NOTICE_PARAM } from "@/lib/settings-notice";

const SCREEN_TITLE = "Alterar Meus Dados";
const SETTINGS_ROUTE = "/profile/settings";

const detailsSchema = z.object({
	name: z.string().trim().min(1, "Informe seu nome"),
});

type DetailsForm = z.infer<typeof detailsSchema>;

const API_FIELDS = ["name"] as const;

type NameFormProps = {
	initialName: string;
};

function NameForm({ initialName }: NameFormProps) {
	const router = useRouter();
	// Sem rede o envio fica desabilitado, e o que foi digitado continua no campo.
	const canWrite = useCanWrite();
	const updateUser = useUpdateCurrentUser();
	const [formError, setFormError] = useState<string | null>(null);
	const { control, handleSubmit, setError } = useForm<DetailsForm>({
		resolver: zodResolver(detailsSchema),
		defaultValues: { name: initialName },
	});

	const showFailure = (error: unknown) => {
		const { fieldErrors, formMessage } = formApiErrors(error, API_FIELDS);
		if (fieldErrors.name) {
			setError("name", { message: fieldErrors.name });
		}
		setFormError(formMessage);
	};

	const submit = handleSubmit(({ name }) => {
		setFormError(null);
		updateUser.mutate(
			{ name },
			{
				onSuccess: () =>
					router.dismissTo({
						pathname: SETTINGS_ROUTE,
						params: { [SETTINGS_NOTICE_PARAM]: "details-updated" },
					}),
				onError: showFailure,
			},
		);
	});

	return (
		<View className="gap-four">
			{canWrite ? null : <OfflineNotice />}
			<Controller
				control={control}
				name="name"
				render={({ field, fieldState }) => (
					<TextField
						label="Nome"
						autoCapitalize="words"
						autoComplete="name"
						textContentType="name"
						returnKeyType="send"
						value={field.value}
						onChangeText={field.onChange}
						onBlur={field.onBlur}
						onSubmitEditing={() => submit()}
						error={fieldState.error?.message}
					/>
				)}
			/>
			{formError ? <FormAlert message={formError} /> : null}
			<Button
				label="Salvar alterações"
				loading={updateUser.isPending}
				disabled={!canWrite}
				onPress={submit}
			/>
		</View>
	);
}

// TODO: o design não desenhou esta tela (decisão da usuária em 24 de outubro de 2026 de criá-la
// só com o nome). A troca da foto, que o backend já aceita, ficou para depois: exige escolher a
// imagem no aparelho, e o app não tem essa dependência.
export default function EditDetailsScreen() {
	const goBack = useGoBack(SETTINGS_ROUTE);
	const userQuery = useCurrentUser();
	const state = useQueryScreenState([userQuery]);

	return (
		<Screen header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}>
			<View className="py-four">
				<QueryStateView
					state={state}
					loadingLabel="Carregando seus dados"
					// O formulário já avisa quando está sem conexão, e o aviso não se repete.
					showOfflineNotice={false}
				>
					{userQuery.data ? (
						<NameForm initialName={userQuery.data.name} />
					) : null}
				</QueryStateView>
			</View>
		</Screen>
	);
}
