import { translateForDocument, useTranslation } from "~/client/lib/i18n";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { listSourceMachinesOptions } from "~/client/api-client/@tanstack/react-query.gen";
import { Alert, AlertAction, AlertContent, AlertDescription } from "~/client/components/ui/alert";
import { Button } from "~/client/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "~/client/components/ui/form";
import { Input } from "~/client/components/ui/input";
import { useScrollToFormError } from "~/client/hooks/use-scroll-to-form-error";
import { isMachineAvailable } from "~/client/lib/machine-status";
import { cn } from "~/client/lib/utils";
import { MachineSelect } from "./machine-select";
import { MachineDirectoryBrowser } from "./machine-directory-browser";

const filesystemSourceSchema = z.object({
	name: z.string().trim().min(2).max(32),
	agentId: z.string().min(1, { error: () => translateForDocument("workflow.chooseAMachine") }),
	trustedRootId: z.string().min(1, { error: () => translateForDocument("workflow.chooseADirectory") }),
	relativePath: z
		.string()
		.nullable()
		.pipe(z.string({ error: () => translateForDocument("workflow.chooseADirectory") })),
});

export type FilesystemSourceValues = z.output<typeof filesystemSourceSchema>;

type Props = {
	formId: string;
	initialValues?: FilesystemSourceValues;
	onSubmit: (values: FilesystemSourceValues) => void;
};

export const AgentFilesystemSourceForm = ({ formId, initialValues, onSubmit }: Props) => {
	const { t } = useTranslation();
	const form = useForm<z.input<typeof filesystemSourceSchema>, unknown, FilesystemSourceValues>({
		resolver: zodResolver(filesystemSourceSchema),
		defaultValues: initialValues ?? { name: "", agentId: "", trustedRootId: "", relativePath: null },
	});
	const scrollToFirstError = useScrollToFormError();

	const machinesQuery = useQuery(listSourceMachinesOptions());

	const [agentId, trustedRootId] = useWatch({ control: form.control, name: ["agentId", "trustedRootId"] });
	const machines = machinesQuery.data ?? [];
	const machine = machines.find((item) => item.id === agentId);
	const backupRoots = machine?.trustedRoots.filter((item) => item.canBackup) ?? [];
	const machineIsOnline = machine !== undefined && isMachineAvailable(machine);

	return (
		<Form {...form}>
			<form id={formId} onSubmit={form.handleSubmit(onSubmit, scrollToFirstError)} className="space-y-4">
				<FormField
					control={form.control}
					name="name"
					render={({ field }) => (
						<FormItem>
							<FormLabel>{t("workflow.name")}</FormLabel>
							<FormControl>
								<Input {...field} placeholder={t("workflow.sourceName")} maxLength={32} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				{machinesQuery.isError && (
					<Alert variant="destructive">
						<AlertContent>
							<AlertDescription>{t("workflow.machinesCouldNotBeLoaded")}</AlertDescription>
						</AlertContent>
						<AlertAction>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => void machinesQuery.refetch()}
							>
								{t("workflow.retry")}
							</Button>
						</AlertAction>
					</Alert>
				)}
				{machinesQuery.isPending && (
					<p className="text-sm text-muted-foreground">{t("workflow.loadingMachines")}</p>
				)}

				{machinesQuery.isSuccess && (
					<>
						<FormField
							control={form.control}
							name="agentId"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{t("workflow.machine")}</FormLabel>
									<MachineSelect
										machines={machines}
										value={field.value}
										onValueChange={(value) => {
											field.onChange(value);
											form.setValue("trustedRootId", "");
											form.setValue("relativePath", null);
										}}
									/>
									<FormMessage />
								</FormItem>
							)}
						/>

						{(machines.length === 0 || (machine && backupRoots.length === 0)) && (
							<p className="text-sm text-muted-foreground">
								<span className={cn({ hidden: machines.length > 0 })}>
									{t("workflow.noMachinesAreConnectedYet")}
								</span>
								<span className={cn({ hidden: machines.length === 0 })}>
									{t("workflow.thisMachineDoesNotShareAny")} {machine?.name}
									{t("workflow.runDetails")} <code>sudo zerobyte-agent folders add</code>{" "}
									{t("workflow.toChooseFolders")}
								</span>{" "}
								<Link to="/settings/organization/machines" className="underline underline-offset-4">
									{t("workflow.manageMachines")}
								</Link>
							</p>
						)}

						{machine && backupRoots.length > 0 && (
							<FormField
								control={form.control}
								name="relativePath"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{t("workflow.directoryPath")}</FormLabel>
										<MachineDirectoryBrowser
											key={agentId}
											agentId={agentId}
											roots={backupRoots}
											value={
												trustedRootId && field.value !== null && field.value !== undefined
													? { rootId: trustedRootId, relativePath: field.value }
													: null
											}
											disabled={!machineIsOnline}
											onChange={({ rootId, relativePath }) => {
												form.setValue("trustedRootId", rootId);
												field.onChange(relativePath);
											}}
										/>
										<FormMessage />
									</FormItem>
								)}
							/>
						)}
					</>
				)}

				<p className="text-xs text-muted-foreground">
					{t("workflow.onlyFoldersSharedByTheMachine")}
					{initialValues && t("workflow.existingBackupSchedulesFollowALocation")}
				</p>
			</form>
		</Form>
	);
};
