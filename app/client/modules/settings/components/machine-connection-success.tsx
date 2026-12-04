import { useTranslation } from "~/client/lib/i18n";
import { Loader2, Plus, ShieldOff } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { ListAgentsResponse } from "~/client/api-client/types.gen";
import { Button } from "~/client/components/ui/button";
import { getMachineDisplayName } from "~/lib/machine-name";
import { MachineNotice } from "./machine-notice";
import { machinesLink } from "./machine-links";
import { AllowedLocations } from "./machine-row";
import { CopyField } from "./machine-setup-forms";
import { MachineStatusBadge } from "./machine-status-indicator";

type Agent = ListAgentsResponse[number];

function Detail({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="min-w-0 space-y-1">
			<dt className="text-xs text-muted-foreground">{label}</dt>
			<dd className="truncate text-sm">{children ?? "—"}</dd>
		</div>
	);
}

export function MachineConnectionSuccess({ agent }: { agent: Agent }) {
	const { t } = useTranslation();
	const machineName = getMachineDisplayName(agent.name);
	const capabilities = agent.capabilities;
	const hasFolders = capabilities.trustedRoots.length > 0;
	const canCreateSource = capabilities.trustedRoots.some((root) => root.canBackup);
	const hasBlockedFolders = capabilities.trustedRoots.some((root) => !root.canBackup);

	let foldersDescription = t("releaseUi.machineConnectionSuccess.isnTSharingAnyFolders", { name: machineName });
	if (hasFolders)
		foldersDescription = t("releaseUi.machineConnectionSuccess.zerobyteCanBrowseAndBack", { name: machineName });
	if (hasBlockedFolders) {
		foldersDescription = t("releaseUi.machineConnectionSuccess.sharesTheseFoldersWithZerobyte", {
			name: machineName,
		});
	}

	return (
		<>
			{capabilities.connectionSecurity === "insecure" && (
				<MachineNotice tone="warning" icon={<ShieldOff />} title={t("settings.machineRow.insecureHttp")}>
					<p>{t("releaseUi.machineConnectionSuccess.connectedWithoutTlsCredentialsAnd")}</p>
				</MachineNotice>
			)}

			<dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
				<Detail label={t("common.status")}>
					<MachineStatusBadge agent={agent} />
				</Detail>
				<Detail label={t("releaseUi.machineConnectionSuccess.hostname")}>{capabilities.hostname}</Detail>
				<Detail label={t("releaseUi.machineConnectionSuccess.agent")}>{capabilities.agentVersion}</Detail>
				<Detail label="Restic">{capabilities.resticVersion}</Detail>
			</dl>

			<section className="space-y-3 border-t pt-6" aria-labelledby="allowed-locations-heading">
				<div className="space-y-1">
					<h2 id="allowed-locations-heading" className="text-sm font-medium">
						{t("settings.machineRow.allowedLocations")}
					</h2>
					<p className="text-sm text-pretty text-muted-foreground">{foldersDescription}</p>
				</div>

				{hasFolders ? (
					<AllowedLocations agent={agent} />
				) : (
					<>
						<CopyField
							label={t("releaseUi.machineConnectionSuccess.folderCommand")}
							filename="Terminal"
							value="sudo zerobyte-agent folders add"
						/>
						<p className="flex items-center gap-2 text-xs text-muted-foreground">
							<Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
							{t("releaseUi.machineConnectionSuccess.waitingForFolders")}
						</p>
					</>
				)}
			</section>

			<div className="flex justify-end gap-2 border-t pt-4">
				<Button asChild variant="secondary">
					<Link {...machinesLink}>{t("settings.apiKeysSection.done")}</Link>
				</Button>
				{canCreateSource && (
					<Button asChild variant="primary">
						<Link to="/volumes/create">
							<Plus className="mr-2 size-4" aria-hidden="true" />
							{t("settings.machineConnectionSuccess.createASource")}
						</Link>
					</Button>
				)}
			</div>
		</>
	);
}
