import { useEffect, useState } from "react";

/**
 * Devolve `value` só depois de ele ficar `delayMs` sem mudar. Serve para a busca digitada: a
 * requisição sai quando a pessoa para de digitar, e não a cada letra.
 */
export function useDebouncedValue<Value>(value: Value, delayMs: number): Value {
	const [debouncedValue, setDebouncedValue] = useState(value);

	useEffect(() => {
		const timer = setTimeout(() => setDebouncedValue(value), delayMs);
		return () => clearTimeout(timer);
	}, [value, delayMs]);

	return debouncedValue;
}
