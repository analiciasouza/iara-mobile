import type { ReactNode } from "react";
import { Text, View } from "react-native";

import type { PlanContent, PlanStep } from "@/api/lesson-plans";

type LessonPlanContentProps = {
	content: PlanContent;
};

// Os mesmos estilos do texto em markdown (`MarkdownText`): não há tamanho de texto próprio para o
// conteúdo do plano.
const SECTION_TITLE_CLASS = "font-sans-semibold text-body text-text";
const PARAGRAPH_CLASS = "font-sans text-body text-text";
const STEP_TITLE_CLASS = "font-sans-bold text-body text-text";
const STEP_DURATION_CLASS = "font-sans text-caption text-text-muted";

const BULLET = "•";

// O conteúdo vem pronto do backend e não muda de ordem: a posição identifica cada item.
function withKeys<Item>(items: readonly Item[]) {
	return items.map((item, position) => ({ item, key: `${position}` }));
}

function stepDurationLabel(durationMinutes: number): string {
	return `${durationMinutes} min`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<View className="gap-two">
			<Text accessibilityRole="header" className={SECTION_TITLE_CLASS}>
				{title}
			</Text>
			{children}
		</View>
	);
}

function BulletList({ items }: { items: readonly string[] }) {
	return (
		<View accessibilityRole="list" className="gap-one">
			{withKeys(items).map(({ item, key }) => (
				<View key={key} className="flex-row gap-two">
					{/* O marcador é só visual: lido, viraria um "marcador" solto antes de cada item. */}
					<Text
						accessible={false}
						importantForAccessibility="no"
						className={PARAGRAPH_CLASS}
					>
						{BULLET}
					</Text>
					<Text className={`flex-1 ${PARAGRAPH_CLASS}`}>{item}</Text>
				</View>
			))}
		</View>
	);
}

function StepList({ steps }: { steps: readonly PlanStep[] }) {
	return (
		<View accessibilityRole="list" className="gap-two">
			{withKeys(steps).map(({ item: step, key }, position) => (
				<View key={key} className="flex-row gap-two">
					<Text className={PARAGRAPH_CLASS}>{`${position + 1}.`}</Text>
					<View className="flex-1 gap-one">
						<Text className={STEP_TITLE_CLASS}>{step.title}</Text>
						<Text className={STEP_DURATION_CLASS}>
							{stepDurationLabel(step.duration_minutes)}
						</Text>
						<Text className={PARAGRAPH_CLASS}>{step.description}</Text>
					</View>
				</View>
			))}
		</View>
	);
}

// TODO: a tela de detalhe não foi desenhada (`TODO.md` 2.6). As quatro seções e a ordem são
// decisão da usuária; o visual repete o do texto em markdown do app.
/**
 * Conteúdo do plano gerado, em quatro seções: "Objetivos", "Desenvolvimento" (etapas numeradas,
 * com título, duração e descrição), "Recursos" e "Avaliação". Seção sem nada não aparece.
 */
export function LessonPlanContent({ content }: LessonPlanContentProps) {
	const { objectives, steps, resources } = content;
	const assessment = content.assessment.trim();

	return (
		<View className="gap-three">
			{objectives.length > 0 ? (
				<Section title="Objetivos">
					<BulletList items={objectives} />
				</Section>
			) : null}
			{steps.length > 0 ? (
				<Section title="Desenvolvimento">
					<StepList steps={steps} />
				</Section>
			) : null}
			{resources.length > 0 ? (
				<Section title="Recursos">
					<BulletList items={resources} />
				</Section>
			) : null}
			{assessment ? (
				<Section title="Avaliação">
					<Text className={PARAGRAPH_CLASS}>{assessment}</Text>
				</Section>
			) : null}
		</View>
	);
}
