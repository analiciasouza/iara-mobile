import Svg, { Path } from "react-native-svg";

type CalendarPenProps = {
	size?: number;
	color?: string;
};

const DEFAULT_SIZE = 24;
const DEFAULT_COLOR = "currentColor";

// O design pede um calendário com lápis, que o Lucide 1.53 não tem. O desenho junta o contorno
// do `calendar-cog`, aberto no canto, com o lápis do `user-pen`, nos mesmos atributos de traço
// do Lucide, para ficar igual aos outros ícones da tela.
export function CalendarPen({
	size = DEFAULT_SIZE,
	color = DEFAULT_COLOR,
}: CalendarPenProps) {
	return (
		<Svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke={color}
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<Path d="M8 2v3" />
			<Path d="M16 2v3" />
			<Path d="M21 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5.5" />
			<Path d="M3 9h18" />
			<Path d="M21.378 16.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z" />
		</Svg>
	);
}
