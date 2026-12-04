import { useTranslation, type TFunction } from "~/client/lib/i18n";
import { ArrowUpCircle, ExternalLink, Loader2, OctagonAlert, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import type { ListAgentsResponse } from "~/client/api-client/types.gen";
import { Button } from "~/client/components/ui/button";
import { getRemoteUpdateTarget, isAgentUpdateActive } from "~/client/lib/agent-updates";
import { getMachineDisplayName } from "~/lib/machine-name";
import { MachineNotice } from "./machine-notice";

type Agent = ListAgentsResponse[number];
type UpdateRequest = NonNullable<Agent["update"]["request"]>;

function getRequestMessage(request: UpdateRequest, t: TFunction) {
	const tag = request.targetTag;
	switch (request.status) {
		case "queued":
			return t("releaseUi.machineUpdate.updateToQueuedWaitingFor", { version: tag });
		case "started":
			return t("releaseUi.machineUpdate.updateToStartedZerobyteWill", { version: tag });
		case "failed":
			return t("releaseUi.machineUpdate.updateToFailed", { version: tag });
		case "completed":
			return t("releaseUi.machineUpdate.updateToCompletedTheUpdated", { version: tag });
		case "superseded":
			return t("releaseUi.machineUpdate.updateToWasSuperseded", { version: tag });
	}
}

/**
 * Both notice branches render this at the same position, so React keeps one live region across polls
 * and a queued update that fails is announced instead of silently swapped in.
 */
function UpdateStatus({ children }: { children: ReactNode }) {
	return <output className="block space-y-1">{children}</output>;
}

export const hasUpdateNotice = (update: Agent["update"]) =>
	isAgentUpdateActive(update.request) || update.availability !== "none" || update.request?.status === "failed";

export function MachineUpdateNotice({
	agent,
	onRequest,
}: {
	agent: Agent;
	onRequest: (tag: string, trigger: HTMLButtonElement) => void;
}) {
	const { t } = useTranslation();
	const { availability, delivery, targetTag, request } = agent.update;
	const machineName = getMachineDisplayName(agent.name);

	if (request && isAgentUpdateActive(request)) {
		return (
			<MachineNotice
				tone="info"
				icon={<Loader2 className="animate-spin" />}
				title={
					request.status === "queued"
						? t("releaseUi.machineUpdate.updateQueued")
						: t("releaseUi.machineUpdate.updateInProgress")
				}
			>
				<UpdateStatus>
					<p>{getRequestMessage(request, t)}</p>
				</UpdateStatus>
			</MachineNotice>
		);
	}

	const failed = request?.status === "failed";
	if (availability === "none" && !failed) return null;

	const required = availability === "required";
	const remoteTarget = getRemoteUpdateTarget(agent.update);
	const manual = delivery === "manual";
	const retry = failed && request.targetTag === remoteTarget;
	const actionLabel = retry ? t("releaseUi.machineUpdate.retryUpdate") : t("releaseUi.machineUpdate.updateAgent");

	let title = t("releaseUi.machineUpdate.updateAvailable");
	let icon = <ArrowUpCircle />;
	if (required) {
		title = t("releaseUi.machineUpdate.updateRequired");
		icon = <OctagonAlert />;
	}
	if (failed) {
		title = t("volumes.volumeDetails.updateFailed");
		icon = <TriangleAlert />;
	}

	let action = null;
	if (remoteTarget) {
		action = (
			<Button
				type="button"
				variant={required || failed ? "primary" : "outline"}
				size="sm"
				aria-label={t("releaseUi.machineUpdate.for", { action: actionLabel, name: machineName })}
				onClick={(event) => onRequest(remoteTarget, event.currentTarget)}
			>
				{actionLabel}
			</Button>
		);
	} else if (manual) {
		action = (
			<Button asChild variant="outline" size="sm">
				<a
					href="https://zerobyte.app/docs/guides/remote-agents#manual-updates"
					target="_blank"
					rel="noreferrer"
					aria-label={t("releaseUi.machineUpdate.howToUpdateOpensIn", { name: machineName })}
				>
					{t("releaseUi.machineUpdate.howToUpdate")}
					<ExternalLink className="size-3" aria-hidden="true" />
				</a>
			</Button>
		);
	}

	return (
		<MachineNotice tone={required || failed ? "error" : "info"} icon={icon} title={title} action={action}>
			<UpdateStatus>
				{failed && <p>{getRequestMessage(request, t)}</p>}
				{required && <p>{t("releaseUi.machineUpdate.backupsFromThisMachineAre")}</p>}
				{targetTag && manual && <p>Target version {targetTag}</p>}
				{targetTag && !manual && !failed && (
					<p>
						{t("releaseUi.machineConnectionSuccess.agent")} {targetTag} is ready to install.
					</p>
				)}
			</UpdateStatus>
		</MachineNotice>
	);
}
