import { Trans } from "~/client/lib/i18n";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { CreateSsoProviderPage } from "~/client/modules/sso/routes/create-sso-provider";

export const Route = createFileRoute("/(dashboard)/settings/organization/sso/new")({
	component: RouteComponent,
	errorComponent: () => (
		<div>
			<Trans k="releaseUi.settingsNavigation.failedToLoadSsoRegistration" />
		</div>
	),
	beforeLoad: ({ context }) => {
		if (!context.permissions["ssoProvider.create"]) {
			throw redirect({ to: "/settings", replace: true });
		}
	},
	staticData: {
		breadcrumb: (_match, t) => [
			{ label: t("nav.settings"), href: "/settings" },
			{ label: t("releaseUi.ssoAccountLinkSection.singleSignOn"), href: "/settings/organization/sso" },
			{ label: t("releaseUi.organizationSso.registerProvider") },
		],
	},
	head: () => ({
		meta: [
			{ title: "Zerobyte - Register SSO Provider" },
			{
				name: "description",
				content: "Register a new OIDC identity provider for organization sign-in.",
			},
		],
	}),
});

function RouteComponent() {
	return <CreateSsoProviderPage />;
}
