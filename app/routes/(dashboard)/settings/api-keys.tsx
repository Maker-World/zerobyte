import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { getApiKeysOptions } from "~/client/api-client/@tanstack/react-query.gen";
import { RouteError } from "~/client/components/route-error";
import { ApiKeysSettingsPage } from "~/client/modules/settings/routes/api-keys";
import { requireSettingsPage } from "~/client/modules/settings/settings-navigation";

const dashboardRoute = getRouteApi("/(dashboard)");

export const Route = createFileRoute("/(dashboard)/settings/api-keys")({
	component: RouteComponent,
	errorComponent: RouteError,
	beforeLoad: ({ context }) => requireSettingsPage(context, "apiKeys"),
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(getApiKeysOptions());
	},
	staticData: {
		breadcrumb: (_match, t) => [
			{ label: t("nav.settings"), href: "/settings" },
			{ label: t("releaseUi.apiKeys.apiKeys") },
		],
	},
	head: () => ({
		meta: [
			{ title: "Zerobyte - API keys" },
			{ name: "description", content: "Create and revoke API keys for the active organization." },
		],
	}),
});

function RouteComponent() {
	const { user, passwordAuthSupported } = dashboardRoute.useLoaderData();

	return (
		<ApiKeysSettingsPage passwordAuthSupported={passwordAuthSupported} hasPassword={user?.hasPassword === true} />
	);
}
