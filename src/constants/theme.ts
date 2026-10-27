// Tokens do design do app IARA. Só existe o tema claro: o design não define tema escuro.
// Os nomes e valores espelham `theme.extend` do `tailwind.config.js`; os dois arquivos
// precisam concordar (a concordância é verificada em `theme.test.ts`).

// `primary` e `text-muted` são mais escuros que os do PDF de design: os valores originais
// não atingiam 4,5:1 de contraste com o branco.
export const Colors = {
	"primary-dark": "#134E4A",
	primary: "#0B7F75",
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
	"text-muted": "#6B6880",
	link: "#464F9D",
	bubble: "#343435",
	"status-success": "#8DB485",
	"status-warning": "#FCCF67",
	"status-error": "#FD5E34",
	"counter-1": "#FCBD36",
	"counter-2": "#3525CD",
	"counter-3": "#E11D48",
	info: "#0A6BB0",
	neutral: "#535757",
	border: "#E0E0E0",
	// Única cor translúcida: é `text` com 50% de opacidade (canal alfa `80`), a película
	// atrás dos modais.
	scrim: "#131B2E80",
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

// `card` vale também para bloco de formulário e modal; `full` é a pílula de botão e chip.
export const Radius = {
	field: 8,
	card: 12,
	full: 9999,
} as const;

export type RadiusToken = keyof typeof Radius;

// Ficam fora de `Spacing` para não virarem classe de margem e padding: no Tailwind entram só
// nas chaves de dimensão. `tab-bar` e `header` não incluem a área segura, que é somada no
// layout. `touch` é o mínimo de acessibilidade (44 × 44pt), não o tamanho de um componente.
// `logo-width` e `logo-height` são o tamanho do arquivo 1x do logotipo, não uma medida do Figma;
// `splash-star-*` é o da estrela da splash, igual ao `imageWidth` da splash nativa no `app.json`.
export const Sizes = {
	field: 44,
	button: 48,
	"tab-bar": 64,
	"tab-indicator": 44,
	icon: 24,
	header: 88,
	"header-curve": 20,
	touch: 44,
	"logo-width": 207,
	"logo-height": 63,
	"splash-star-width": 76,
	"splash-star-height": 88,
} as const;

export type SizeToken = keyof typeof Sizes;

// Em React Native cada peso é um arquivo de fonte: a família já carrega o peso. O valor é o
// nome com que o arquivo é registrado em `fonts.ts`.
export const FontFamily = {
	sans: "AlbertSans_400Regular",
	"sans-medium": "AlbertSans_500Medium",
	"sans-semibold": "AlbertSans_600SemiBold",
	"sans-bold": "AlbertSans_700Bold",
} as const;

export type FontFamilyToken = keyof typeof FontFamily;

export type TextStyleDefinition = {
	fontFamily: (typeof FontFamily)[FontFamilyToken];
	fontSize: number;
	lineHeight: number;
	letterSpacing?: number;
};

// Cada estilo carrega a família do seu peso, porque `fontWeight` sobre uma família de peso
// único gera negrito sintético no Android.
// `header-title` vem do Figma: entrelinha de 100% e espaçamento de -0,41% do tamanho
// (20 × -0,0041 = -0,082). Os demais não têm espaçamento entre letras definido.
export const TextStyles = {
	"header-title": {
		fontFamily: FontFamily["sans-medium"],
		fontSize: 20,
		lineHeight: 20,
		letterSpacing: -0.082,
	},
	title: {
		fontFamily: FontFamily["sans-semibold"],
		fontSize: 18,
		lineHeight: 24,
	},
	body: {
		fontFamily: FontFamily.sans,
		fontSize: 16,
		lineHeight: 24,
	},
	button: {
		fontFamily: FontFamily["sans-semibold"],
		fontSize: 16,
		lineHeight: 20,
	},
	label: {
		fontFamily: FontFamily["sans-medium"],
		fontSize: 14,
		lineHeight: 20,
	},
	input: {
		fontFamily: FontFamily.sans,
		fontSize: 14,
		lineHeight: 20,
	},
	caption: {
		fontFamily: FontFamily.sans,
		fontSize: 12,
		lineHeight: 16,
	},
} as const satisfies Record<string, TextStyleDefinition>;

export type TextStyleToken = keyof typeof TextStyles;
