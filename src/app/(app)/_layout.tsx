import { Tabs } from "expo-router";

import { TabBar } from "@/components/tab-bar";

export default function AppLayout() {
	return (
		<Tabs
			screenOptions={{ headerShown: false }}
			tabBar={({ state, navigation }) => (
				<TabBar state={state} navigation={navigation} />
			)}
		/>
	);
}
