import type { ReactNode } from "react";
import { View } from "react-native";

import { Skeleton } from "./skeleton";

type LoadingStateProps = {
	// O que o leitor de tela anuncia no lugar do conteúdo que ainda não chegou.
	label?: string;
	// Skeletons com a forma do conteúdo final da tela; sem eles, uma lista genérica de blocos.
	children?: ReactNode;
};

const DEFAULT_LABEL = "Carregando";

/** Estado de carregando de uma tela ou bloco: skeletons visíveis e um único anúncio acessível. */
export function LoadingState({
	label = DEFAULT_LABEL,
	children,
}: LoadingStateProps) {
	return (
		<View
			accessible
			accessibilityRole="progressbar"
			accessibilityLabel={label}
			accessibilityState={{ busy: true }}
			className="gap-three"
		>
			{children ?? (
				<>
					<Skeleton />
					<Skeleton />
					<Skeleton />
				</>
			)}
		</View>
	);
}
