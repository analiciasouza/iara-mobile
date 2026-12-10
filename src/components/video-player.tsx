import { useEventListener } from "expo";
import { useFocusEffect } from "expo-router";
import { useVideoPlayer, type VideoPlayerStatus, VideoView } from "expo-video";
import Pause from "lucide-react-native/icons/pause";
import Play from "lucide-react-native/icons/play";
import Volume2 from "lucide-react-native/icons/volume-2";
import VolumeX from "lucide-react-native/icons/volume-x";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { ErrorState } from "@/components/ui/error-state";
import { IconButton } from "@/components/ui/icon-button";
import { Colors, Sizes } from "@/constants/theme";

type VideoPlayerProps = {
	// URL pronta da API (`file` da mídia): o app não monta caminho de arquivo.
	sourceUrl: string;
};

export const VIDEO_ERROR_MESSAGE =
	"Não foi possível carregar o vídeo. Verifique sua conexão e tente novamente.";
export const CENTER_PLAY_TEST_ID = "video-center-play";

const PLAY_LABEL = "Reproduzir vídeo";
const PAUSE_LABEL = "Pausar vídeo";
const MUTE_LABEL = "Desativar som";
const UNMUTE_LABEL = "Ativar som";
const PROGRESS_LABEL = "Progresso do vídeo";
const LOADING_LABEL = "Carregando vídeo";

// Sem este intervalo o player não avisa o tempo atual, e a barra de progresso não anda.
const TIME_UPDATE_INTERVAL_SECONDS = 0.5;
const FULL_PROGRESS_PERCENT = 100;

function progressPercentOf(currentTime: number, duration: number): number {
	if (duration <= 0) {
		return 0;
	}
	const percent = (currentTime / duration) * FULL_PROGRESS_PERCENT;
	return Math.min(FULL_PROGRESS_PERCENT, Math.max(0, Math.round(percent)));
}

// TODO: o design só mostra o player parado. São do app, a confirmar: a barra de progresso é só
// de leitura (não dá para arrastar), o fundo escuro `bubble`, a faixa `scrim` atrás dos
// controles e o indicador de carregamento. Tela cheia não foi desenhada e não existe.
/**
 * Player de vídeo dentro do app, com os controles do design: play no centro e, embaixo, play
 * ou pausa, barra de progresso e som. Se o vídeo não carregar, mostra o erro com nova tentativa.
 */
export function VideoPlayer({ sourceUrl }: VideoPlayerProps) {
	const player = useVideoPlayer(sourceUrl, (createdPlayer) => {
		createdPlayer.timeUpdateEventInterval = TIME_UPDATE_INTERVAL_SECONDS;
	});
	// O player é um objeto nativo que muda por fora do React: a tela guarda uma cópia do que
	// mostra e a atualiza pelos eventos dele.
	const [status, setStatus] = useState<VideoPlayerStatus>(player.status);
	const [isPlaying, setIsPlaying] = useState(player.playing);
	const [isMuted, setIsMuted] = useState(player.muted);
	const [currentTime, setCurrentTime] = useState(player.currentTime);
	const [duration, setDuration] = useState(player.duration);
	const [hasEnded, setHasEnded] = useState(false);

	useEventListener(player, "statusChange", (event) => setStatus(event.status));
	useEventListener(player, "playingChange", (event) =>
		setIsPlaying(event.isPlaying),
	);
	useEventListener(player, "mutedChange", (event) => setIsMuted(event.muted));
	useEventListener(player, "sourceLoad", (event) =>
		setDuration(event.duration),
	);
	useEventListener(player, "timeUpdate", (event) =>
		setCurrentTime(event.currentTime),
	);
	useEventListener(player, "playToEnd", () => setHasEnded(true));

	// A tela continua montada quando a pessoa troca de aba: sem a pausa, o som seguiria tocando.
	useFocusEffect(
		useCallback(() => {
			return () => player.pause();
		}, [player]),
	);

	const togglePlayback = () => {
		if (isPlaying) {
			player.pause();
			return;
		}
		if (hasEnded) {
			setHasEnded(false);
			player.replay();
			return;
		}
		player.play();
	};

	const toggleMuted = () => {
		player.muted = !isMuted;
	};

	const reloadVideo = () => {
		setStatus("loading");
		// A falha da nova tentativa chega pelo evento `statusChange`, que volta a mostrar o erro.
		player.replaceAsync(sourceUrl).catch(() => setStatus("error"));
	};

	if (status === "error") {
		return <ErrorState message={VIDEO_ERROR_MESSAGE} onRetry={reloadVideo} />;
	}

	const progressPercent = progressPercentOf(currentTime, duration);
	const isLoading = status === "loading";

	return (
		<View className="aspect-video w-full overflow-hidden rounded-card bg-bubble">
			<VideoView
				player={player}
				// Os controles são os do design, desenhados abaixo, e não os do sistema.
				nativeControls={false}
				contentFit="contain"
				// O `VideoView` não recebe `className`: o preenchimento vai por `style`.
				style={StyleSheet.absoluteFill}
			/>
			<View className="absolute inset-0 items-center justify-center">
				{isLoading ? (
					<ActivityIndicator
						accessibilityLabel={LOADING_LABEL}
						color={Colors["on-primary"]}
					/>
				) : null}
				{!isLoading && !isPlaying ? (
					// Repete, para quem enxerga, o play da faixa de controles. Fica fora da árvore de
					// acessibilidade para o leitor de tela não anunciar dois botões iguais.
					<Pressable
						testID={CENTER_PLAY_TEST_ID}
						accessible={false}
						importantForAccessibility="no-hide-descendants"
						accessibilityElementsHidden
						onPress={togglePlayback}
						className="size-button items-center justify-center rounded-full bg-accent"
					>
						<Play size={Sizes.icon} color={Colors["on-primary"]} />
					</Pressable>
				) : null}
			</View>
			<View className="absolute right-0 bottom-0 left-0 flex-row items-center gap-two bg-scrim px-two">
				<IconButton
					icon={isPlaying ? Pause : Play}
					accessibilityLabel={isPlaying ? PAUSE_LABEL : PLAY_LABEL}
					color="on-primary"
					onPress={togglePlayback}
				/>
				<View
					accessible
					accessibilityRole="progressbar"
					accessibilityLabel={PROGRESS_LABEL}
					accessibilityValue={{
						min: 0,
						max: FULL_PROGRESS_PERCENT,
						now: progressPercent,
					}}
					className="h-one flex-1 overflow-hidden rounded-full bg-neutral"
				>
					<View
						className="h-one bg-on-primary"
						style={{ width: `${progressPercent}%` }}
					/>
				</View>
				<IconButton
					icon={isMuted ? VolumeX : Volume2}
					accessibilityLabel={isMuted ? UNMUTE_LABEL : MUTE_LABEL}
					color="on-primary"
					onPress={toggleMuted}
				/>
			</View>
		</View>
	);
}
