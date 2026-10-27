import { Tabs } from "expo-router";

import { TAB_ROUTE_NAMES, TabBar } from "@/components/tab-bar";

export default function AppLayout() {
	return (
		<Tabs
			screenOptions={{ headerShown: false }}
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
