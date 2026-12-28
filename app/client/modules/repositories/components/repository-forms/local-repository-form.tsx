import { useTranslation } from "~/client/lib/i18n";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import { AlertTriangle } from "lucide-react";
import { BUILT_IN_LOCAL_AGENT_ID } from "@zerobyte/contracts/backup-context";
import { usePermissions } from "~/client/hooks/use-permissions";
import { useQuery } from "@tanstack/react-query";
import {
	FormItem,
	FormLabel,
	FormDescription,
	FormField,
	FormControl,
	FormMessage,
} from "../../../../components/ui/form";
import { Input } from "../../../../components/ui/input";
import type { RepositoryFormValues } from "../create-repository-form";
import { listSourceMachinesOptions } from "~/client/api-client/@tanstack/react-query.gen";
import { FolderSelector } from "~/client/components/folder-selector";
import { isMachineAvailable } from "~/client/lib/machine-status";
import { MachineSelect } from "~/client/modules/volumes/components/machine-select";
import { MachineDirectoryBrowser } from "~/client/modules/volumes/components/machine-directory-browser";

type Props = {
	form: UseFormReturn<RepositoryFormValues>;
	exactPath: boolean;
	mode: "create" | "update";
	agentName?: string | null;
	repositoryBase: string;
};

export const LocalRepositoryForm = ({ form, exactPath, mode, repositoryBase, agentName }: Props) => {
	const { t } = useTranslation();
	const [agentId, trustedRootId] = useWatch({ control: form.control, name: ["agentId", "trustedRootId"] });

	const permissions = usePermissions();
	const onAnotherMachine = agentId !== undefined && agentId !== BUILT_IN_LOCAL_AGENT_ID;
	const selectMachine = mode === "create" && permissions.hasRuntimeFeature("remoteAgents");
	const machinesQuery = useQuery({ ...listSourceMachinesOptions(), enabled: selectMachine || onAnotherMachine });
	const machines = machinesQuery.data ?? [];
	const machine = machines.find((candidate) => candidate.id === agentId);

	const repositoryRoots = machine?.trustedRoots.filter((candidate) => candidate.canStoreRepository === true) ?? [];

	return (
		<>
			{selectMachine && (
				<FormField
					control={form.control}
					name="agentId"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("workflow.machine")}</FormLabel>
							<MachineSelect
								machines={machines}
								includeServer
								value={field.value ?? BUILT_IN_LOCAL_AGENT_ID}
								onValueChange={(value) => {
									field.onChange(value);
									form.setValue("trustedRootId", undefined);
									form.setValue("path", value === BUILT_IN_LOCAL_AGENT_ID ? repositoryBase : "");
									form.setValue("customPassword", undefined);
									form.clearErrors("path");
								}}
							/>
							<FormDescription>{t("workflow.localRepositoriesOnlyAcceptBackupsFrom")}</FormDescription>
							<FormMessage />
						</FormItem>
					)}
				/>
			)}

			{mode === "update" && (
				<FormItem>
					<FormLabel>{t("workflow.machine")}</FormLabel>
					<Input
						value={
							onAnotherMachine
								? (agentName ?? t("workflow.unavailableMachine"))
								: t("workflow.thisServer")
						}
						disabled
						readOnly
					/>
					<FormDescription>{t("workflow.theMachineThatStoresThisRepository")}</FormDescription>
				</FormItem>
			)}

			{onAnotherMachine && !machine && (
				<p className="text-sm text-muted-foreground">
					{machinesQuery.isLoading ? t("workflow.loadingMachine") : t("workflow.machineUnavailable")}
				</p>
			)}
			{machine && repositoryRoots.length === 0 && (
				<p className="text-sm text-muted-foreground">
					{t("workflow.noLocationOn")} {machine.name} {t("workflow.allowsRepositoriesRun")}{" "}
					<code>zerobyte-agent folders allow-repository</code> {t("workflow.orEnable")}{" "}
					<code>allowRepository</code> {t("workflow.in")} <code>ZEROBYTE_AGENT_ROOTS</code>{" "}
					{t("workflow.andRestartTheAgent")}
				</p>
			)}

			{(!onAnotherMachine || repositoryRoots.length > 0) && (
				<FormField
					control={form.control}
					name="path"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("workflow.directoryPath")}</FormLabel>
							{machine ? (
								<MachineDirectoryBrowser
									key={machine.id}
									agentId={machine.id}
									roots={repositoryRoots}
									value={
										trustedRootId && field.value
											? {
													rootId: trustedRootId,
													relativePath: field.value === "." ? "" : field.value,
												}
											: null
									}
									disabled={!isMachineAvailable(machine)}
									suffix={
										!exactPath && <span className="text-muted-foreground">/{"{unique-id}"}</span>
									}
									onChange={({ rootId, relativePath }) => {
										form.setValue("trustedRootId", rootId);
										field.onChange(relativePath || ".");
									}}
								/>
							) : (
								<FormControl>
									<FolderSelector
										value={field.value || repositoryBase}
										onChange={field.onChange}
										displayValue={
											<>
												{field.value || repositoryBase}
												{!exactPath && (
													<span className="text-muted-foreground">/{"{unique-id}"}</span>
												)}
											</>
										}
										webBrowser={{
											mode: "dialog",
											title: t("workflow.selectRepositoryDirectory"),
											description: t("workflow.chooseADirectoryFromTheFilesystem"),
											warning: {
												title: (
													<>
														<AlertTriangle className="h-5 w-5 text-yellow-500" />
														{t("workflow.importantHostMountRequired")}
													</>
												),
												description: (
													<>
														<div>{t("workflow.whenSelectingACustomPathEnsure")}</div>
														<div className="font-medium">
															{t("workflow.ifThePathIsNotA")}
														</div>
														<div className="text-sm text-muted-foreground">
															{t("workflow.theDefaultPath")}{" "}
															<code className="bg-muted px-1 rounded">
																{repositoryBase}
															</code>{" "}
															{t("workflow.isSafeToUseIfYou")}
														</div>
													</>
												),
												continueLabel: t("workflow.iUnderstandContinue"),
											},
										}}
									/>
								</FormControl>
							)}
							<FormDescription>
								{exactPath
									? t("workflow.theExactPathToYourExisting")
									: t("workflow.aUniqueSubdirectoryWillBeCreated")}
							</FormDescription>
							<FormMessage />
						</FormItem>
					)}
				/>
			)}
		</>
	);
};
