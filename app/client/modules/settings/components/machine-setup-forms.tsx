import { useTranslation } from "~/client/lib/i18n";
import { Link } from "@tanstack/react-router";
import { toControllerOrigin } from "@zerobyte/contracts/agent-connection";
import { ArrowRight, Check, Copy, TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { CreateRemoteAgentResponse } from "~/client/api-client/types.gen";
import { Alert, AlertDescription, AlertTitle } from "~/client/components/ui/alert";
import { Checkbox } from "~/client/components/ui/checkbox";
import { Button } from "~/client/components/ui/button";
import { Input } from "~/client/components/ui/input";
import { Label } from "~/client/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/client/components/ui/tabs";
import { cn } from "~/client/lib/utils";
import {
	getMachineDisplayName,
	isValidMachineName,
	MACHINE_NAME_MAX_LENGTH,
	normalizeMachineName,
} from "~/lib/machine-name";
import { createConnectionCommand } from "./connection-command";
import { createDockerCompose } from "./connection-docker";
import { machinesLink } from "./machine-links";

const installationGuide = "https://zerobyte.app/docs/guides/remote-agents";

function SetupGuideLink({ children }: { children: ReactNode }) {
	return (
		<a href={installationGuide} target="_blank" rel="noreferrer" className="underline underline-offset-4">
			{children}
		</a>
	);
}

/** Mirrors `CodeBlock`, but stays a textarea so a blocked clipboard can fall back to a selected field. */
export function CopyField({
	value,
	label,
	filename,
	wrap = "soft",
}: {
	value: string;
	/** Accessible name of the field; also used in the copy feedback. */
	label: string;
	filename: string;
	wrap?: "soft" | "off";
}) {
	const { t, language } = useTranslation();
	const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");

	const fieldRef = useRef<HTMLTextAreaElement>(null);

	useEffect(() => {
		if (copyStatus !== "copied") return;

		const timeout = window.setTimeout(() => setCopyStatus("idle"), 3_000);
		return () => window.clearTimeout(timeout);
	}, [copyStatus]);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(value);
			setCopyStatus("copied");
		} catch {
			setCopyStatus("failed");
			fieldRef.current?.focus();
			fieldRef.current?.select();
		}
	};

	const copied = copyStatus === "copied";

	return (
		<div className="min-w-0 space-y-2">
			<div className="min-w-0 overflow-hidden rounded-sm bg-card-header ring-1 ring-border">
				<div className="flex h-9 items-center justify-between gap-2 border-b border-border pr-1 pl-4 text-xs">
					<div className="flex min-w-0 items-center gap-1.5">
						<span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500" />
						<span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500" />
						<span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
						<span className="ml-3 truncate font-medium">{filename}</span>
					</div>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="h-7 shrink-0"
						aria-label={t(
							copied
								? "releaseUi.machineSetupForms.copiedLabel"
								: "releaseUi.machineSetupForms.copyLabel",
							{ label: language === "en" ? label.toLowerCase() : label },
						)}
						onClick={copy}
					>
						{copied ? (
							<Check className="mr-1.5 size-3.5 text-success" aria-hidden="true" />
						) : (
							<Copy className="mr-1.5 size-3.5" aria-hidden="true" />
						)}
						{t(copied ? "releaseUi.machineSetupForms.copied" : "releaseUi.machineSetupForms.copy")}
					</Button>
				</div>
				<textarea
					ref={fieldRef}
					aria-label={label}
					readOnly
					value={value}
					wrap={wrap}
					spellCheck={false}
					className="block max-h-[28rem] min-h-0 w-full resize-none overflow-auto bg-transparent px-4 py-3 font-mono text-xs leading-relaxed text-foreground/80 outline-none field-sizing-content"
					onFocus={(event) => event.currentTarget.select()}
					onClick={(event) => event.currentTarget.select()}
				/>
			</div>
			<p
				aria-live="polite"
				aria-atomic="true"
				className={cn("text-xs", copyStatus === "failed" ? "text-destructive" : "sr-only")}
			>
				{copied && t("settings.machineSetupForms.labelCopied", { label })}
				{copyStatus === "failed" && t("settings.machineSetupForms.couldNotCopyThe")}
			</p>
		</div>
	);
}

