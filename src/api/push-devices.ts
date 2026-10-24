import { apiRequest } from "./client";
import type { components } from "./types.gen";

export type PushDeviceRegistration = components["schemas"]["PushDeviceCreate"];

export type PushDevicePlatform = components["schemas"]["PlatformEnum"];

/**
 * Registra o aparelho para receber push. O backend deduplica pelo token, então registrar de novo
 * o mesmo aparelho é seguro.
 */
export function registerPushDevice(
	registration: PushDeviceRegistration,
): Promise<PushDeviceRegistration> {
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
