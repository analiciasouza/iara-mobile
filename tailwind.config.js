// Tokens do design do app IARA. Só existe o tema claro: o design não define tema escuro.
// Os nomes e valores espelham `src/constants/theme.ts`; os dois arquivos precisam concordar
// (a concordância é verificada em `src/constants/theme.test.ts`).

// Ficam fora de `spacing` para não virarem classe de margem e padding: entram só nas chaves
// de dimensão. `tab-bar` e `header` não incluem a área segura, que é somada no layout.
// `touch` é o mínimo de acessibilidade (44 × 44pt), não o tamanho de um componente.
// `logo-width` e `logo-height` são o tamanho do arquivo 1x do logotipo, não uma medida do Figma;
// `splash-star-*` é o da estrela da splash, igual ao `imageWidth` da splash nativa no `app.json`.
const componentSizes = {
	field: "44px",
	button: "48px",
	"tab-bar": "64px",
	"tab-indicator": "44px",
	icon: "24px",
	header: "88px",
	"header-curve": "20px",
	touch: "44px",
	"logo-width": "207px",
	"logo-height": "63px",
	"splash-star-width": "76px",
	"splash-star-height": "88px",
};

/** @type {import('tailwindcss').Config} */
module.exports = {
	content: ["./src/**/*.{ts,tsx}"],
	presets: [require("nativewind/preset")],
	theme: {
		extend: {
			// `primary` e `text-muted` são mais escuros que os do PDF de design: os valores
			// originais não atingiam 4,5:1 de contraste com o branco.
			colors: {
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
				// Única cor translúcida: é `text` com 50% de opacidade (canal alfa `80`), a
				// película atrás dos modais.
				scrim: "#131B2E80",
			},
			spacing: {
				half: "2px",
				one: "4px",
				two: "8px",
				three: "16px",
				four: "24px",
				five: "32px",
				six: "64px",
			},
			// `card` vale também para bloco de formulário e modal; `full` é a pílula de botão e chip.
			borderRadius: {
				field: "8px",
				card: "12px",
				full: "9999px",
			},
			height: componentSizes,
			width: componentSizes,
			minHeight: componentSizes,
			minWidth: componentSizes,
			size: componentSizes,
			// Em React Native cada peso é um arquivo de fonte: a família já carrega o peso,
			// por isso as classes `font-sans*` substituem `font-medium`, `font-bold` etc.
			fontFamily: {
				sans: ["AlbertSans_400Regular"],
				"sans-medium": ["AlbertSans_500Medium"],
				"sans-semibold": ["AlbertSans_600SemiBold"],
				"sans-bold": ["AlbertSans_700Bold"],
			},
			// A classe de tamanho não aplica a família: usar junto com a do peso do estilo, como
			// em `font-sans-medium text-header-title` (o par de cada estilo está em `TextStyles`).
			fontSize: {
				"header-title": [
					"20px",
					{ lineHeight: "20px", letterSpacing: "-0.082px" },
				],
				title: ["18px", { lineHeight: "24px" }],
				body: ["16px", { lineHeight: "24px" }],
				button: ["16px", { lineHeight: "20px" }],
				label: ["14px", { lineHeight: "20px" }],
				input: ["14px", { lineHeight: "20px" }],
				caption: ["12px", { lineHeight: "16px" }],
			},
		},
	},
	plugins: [],
};
