/** @type {import('tailwindcss').Config} */
module.exports = {
	content: [
		"./src/app/**/*.{js,jsx,ts,tsx}",
		"./src/components/**/*.{js,jsx,ts,tsx}",
	],
	presets: [require("nativewind/preset")],
	theme: {
		extend: {
			colors: {
				teste: "#7C3AED",
				teste2: {
					DEFAULT: "#F97316",
					light: "#FDBA74",
					dark: "#C2410C",
				},
			},
			fontFamily: {
				display: [
					"Spline Sans",
					"Inter",
					"ui-sans-serif",
					"system-ui",
					"sans-serif",
				],
				mono: [
					"ui-monospace",
					"SFMono-Regular",
					"Menlo",
					"Monaco",
					"monospace",
				],
				rounded: ["SF Pro Rounded", "Hiragino Maru Gothic ProN", "sans-serif"],
				serif: ["Georgia", "Times New Roman", "serif"],
			},
		},
	},
	plugins: [],
};
