// Múltiplos de 1000, como o tamanho de arquivo mostrado pelo Android e pelo app Arquivos do iOS.
const UNIT_BASE = 1000;
const UNITS = ["B", "KB", "MB", "GB", "TB"] as const;
const DECIMAL_FACTOR = 10;

function roundToOneDecimal(value: number): number {
	return Math.round(value * DECIMAL_FACTOR) / DECIMAL_FACTOR;
}

/**
 * Tamanho de arquivo em pt-BR, com uma casa decimal e vírgula: "2,4 MB", "300 KB", "512 B".
 * A casa decimal some quando é zero ("2 MB"). A unidade é escolhida depois do arredondamento,
 * para 999.960 bytes virarem "1 MB", e não "1000 KB".
 */
export function fileSizeLabel(bytes: number): string {
	let value = Math.max(0, bytes);
	let unitIndex = 0;
	while (
		unitIndex < UNITS.length - 1 &&
		roundToOneDecimal(value) >= UNIT_BASE
	) {
		value /= UNIT_BASE;
		unitIndex += 1;
	}

	// Byte não tem fração: só as unidades maiores levam a casa decimal.
	const rounded =
		unitIndex === 0 ? Math.round(value) : roundToOneDecimal(value);
	const number = Number.isInteger(rounded)
		? String(rounded)
		: rounded.toFixed(1).replace(".", ",");
	return `${number} ${UNITS[unitIndex]}`;
}
