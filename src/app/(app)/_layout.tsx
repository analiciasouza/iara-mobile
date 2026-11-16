import { Tabs } from "expo-router";

import {
	TAB_ROUTE_NAMES,
	TAB_SCREEN_OPTIONS,
	TabBar,
} from "@/components/tab-bar";

export default function AppLayout() {
	return (
		<Tabs
			screenOptions={TAB_SCREEN_OPTIONS}
			tabBar={({ state, emitter, navigateToTab }) => (
				<TabBar state={state} emitter={emitter} navigateToTab={navigateToTab} />
			)}
		>
			{/* O Expo Router só mostra as abas declaradas no layout: sem estas telas, a área logada ficaria vazia. */}
			{TAB_ROUTE_NAMES.map((name) => (
				<Tabs.Screen key={name} name={name} />
			))}
		</Tabs>
	);
}
