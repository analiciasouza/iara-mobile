// Tokens do design do app IARA. Só existe o tema claro: o design não define tema escuro.
// Os nomes e valores espelham `src/constants/theme.ts`; os dois arquivos precisam concordar
// (a concordância é verificada em `src/constants/theme.test.ts`).

/** @type {import('tailwindcss').Config} */
module.exports = {
	content: ["./src/**/*.{ts,tsx}"],
	presets: [require("nativewind/preset")],
	theme: {
		extend: {
			colors: {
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
			borderRadius: {
				full: "9999px",
			},
			// Em React Native cada peso é um arquivo de fonte: a família já carrega o peso,
			// por isso as classes `font-sans*` substituem `font-medium`, `font-bold` etc.
			fontFamily: {
				sans: ["AlbertSans_400Regular"],
				"sans-medium": ["AlbertSans_500Medium"],
				"sans-semibold": ["AlbertSans_600SemiBold"],
				"sans-bold": ["AlbertSans_700Bold"],
			},
			// Só o título do cabeçalho foi confirmado no Figma; os demais estilos seguem a confirmar.
			// Usar junto com a família do estilo: `font-sans-medium text-header-title`.
			fontSize: {
				"header-title": [
					"20px",
					{ lineHeight: "20px", letterSpacing: "-0.082px" },
				],
			},
		},
	},
	plugins: [],
};
