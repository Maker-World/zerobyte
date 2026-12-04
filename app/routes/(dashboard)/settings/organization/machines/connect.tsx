import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { useOrganizationContext } from "~/client/hooks/use-org-context";
import { usePermissions } from "~/client/hooks/use-permissions";
import { MachineSetupPage } from "~/client/modules/settings/routes/machine-setup";
import { requireSettingsPage } from "~/client/modules/settings/settings-navigation";

export const Route = createFileRoute("/(dashboard)/settings/organization/machines/connect")({
	validateSearch: z.object({ agentId: z.string().optional() }),
	beforeLoad: ({ context }) => requireSettingsPage(context, "organizationMachines"),
	component: RouteComponent,
	staticData: {
		breadcrumb: (_match, t) => [
			{ label: t("nav.settings"), href: "/settings" },
			{ label: t("settings.machinesSection.machines"), href: "/settings/organization/machines" },
			{ label: t("breadcrumb.connectMachine") },
		],
	},
	head: () => ({ meta: [{ title: "Zerobyte - Connect machine" }] }),
});

function RouteComponent() {
	const { agentId } = Route.useSearch();

	const { activeOrganization } = useOrganizationContext();
	const permissions = usePermissions();
	if (permissions.activeOrganizationId !== activeOrganization.id || !permissions.can("agents.manage")) return null;

	return (
		<MachineSetupPage
			key={JSON.stringify([activeOrganization.id, agentId])}
			agentId={agentId}
			organizationId={activeOrganization.id}
		/>
	);
}