function InstructionStep({ index, title, children }: { index: number; title: ReactNode; children: ReactNode }) {
	return (
		<li className="relative flex min-w-0 gap-4 pb-6 last:pb-0">
			<span
				className="absolute top-6 bottom-0 left-3 w-px -translate-x-1/2 bg-border [li:last-child>&]:hidden"
				aria-hidden="true"
			/>
			<span
				className="flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium"
				aria-hidden="true"
			>
				{index}
			</span>
			<div className="min-w-0 flex-1 space-y-3">
				<p className="text-sm leading-6 font-medium">{title}</p>
				{children}
			</div>
		</li>
	);
}

function Troubleshooting({ command }: { command: string }) {
	const { t } = useTranslation();
	return (
		<p className="text-xs text-pretty text-muted-foreground">
			{t("workflow.notConnectingCheckTheAgentWith")} <code className="text-foreground">{command}</code>{" "}
			{t("workflow.orReadThe")} <SetupGuideLink>{t("releaseUi.machineSetupForms.setupGuide")}</SetupGuideLink>.
		</p>
	);
}

export function DeploymentInstructions({
	credential,
	reconnecting = false,
}: {
	credential: CreateRemoteAgentResponse;
	reconnecting?: boolean;
}) {
	const { t } = useTranslation();
	const insecure = toControllerOrigin(credential.controllerUrl).startsWith("http:");
	const machineName = getMachineDisplayName(credential.agent.name);
	const [allowRestore, setAllowRestore] = useState(false);
	const allowRestoreId = useId();

	return (
		<div className="min-w-0 space-y-6">
			{insecure && (
				<Alert variant="warning">
					<TriangleAlert className="size-4" aria-hidden="true" />
					<AlertTitle>{t("settings.machineSetupForms.connectionIsnTSecure")}</AlertTitle>
					<AlertDescription>
						{t("settings.machineSetupForms.credentialsAndControllerTraffic")}
					</AlertDescription>
				</Alert>
			)}

			<Tabs defaultValue="linux" className="min-w-0 gap-6">
				<TabsList aria-label={t("settings.machineSetupForms.deploymentMethod")} className="justify-start">
					<TabsTrigger value="linux">{t("settings.machineSetupForms.linuxInstaller")}</TabsTrigger>
					<TabsTrigger value="docker">Docker</TabsTrigger>
				</TabsList>

				<TabsContent value="linux" className="min-w-0 space-y-6">
					<ol className="min-w-0">
						<InstructionStep
							index={1}
							title={t("releaseUi.machineSetupForms.runThisCommandOn", { name: machineName })}
						>
							<CopyField
								label={t("settings.machineSetupForms.connectionCommand")}
								filename={t("workflow.terminal")}
								value={createConnectionCommand(credential.controllerUrl)}
							/>
						</InstructionStep>
						<InstructionStep index={2} title={t("releaseUi.machineSetupForms.pasteTheConnectionCodeWhen")}>
							<CopyField
								label={t("settings.machineSetupForms.connectionCode")}
								filename={t("workflow.connectionCode")}
								value={credential.token}
							/>
						</InstructionStep>
					</ol>
					<Troubleshooting command="sudo zerobyte-agent logs --follow" />
				</TabsContent>

				<TabsContent value="docker" className="min-w-0 space-y-6">
					<ol className="min-w-0">
						<InstructionStep
							index={1}
							title={
								reconnecting
									? t("releaseUi.machineSetupForms.replaceTheConnectionCodeIn")
									: t("releaseUi.machineSetupForms.saveThisAsComposeYaml", { name: machineName })
							}
						>
							{!reconnecting && (
								<label htmlFor={allowRestoreId} className="flex items-start gap-2 text-sm">
									<Checkbox
										id={allowRestoreId}
										checked={allowRestore}
										onCheckedChange={(checked) => setAllowRestore(checked === true)}
									/>
									<span>
										{t("workflow.allowRestoresIntoThisFolder")}
										<span className="block text-muted-foreground">
											{t("workflow.theContainerCanWriteToThis")}
										</span>
									</span>
								</label>
							)}
							<CopyField
								label={t("settings.machineSetupForms.dockerComposeConfiguration")}
								filename="compose.yaml"
								wrap="off"
								value={createDockerCompose(
									credential.controllerUrl,
									credential.token,
									machineName,
									!reconnecting && allowRestore,
								).trimEnd()}
							/>
							{!reconnecting && (
								<p className="text-sm text-pretty text-muted-foreground">
									{t("workflow.replace")} <code className="text-foreground">/path/on/host</code>{" "}
									{t("workflow.withTheFolderYouWantTo")}
								</p>
							)}
						</InstructionStep>
						<InstructionStep index={2} title={t("releaseUi.machineSetupForms.startTheAgent")}>
							<CopyField
								label={t("releaseUi.machineSetupForms.startCommand")}
								filename={t("workflow.terminal")}
								value={reconnecting ? "docker compose up -d --force-recreate" : "docker compose up -d"}
							/>
						</InstructionStep>
					</ol>
					<Troubleshooting command="docker compose logs -f agent" />
				</TabsContent>
			</Tabs>
		</div>
	);
}

