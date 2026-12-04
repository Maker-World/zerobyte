import { createFileRoute } from "@tanstack/react-router";
import { getSsoSettingsOptions } from "~/client/api-client/@tanstack/react-query.gen";
import { RouteError } from "~/client/components/route-error";
import { getOrigin } from "~/client/functions/get-origin";
import { OrganizationSsoSettingsPage } from "~/client/modules/settings/routes/organization-sso";
import { requireSettingsPage } from "~/client/modules/settings/settings-navigation";

export const Route = createFileRoute("/(dashboard)/settings/organization/sso/")({
	component: RouteComponent,
	errorComponent: RouteError,
	beforeLoad: ({ context }) => requireSettingsPage(context, "organizationSso"),
	loader: async ({ context }) => {
		await Promise.all([
			context.queryClient.ensureQueryData(getSsoSettingsOptions()),
			context.queryClient.ensureQueryData({ queryKey: ["app-origin"], queryFn: () => getOrigin() }),
		]);
	},
	staticData: {
		breadcrumb: (_match, t) => [
			{ label: t("nav.settings"), href: "/settings" },
			{ label: t("releaseUi.ssoAccountLinkSection.singleSignOn") },
		],
	},
	head: () => ({
		meta: [
			{ title: "Zerobyte - Single sign-on" },
			{ name: "description", content: "Manage identity providers used for organization sign-in." },
		],
	}),
});

function RouteComponent() {
	return <OrganizationSsoSettingsPage />;
}
