import type { ConfigContext } from "expo/config";

// O google-services.json fica fora do git, e o EAS Build só envia o que o git rastreia.
// No build, ele chega como variável de ambiente do tipo arquivo (GOOGLE_SERVICES_JSON);
// localmente, vale o arquivo na raiz.
const LOCAL_GOOGLE_SERVICES_FILE = "./google-services.json";

export default ({ config }: ConfigContext) => ({
	...config,
	android: {
		...config.android,
		googleServicesFile:
			process.env.GOOGLE_SERVICES_JSON ?? LOCAL_GOOGLE_SERVICES_FILE,
	},
});
