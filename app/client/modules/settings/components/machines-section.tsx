import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus, RefreshCw } from "lucide-react";
import { useRef, useState } from "react";
import {
	deleteRemoteAgentMutation,
	listAgentsOptions,
	revokeRemoteAgentTokenMutation,
} from "~/client/api-client/@tanstack/react-query.gen";
import { Alert, AlertAction, AlertContent, AlertDescription, AlertTitle } from "~/client/components/ui/alert";
import { Button } from "~/client/components/ui/button";
import { cn } from "~/client/lib/utils";
import { getMachineDisplayName } from "~/lib/machine-name";
import { ConfirmActionDialog, type ConfirmActionDialogProps } from "./confirm-action-dialog";
import { MachineRow, machineGridColumns, type MachineAction } from "./machine-row";
import { connectionLink } from "./machine-links";
import { SettingsPage, SettingsSection } from "./settings-layout";
import { useMachineUpdateConfirmation } from "./use-machine-update-confirmation";
import { useTranslation } from "~/client/lib/i18n";

/** Kept after closing so the dialog can animate out with its content intact. */
type Confirmation = { action: MachineAction; agentId: string; machineName: string; open: boolean };

type ActionDialog = Omit<ConfirmActionDialogProps, "open" | "onOpenChange" | "returnFocusRef"> & { reset: () => void };

export function MachinesSection({ organizationId }: { organizationId: string }) {
	return <OrganizationMachines key={organizationId} organizationId={organizationId} />;
}

function OrganizationMachines({ organizationId }: { organizationId: string }) {
	const { t } = useTranslation();
	const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

	const agentsQuery = useQuery({
		...listAgentsOptions({ query: { expectedOrganizationId: organizationId } }),
		refetchInterval: 5_000,
		refetchIntervalInBackground: false,
	});
	const agents = agentsQuery.data ?? [];

	const hasRemoteMachines = agents.some((agent) => agent.kind === "remote");

	const connectButtonRef = useRef<HTMLAnchorElement>(null);
	const returnFocusRef = useRef<HTMLElement | null>(null);

	const update = useMachineUpdateConfirmation(connectButtonRef);

	const closeConfirmation = () => setConfirmation((current) => current && { ...current, open: false });

	const revokeCredential = useMutation({ ...revokeRemoteAgentTokenMutation(), onSuccess: closeConfirmation });

	const deleteMachine = useMutation({
		...deleteRemoteAgentMutation(),
		onSuccess: () => {
			returnFocusRef.current = connectButtonRef.current;
			closeConfirmation();
		},
	});

	const machineName = confirmation?.machineName ?? "";
	const path = { agentId: confirmation?.agentId ?? "" };

	const actionDialogs: Record<MachineAction, ActionDialog> = {
		revoke: {
			title: t("settings.machinesSection.revoke", { machineName: machineName }),
			description: t("settings.machinesSection.thisMachineWillDisconnect"),
			confirmLabel: t("settings.apiKeysSection.revoke"),
			variant: "destructive",
			pending: revokeCredential.isPending,
			error: revokeCredential.isError
				? revokeCredential.error?.message || t("releaseUi.machinesSection.couldNotRevokeTheConnection")
				: null,
			onConfirm: () => revokeCredential.mutate({ path }),
			reset: revokeCredential.reset,
		},
		delete: {
			title: t("settings.machinesSection.delete", { machineName: machineName }),
			description: t("settings.machinesSection.thisMachineWillDisconnect2"),
			confirmLabel: t("settings.machineRow.deleteMachine"),
			variant: "destructive",
			pending: deleteMachine.isPending,
			error: deleteMachine.isError
				? deleteMachine.error?.message || t("releaseUi.machinesSection.couldNotDeleteTheMachine")
				: null,
			onConfirm: () => deleteMachine.mutate({ path }),
			reset: deleteMachine.reset,
		},
	};

	const confirm = (action: MachineAction, agentId: string, name: string) => {
		actionDialogs[action].reset();
		setConfirmation({ action, agentId, machineName: name, open: true });
	};

	return (
		<SettingsPage>
			<SettingsSection
				title={t("settings.machinesSection.machines")}
				description={t("releaseUi.machinesSection.machinesThatRunBackupsFor")}
				action={
					<Button asChild variant="primary" className="w-full sm:w-auto">
						<Link ref={connectButtonRef} {...connectionLink()}>
							<Plus className="mr-2 size-4" aria-hidden="true" />
							{t("breadcrumb.connectMachine")}
						</Link>
					</Button>
				}
				contentClassName="space-y-4"
			>
				{agentsQuery.isError && (
					<Alert variant="destructive">
						<AlertContent>
							<AlertTitle>{t("settings.machinesSection.couldNotRefreshMachines")}</AlertTitle>
							{agentsQuery.data && (
								<AlertDescription>{t("settings.machinesSection.showingTheLastKnown")}</AlertDescription>
							)}
						</AlertContent>
						<AlertAction>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => void agentsQuery.refetch()}
								loading={agentsQuery.isFetching}
							>
								<RefreshCw className="mr-2 size-4" aria-hidden="true" />
								{t("settings.machinesSection.retry")}
							</Button>
						</AlertAction>
					</Alert>
				)}

				<div className="min-w-0 rounded-md border">
					<div
						className={cn(
							"hidden h-10 items-center gap-x-4 border-b px-2 text-sm font-medium lg:grid",
							machineGridColumns,
						)}
						aria-hidden="true"
					>
						<span>{t("volumes.info.machine")}</span>
						<span>{t("common.status")}</span>
						<span>{t("releaseUi.machineConnectionSuccess.agent")}</span>
						<span>{t("settings.machineRow.allowedLocations")}</span>
						<span className="text-right">{t("common.actions")}</span>
					</div>

					<ul className="min-w-0 divide-y" aria-label={t("settings.machinesSection.machines")}>
						{agents.map((agent) => (
							<MachineRow
								key={agent.id}
								agent={agent}
								onUpdate={update.open}
								onAction={(action, target, trigger) => {
									returnFocusRef.current = trigger;
									confirm(action, target.id, getMachineDisplayName(target.name));
								}}
							/>
						))}
					</ul>

					{agentsQuery.isPending && (
						<output className="block p-4 text-center text-sm text-muted-foreground">
							{t("volumes.agentFilesystemSourceForm.loadingMachines")}
						</output>
					)}
					{agentsQuery.data && !hasRemoteMachines && (
						<p
							className={cn("p-4 text-center text-sm text-pretty text-muted-foreground", {
								"border-t": agents.length > 0,
							})}
						>
							{t("releaseUi.machinesSection.noRemoteMachinesYetConnect")}
						</p>
					)}
				</div>
			</SettingsSection>

			{update.dialog && <ConfirmActionDialog {...update.dialog} />}

			{confirmation && (
				<ConfirmActionDialog
					{...actionDialogs[confirmation.action]}
					open={confirmation.open}
					onOpenChange={(open) => !open && closeConfirmation()}
					returnFocusRef={returnFocusRef}
					getFallbackFocus={() => connectButtonRef.current}
				/>
			)}
		</SettingsPage>
	);
}