export function CreateMachineForm({
	pending,
	failed,
	onCreate,
}: {
	pending: boolean;
	failed: boolean;
	onCreate: (name: string) => void;
}) {
	const { t } = useTranslation();
	const requirements = [t("workflow.linuxX64OrARM64WithSystemd"), t("workflow.networkAccessToThisZerobyteServer")];
	const [machineName, setMachineName] = useState("");

	const isValid = isValidMachineName(machineName);
	const hasError = machineName.length > 0 && !isValid;

	return (
		<form
			className="space-y-6"
			onSubmit={(event) => {
				event.preventDefault();
				if (isValid && !pending) onCreate(normalizeMachineName(machineName));
			}}
		>
			<div className="space-y-2">
				<Label htmlFor="remote-machine-name">{t("settings.machineSetupForms.machineName")}</Label>
				<Input
					id="remote-machine-name"
					value={machineName}
					placeholder={t("settings.machineSetupForms.eGArchiveServer")}
					disabled={pending}
					onChange={(event) => setMachineName(event.target.value)}
					maxLength={MACHINE_NAME_MAX_LENGTH}
					aria-invalid={hasError}
					aria-describedby={
						hasError ? "remote-machine-name-hint remote-machine-name-error" : "remote-machine-name-hint"
					}
					required
				/>
				<p id="remote-machine-name-hint" className="text-pretty text-xs text-muted-foreground">
					{t("releaseUi.machineSetupForms.chooseANameYouLl")}
				</p>
				{hasError && (
					<p id="remote-machine-name-error" role="alert" className="text-pretty text-sm text-destructive">
						{t("settings.machineSetupForms.enterANonEmpty")}
					</p>
				)}
			</div>

			<div className="space-y-2">
				<p className="text-sm font-medium">{t("workflow.theMachineNeeds")}</p>
				<ul className="list-disc space-y-1 pl-5 text-sm text-pretty text-muted-foreground marker:text-muted-foreground/50">
					{requirements.map((requirement) => (
						<li key={requirement}>{requirement}</li>
					))}
				</ul>
				<p className="text-xs text-muted-foreground">
					{t("workflow.moreInThe")}{" "}
					<SetupGuideLink>{t("releaseUi.machineSetupForms.setupGuide")}</SetupGuideLink>.
				</p>
			</div>

			{failed && (
				<p role="alert" className="text-sm text-destructive">
					{t("settings.machineSetupForms.couldNotGetThe")}
				</p>
			)}

			<div className="flex justify-end gap-2 border-t pt-4">
				<Button asChild variant="secondary">
					<Link {...machinesLink}>{t("common.cancel")}</Link>
				</Button>
				<Button type="submit" variant="primary" loading={pending} disabled={!isValid}>
					{t("common.continue")}
					<ArrowRight className="ml-2 size-4" aria-hidden="true" />
				</Button>
			</div>
		</form>
	);
}
