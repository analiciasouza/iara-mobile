// Tokens do design do app IARA. Só existe o tema claro: o design não define tema escuro.
// Os nomes e valores espelham `theme.extend` do `tailwind.config.js`; os dois arquivos
// precisam concordar (a concordância é verificada em `theme.test.ts`).

export const Colors = {
	"primary-dark": "#134E4A",
	primary: "#0D9488",
	accent: "#17A4B2",
	"surface-form": "#F2F3FF",
	"surface-input": "#F5F5F5",
	"surface-mint": "#72CCC5",
	"surface-teal": "#C7E6E3",
	"chip-neutral": "#E2E7FF",
	"chip-tag": "#C5E8EB",
	destructive: "#FD5E34",
	error: "#BA1A1A",
	background: "#FFFFFF",
	"on-primary": "#FFFFFF",
	text: "#131B2E",
	"text-muted": "#B6B3C2",
	link: "#464F9D",
	bubble: "#343435",
	"status-success": "#8DB485",
	"status-warning": "#FCCF67",
	"status-error": "#FD5E34",
	"counter-1": "#FCBD36",
	"counter-2": "#3525CD",
	"counter-3": "#E11D48",
	info: "#0A6BB0",
} as const;

export type ColorToken = keyof typeof Colors;

export const Spacing = {
	half: 2,
	one: 4,
	two: 8,
	three: 16,
	four: 24,
	five: 32,
	six: 64,
} as const;

export type SpacingToken = keyof typeof Spacing;

// Só o raio de pílula (botão e chips) está definido no design; o de card e campo ainda não.
export const Radius = {
	full: 9999,
} as const;

export type RadiusToken = keyof typeof Radius;

// Em React Native cada peso é um arquivo de fonte: a família já carrega o peso. O valor é o
// nome com que o arquivo é registrado em `fonts.ts`.
export const FontFamily = {
	sans: "AlbertSans_400Regular",
	"sans-medium": "AlbertSans_500Medium",
	"sans-semibold": "AlbertSans_600SemiBold",
	"sans-bold": "AlbertSans_700Bold",
} as const;

export type FontFamilyToken = keyof typeof FontFamily;

// Só o título do cabeçalho foi confirmado no Figma; os demais estilos seguem a confirmar.
// Entrelinha de 100% e espaçamento de -0,41% do tamanho (20 × -0,0041 = -0,082).
export const TextStyles = {
	"header-title": {
		fontFamily: FontFamily["sans-medium"],
		fontSize: 20,
		lineHeight: 20,
		letterSpacing: -0.082,
	},
} as const;

export type TextStyleToken = keyof typeof TextStyles;
