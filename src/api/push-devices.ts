import { apiRequest } from "./client";
import type { components } from "./types.gen";

export type PushDeviceRegistration = components["schemas"]["PushDeviceCreate"];

export type PushDevice = components["schemas"]["PushDevice"];

export type PushDevicePlatform = components["schemas"]["PlatformEnum"];

/**
 * Registra o aparelho para receber push e devolve o registro, com o `id` que o logout usa para
 * removê-lo. O backend deduplica pelo token, então registrar de novo o mesmo aparelho é seguro.
 */
export function registerPushDevice(
	registration: PushDeviceRegistration,
): Promise<PushDevice> {
	return apiRequest("post", "/notifications/devices/", {
		body: registration,
	});
}

/** Remove o registro do aparelho, para ele deixar de receber o push de quem saiu da conta. */
export async function unregisterPushDevice(id: string): Promise<void> {
	await apiRequest("delete", "/notifications/devices/{id}/", {
		pathParams: { id },
	});
}
