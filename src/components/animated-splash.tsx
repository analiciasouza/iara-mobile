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
	useAnimatedStyle,
	useSharedValue,
	withDelay,
	withSequence,
	withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

// O PDF mostra 9 quadros da estrela, sempre em pé: só as cores das pontas trocam de lugar. Como a
// estrela tem simetria de 180°, os quadros saem de duas imagens (A e B), cada uma também girada
// 180°, na ordem A, B, A180, B180, A, ... O último quadro fica um intervalo na tela antes do logotipo.
const STAR_FRAME_COUNT = 9;
const STAR_FRAME_MS = 115;
const STAR_FLIPBOOK_MS = STAR_FRAME_COUNT * STAR_FRAME_MS;
const LOGO_REVEAL_MS = 250;
const LOGO_HOLD_MS = 350;
// Sem movimento não há troca de quadros: o logotipo completo aparece de uma vez e fica um instante.
const REDUCED_MOTION_LOGO_HOLD_MS = 600;
const SPLASH_EXIT_MS = 300;

/** Tempo da sequência completa, do primeiro quadro ao fim da saída. */
export const SPLASH_DURATION_MS =
	STAR_FLIPBOOK_MS + LOGO_REVEAL_MS + LOGO_HOLD_MS + SPLASH_EXIT_MS;
/** Tempo da sequência com "reduzir movimento" ligado. */
export const REDUCED_MOTION_SPLASH_DURATION_MS =
	REDUCED_MOTION_LOGO_HOLD_MS + SPLASH_EXIT_MS;

const HIDDEN = 0;
const VISIBLE = 1;
const FIRST_FRAME = 0;
// Cada par de quadros (A e B) repete o anterior girado 180°.
const FRAMES_PER_TURN = 2;
const UPRIGHT_DEGREES = 0;
const HALF_TURN_DEGREES = 180;
// A troca de quadro é instantânea, como num flipbook.
const FRAME_SWAP = { duration: 0 };
const SPLASH_LABEL = "IARA";

// `require` com caminho relativo pelo mesmo motivo do `auth-screen.tsx`: o projeto não declara o
// tipo de módulo `.png` e o Jest só mapeia `@/` para `src/`.
const STAR_FRAME_A: ImageSourcePropType = require("../../assets/images/splash.png");
const STAR_FRAME_B: ImageSourcePropType = require("../../assets/images/splash_2.png");
const LOGO: ImageSourcePropType = require("../../assets/images/iara-logo.png");

/**
 * Lê o ajuste "reduzir movimento" do sistema; `null` enquanto a resposta não chega. Se a leitura
 * falhar, vale como ligado: é melhor deixar de animar para quem não pediu do que animar para quem
 * pediu que não animasse.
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
 * troca as cores das pontas quadro a quadro e dá lugar ao logotipo completo; então a camada some e revela o app,
 * já montado por baixo. Com "reduzir movimento", mostra só o logotipo completo por um instante.
 */
export function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
	const isReduceMotionEnabled = useIsReduceMotionEnabled();
	const starFrame = useSharedValue(FIRST_FRAME);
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

		const frameSwaps = Array.from(
			{ length: STAR_FRAME_COUNT - 1 },
			(_, index) => withDelay(STAR_FRAME_MS, withTiming(index + 1, FRAME_SWAP)),
		);
		starFrame.value = withSequence(...frameSwaps);
		starOpacity.value = withDelay(
			STAR_FLIPBOOK_MS,
			withTiming(HIDDEN, { duration: LOGO_REVEAL_MS }),
		);
		logoOpacity.value = withDelay(
			STAR_FLIPBOOK_MS,
			withTiming(VISIBLE, { duration: LOGO_REVEAL_MS }),
		);
		splashOpacity.value = withDelay(
			STAR_FLIPBOOK_MS + LOGO_REVEAL_MS + LOGO_HOLD_MS,
			withTiming(HIDDEN, { duration: SPLASH_EXIT_MS }, finishWhenDone),
		);
	}, [
		isReduceMotionEnabled,
		onFinish,
		starFrame,
		starOpacity,
		logoOpacity,
		splashOpacity,
	]);

	const splashStyle = useAnimatedStyle(() => ({
		opacity: splashOpacity.value,
	}));
	const starStyle = useAnimatedStyle(() => {
		const isHalfTurned =
			Math.floor(starFrame.value / FRAMES_PER_TURN) % 2 === 1;
		return {
			opacity: starOpacity.value,
			transform: [
				{ rotate: `${isHalfTurned ? HALF_TURN_DEGREES : UPRIGHT_DEGREES}deg` },
			],
		};
	});
	const isFrameA = (frame: number) => {
		"worklet";
		return frame % FRAMES_PER_TURN === 0;
	};
	const starFrameAStyle = useAnimatedStyle(() => ({
		opacity: isFrameA(starFrame.value) ? VISIBLE : HIDDEN,
	}));
	const starFrameBStyle = useAnimatedStyle(() => ({
		opacity: isFrameA(starFrame.value) ? HIDDEN : VISIBLE,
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
					{/* Os dois quadros ficam montados e só a opacidade alterna: trocar o `source` faria a
					    estrela piscar enquanto a imagem nova carrega. Ambos ocupam a caixa da estrela da
					    splash nativa, centralizados, para o quadro B (mais baixo) não dar salto. */}
					<Animated.View style={starStyle}>
						<Animated.View style={starFrameAStyle}>
							<Image
								source={STAR_FRAME_A}
								resizeMode="contain"
								className="h-splash-star-height w-splash-star-width"
							/>
						</Animated.View>
						<Animated.View style={[StyleSheet.absoluteFill, starFrameBStyle]}>
							<Image
								source={STAR_FRAME_B}
								resizeMode="contain"
								className="h-splash-star-height w-splash-star-width"
							/>
						</Animated.View>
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
