import { useRouter } from "expo-router";
import { useEffect } from "react";

import { shouldOfferRemindersPrompt } from "@/push/reminders-prompt";

/** Abre "Ativar lembretes" uma vez por montagem do Início, quando a regra de `TODO.md` 2.11 pede. */
export function useRemindersPrompt(): void {
	const router = useRouter();

	useEffect(() => {
		let isMounted = true;
		shouldOfferRemindersPrompt().then((shouldOffer) => {
			if (isMounted && shouldOffer) {
				router.push("/enable-reminders");
			}
		});
		return () => {
			isMounted = false;
		};
	}, [router]);
}
