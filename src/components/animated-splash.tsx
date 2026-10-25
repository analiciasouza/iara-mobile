import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
	AccessibilityInfo,
	Image,
	type ImageSourcePropType,
	StyleSheet,
	View,
} from "react-native";
import Animated, {
	Easing,
	useAnimatedStyle,
	useSharedValue,
	withDelay,
	withSequence,
	withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

// O PDF mostra a estrela em 9 quadros, cada um 90° adiante do anterior: são 8 passos até o último.
const STAR_TURN_COUNT = 8;
const STAR_TURN_DEGREES = 90;
const STAR_TURN_MS = 130;
const STAR_SPIN_MS = STAR_TURN_COUNT * STAR_TURN_MS;
const LOGO_REVEAL_MS = 250;
const LOGO_HOLD_MS = 350;
// Sem movimento não há giro: o logotipo completo aparece de uma vez e fica um instante na tela.
const REDUCED_MOTION_LOGO_HOLD_MS = 600;
const SPLASH_EXIT_MS = 300;

/** Tempo da sequência completa, do primeiro giro ao fim da saída. */
export const SPLASH_DURATION_MS =
	STAR_SPIN_MS + LOGO_REVEAL_MS + LOGO_HOLD_MS + SPLASH_EXIT_MS;
/** Tempo da sequência com "reduzir movimento" ligado. */
export const REDUCED_MOTION_SPLASH_DURATION_MS =
	REDUCED_MOTION_LOGO_HOLD_MS + SPLASH_EXIT_MS;

const HIDDEN = 0;
const VISIBLE = 1;
const TURN_EASING = Easing.out(Easing.cubic);
const SPLASH_LABEL = "IARA";

// `require` com caminho relativo pelo mesmo motivo do `auth-screen.tsx`: o projeto não declara o
// tipo de módulo `.png` e o Jest só mapeia `@/` para `src/`.
const STAR: ImageSourcePropType = require("../../assets/images/splash.png");
const LOGO: ImageSourcePropType = require("../../assets/images/iara-logo.png");

/**
 * Lê o ajuste "reduzir movimento" do sistema; `null` enquanto a resposta não chega. Se a leitura
 * falhar, vale como ligado: é melhor deixar de girar para quem não pediu do que girar para quem
 * pediu que não girasse.
 */
function useIsReduceMotionEnabled() {
	const [isEnabled, setIsEnabled] = useState<boolean | null>(null);

	useEffect(() => {
		let isMounted = true;
		AccessibilityInfo.isReduceMotionEnabled()
			.catch(() => true)
			.then((enabled) => {
				if (isMounted) {
					setIsEnabled(enabled);
				}
			});
		return () => {
			isMounted = false;
		};
	}, []);

	return isEnabled;
}

type AnimatedSplashProps = {
	onFinish: () => void;
};

/**
 * Splash animado que sucede a splash nativa: a estrela começa no mesmo tamanho e posição dela,
 * gira em passos de 90° e dá lugar ao logotipo completo; então a camada some e revela o app,
 * já montado por baixo. Com "reduzir movimento", mostra só o logotipo completo por um instante.
 */
export function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
	const isReduceMotionEnabled = useIsReduceMotionEnabled();
	const starRotation = useSharedValue(0);
	const starOpacity = useSharedValue(VISIBLE);
	const logoOpacity = useSharedValue(HIDDEN);
	const splashOpacity = useSharedValue(VISIBLE);

	useEffect(() => {
		// Até o ajuste ser lido, a estrela fica parada, igual à splash nativa que acabou de sair.
		if (isReduceMotionEnabled === null) {
			return;
		}

		const finishWhenDone = (finished?: boolean) => {
			"worklet";
			if (finished) {
				scheduleOnRN(onFinish);
			}
		};

		if (isReduceMotionEnabled) {
			starOpacity.value = HIDDEN;
			logoOpacity.value = VISIBLE;
			splashOpacity.value = withDelay(
				REDUCED_MOTION_LOGO_HOLD_MS,
				withTiming(HIDDEN, { duration: SPLASH_EXIT_MS }, finishWhenDone),
			);
			return;
		}

		const turns = Array.from({ length: STAR_TURN_COUNT }, (_, index) =>
			withTiming((index + 1) * STAR_TURN_DEGREES, {
				duration: STAR_TURN_MS,
				easing: TURN_EASING,
			}),
		);
		starRotation.value = withSequence(...turns);
		starOpacity.value = withDelay(
			STAR_SPIN_MS,
			withTiming(HIDDEN, { duration: LOGO_REVEAL_MS }),
		);
		logoOpacity.value = withDelay(
			STAR_SPIN_MS,
			withTiming(VISIBLE, { duration: LOGO_REVEAL_MS }),
		);
		splashOpacity.value = withDelay(
			STAR_SPIN_MS + LOGO_REVEAL_MS + LOGO_HOLD_MS,
			withTiming(HIDDEN, { duration: SPLASH_EXIT_MS }, finishWhenDone),
		);
	}, [
		isReduceMotionEnabled,
		onFinish,
		starRotation,
		starOpacity,
		logoOpacity,
		splashOpacity,
	]);

	const splashStyle = useAnimatedStyle(() => ({
		opacity: splashOpacity.value,
	}));
	const starStyle = useAnimatedStyle(() => ({
		opacity: starOpacity.value,
		transform: [{ rotate: `${starRotation.value}deg` }],
	}));
	const logoStyle = useAnimatedStyle(() => ({ opacity: logoOpacity.value }));

	return (
		// As camadas animadas usam `style` e não `className`: o NativeWind não estiliza componentes
		// do Reanimated. A externa é um elemento só para o leitor de tela, com o nome da marca, e
		// prende o foco enquanto cobre o app (no iOS; no Android, quem esconde o app é o `_layout.tsx`).
		<Animated.View
			accessible
			accessibilityRole="image"
			accessibilityLabel={SPLASH_LABEL}
			accessibilityViewIsModal
			style={[StyleSheet.absoluteFill, splashStyle]}
		>
			<StatusBar style="dark" />
			<View className="flex-1 bg-background">
				<View className="absolute inset-0 items-center justify-center">
					<Animated.View style={starStyle}>
						<Image
							source={STAR}
							className="h-splash-star-height w-splash-star-width"
						/>
					</Animated.View>
				</View>
				<View className="absolute inset-0 items-center justify-center">
					<Animated.View style={logoStyle}>
						<Image source={LOGO} className="h-logo-height w-logo-width" />
					</Animated.View>
				</View>
			</View>
		</Animated.View>
	);
}
