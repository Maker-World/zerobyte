import { en } from "~/client/lib/i18n/locales/en";
import { useTranslation } from "~/client/lib/i18n";
import type { TFunction } from "~/client/lib/i18n";
import type { ReactElement, ReactNode } from "react";
import { ExternalLink, FolderInput, Server, Undo2, type LucideIcon } from "lucide-react";
import type { GetSnapshotDetailsResponse } from "~/client/api-client";
import { RadioCard, RadioCardGroup } from "~/client/components/ui/radio-card";

export type RestoreDestinationId = "original" | "sourceFolder" | "serverFolder";

type RestorePlan = GetSnapshotDetailsResponse["restore"];

export type RestoreDestinationOption = {
	id: RestoreDestinationId;
	title: string;
	description: string;
	unavailableReason: string | ReactElement | null;
	needsSourceSetup: boolean;
};

const translateReason = (reason: string | null, t: TFunction) => {
	if (!reason) return reason;
	for (const [key, message] of Object.entries(en.restoreReasons)) {
		const suffix = message.replace(/^\{name\}/, "");
		if (message === reason || (message !== suffix && reason.endsWith(suffix))) {
			return t(`restoreReasons.${key as keyof typeof en.restoreReasons}`, {
				name: reason.slice(0, -suffix.length),
			});
		}
	}
	return reason;
};

const getOriginalOption = (
	{ serverOriginalLocationUnavailableReason, sourceMachine }: RestorePlan,
	t: TFunction,
): RestoreDestinationOption => {
	const base = { id: "original" as const, title: t("workflow.originalLocation"), needsSourceSetup: false };

	if (sourceMachine.status === "available") {
		return {
			...base,
			description: t("workflow.putTheFilesBackWhereThey", { name: sourceMachine.name }),
			unavailableReason: translateReason(sourceMachine.originalLocationUnavailableReason, t),
		};
	}

	if (sourceMachine.name || sourceMachine.needsSetup) {
		return {
			...base,
			description: t("workflow.restoreOnSource"),
			unavailableReason: translateReason(sourceMachine.reason, t),
			needsSourceSetup: sourceMachine.needsSetup,
		};
	}

	return {
		...base,
		description: t("workflow.putTheFilesBackWhereTheyDetails"),
		unavailableReason:
			serverOriginalLocationUnavailableReason === null ? null : (
				<>
					<span className="block">{translateReason(serverOriginalLocationUnavailableReason, t)}</span>
					<span className="block">{translateReason(sourceMachine.reason, t)}</span>
				</>
			),
	};
};

export const getRestoreDestinationOptions = (plan: RestorePlan, t: TFunction): RestoreDestinationOption[] => {
	const { sourceMachine } = plan;
	const options = [getOriginalOption(plan, t)];

	if (sourceMachine.name) {
		options.push({
			id: "sourceFolder",
			title: t("workflow.anotherFolderOnName", { name: sourceMachine.name }),
			description: t("workflow.chooseASeparateFolderToAvoid"),
			unavailableReason:
				sourceMachine.status === "unavailable"
					? t("workflow.unavailableUntilNameIsReachableAgain", { name: sourceMachine.name })
					: null,
			needsSourceSetup: false,
		});
	}

	options.push({
		id: "serverFolder",
		title: t("workflow.aFolderOnThisServer"),
		description: t("workflow.restoreIntoAFolderYouChoose"),
		unavailableReason: null,
		needsSourceSetup: false,
	});

	return options;
};

const destinationIcons: Record<RestoreDestinationId, LucideIcon> = {
	original: Undo2,
	sourceFolder: FolderInput,
	serverFolder: Server,
};

type PickerProps = {
	options: RestoreDestinationOption[];
	value: RestoreDestinationId | null;
	onChange: (id: RestoreDestinationId) => void;
	details: Partial<Record<RestoreDestinationId, ReactNode>>;
};

export function RestoreDestinationPicker({ options, value, onChange, details }: PickerProps) {
	const { t } = useTranslation();
	return (
		<RadioCardGroup aria-label={t("workflow.restoreDestination")} value={value} onValueChange={onChange}>
			{options.map((option) => {
				const Icon = destinationIcons[option.id];

				let panel: ReactNode = null;
				if (option.needsSourceSetup) {
					panel = <SourceSetupInstructions />;
				} else if (option.id === value) {
					panel = details[option.id];
				}

				return (
					<RadioCard
						key={option.id}
						value={option.id}
						title={option.title}
						description={option.description}
						unavailableReason={option.unavailableReason}
						icon={<Icon />}
					>
						{panel}
					</RadioCard>
				);
			})}
		</RadioCardGroup>
	);
}

function SourceSetupInstructions() {
	const { t } = useTranslation();
	return (
		<div className="space-y-3 text-sm text-muted-foreground [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-foreground">
			<p className="text-xs font-medium uppercase tracking-wide text-foreground">
				{t("workflow.enableRestoresOnTheAgent")}
			</p>
			<p>
				{t("workflow.onALinuxAgentRun")} <code>sudo zerobyte-agent folders allow-restore</code>{" "}
				{t("workflow.andChooseTheFoldersZerobyteMay")}
			</p>
			<p>
				{t("workflow.forDockerComposeSet")} <code>"allowRestore": true</code> {t("workflow.onARootIn")}{" "}
				<code>ZEROBYTE_AGENT_ROOTS</code>
				{t("workflow.makeItsMountWritableAndRecreate")}
			</p>
			<p>{t("workflow.updateTheAgentIfItLacks")}</p>
			<a
				className="inline-flex items-center gap-1.5 text-foreground underline underline-offset-4"
				href="https://zerobyte.app/docs/guides/remote-agents#restore-on-the-source-machine"
				target="_blank"
				rel="noreferrer"
			>
				{t("workflow.restoreSetupGuide")}
				<ExternalLink className="size-3.5" />
			</a>
		</div>
	);
}
