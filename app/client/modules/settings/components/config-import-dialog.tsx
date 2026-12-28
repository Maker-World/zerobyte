import { useTranslation } from "~/client/lib/i18n";
import { useMutation } from "@tanstack/react-query";
import { AlertTriangle, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { importConfigMutation } from "~/client/api-client/@tanstack/react-query.gen";
import { Alert, AlertDescription, AlertTitle } from "~/client/components/ui/alert";
import { Button } from "~/client/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "~/client/components/ui/dialog";
import { Input } from "~/client/components/ui/input";
import { Label } from "~/client/components/ui/label";
import { SecretInput } from "~/client/components/ui/secret-input";
import { useOrganizationContext } from "~/client/hooks/use-org-context";
import { usePermissions } from "~/client/hooks/use-permissions";
import { parseError } from "~/client/lib/errors";
import {
	CONFIG_TRANSFER_MAX_FILE_BYTES,
	CONFIG_TRANSFER_PASSPHRASE_MAX_LENGTH,
	CONFIG_TRANSFER_PASSPHRASE_MIN_LENGTH,
} from "~/lib/config-transfer";

const CONFIRMATION = "ERASE AND IMPORT";

type ImportTarget = { id: string; name: string };

export function ConfigImportDialog() {
	const permissions = usePermissions();
	const { activeOrganization } = useOrganizationContext();

	const canImport = permissions.can("recoveryKey.download");

	if (!canImport || permissions.activeOrganizationId !== activeOrganization.id) return null;

	return <OrganizationConfigImportDialog key={activeOrganization.id} organization={activeOrganization} />;
}

function OrganizationConfigImportDialog({ organization }: { organization: ImportTarget }) {
	const { t } = useTranslation();
	const permissions = usePermissions();

	const [target, setTarget] = useState<ImportTarget | null>(null);
	const [importFile, setImportFile] = useState<File | null>(null);
	const [exportPassphrase, setExportPassphrase] = useState("");
	const [confirmation, setConfirmation] = useState("");

	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [importResult, setImportResult] = useState<{ target: ImportTarget; warnings: string[] } | null>(null);

	const busy = useRef(false);
	const canImport = permissions.can("recoveryKey.download");

	const importConfig = useMutation(importConfigMutation());

	const clearInputs = () => {
		setImportFile(null);
		setExportPassphrase("");
		setConfirmation("");
		setError(null);
	};

	const handleOpenChange = (nextOpen: boolean) => {
		if (busy.current) return;

		clearInputs();
		setTarget(nextOpen ? { id: organization.id, name: organization.name } : null);
	};

	const handleImport = async () => {
		if (busy.current || !canImport || !target || confirmation !== CONFIRMATION) return;

		if (!importFile || !importFile.name.toLowerCase().endsWith(".zbex")) {
			setError(t("workflow.chooseAnEncryptedZerobyteExportFile"));
			return;
		}

		if (importFile.size > CONFIG_TRANSFER_MAX_FILE_BYTES) {
			setError(t("workflow.exportFileIsTooLargeThe"));
			return;
		}

		if (
			exportPassphrase.length < CONFIG_TRANSFER_PASSPHRASE_MIN_LENGTH ||
			exportPassphrase.length > CONFIG_TRANSFER_PASSPHRASE_MAX_LENGTH
		) {
			setError(
				t("workflow.exportPassphraseMustBeBetweenMin", {
					min: CONFIG_TRANSFER_PASSPHRASE_MIN_LENGTH,
					max: CONFIG_TRANSFER_PASSPHRASE_MAX_LENGTH,
				}),
			);
			return;
		}

		busy.current = true;
		setPending(true);
		setError(null);

		try {
			const encryptedConfig = await importFile.text();
			const result = await importConfig.mutateAsync({
				body: { encryptedConfig, exportPassphrase, replaceExisting: true, expectedOrganizationId: target.id },
			});

			setImportResult({ target, warnings: result.warnings });
			clearInputs();
			setTarget(null);
		} catch (cause) {
			setError(parseError(cause)?.message || t("workflow.failedToImportConfigurationPleaseTry"));
			setConfirmation("");
		} finally {
			busy.current = false;
			setPending(false);
		}
	};

	if (!canImport) return null;

	return (
		<div className="space-y-4">
			<Dialog open={target !== null} onOpenChange={handleOpenChange}>
				<DialogTrigger asChild>
					<Button variant="outline">
						<Upload className="mr-2 size-4" />
						{t("workflow.importEncryptedConfig")}
					</Button>
				</DialogTrigger>
				<DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto" showCloseButton={!pending}>
					<DialogHeader>
						<DialogTitle>{t("workflow.replaceConfigurationFor", { name: target?.name })}</DialogTitle>
						<DialogDescription>{t("workflow.stopActiveTasksAndUnmountNetwork")}</DialogDescription>
					</DialogHeader>

					<Alert variant="destructive">
						<AlertTriangle />
						<AlertTitle>{t("workflow.thisPermanentlyErasesTheCurrentConfiguration")}</AlertTitle>
						<AlertDescription>{t("workflow.remoteMachinesWillDisconnectAndNeed")}</AlertDescription>
					</Alert>

					<form onSubmit={(event) => event.preventDefault()} className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="settings-config-file">{t("workflow.encryptedExportFileZbex")}</Label>
							<Input
								id="settings-config-file"
								type="file"
								accept=".zbex"
								onChange={(event) => setImportFile(event.target.files?.[0] ?? null)}
								disabled={pending}
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="settings-export-passphrase">{t("workflow.exportPassphrase")}</Label>
							<SecretInput
								recognizeReferences={false}
								id="settings-export-passphrase"
								value={exportPassphrase}
								onChange={setExportPassphrase}
								autoComplete="off"
								minLength={CONFIG_TRANSFER_PASSPHRASE_MIN_LENGTH}
								maxLength={CONFIG_TRANSFER_PASSPHRASE_MAX_LENGTH}
								disabled={pending}
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="settings-import-confirmation">
								{t("workflow.type", { confirmation: CONFIRMATION })}
							</Label>
							<Input
								id="settings-import-confirmation"
								value={confirmation}
								onChange={(event) => setConfirmation(event.target.value)}
								autoComplete="off"
								disabled={pending}
							/>
						</div>

						{error && (
							<Alert variant="destructive">
								<AlertTitle>{t("workflow.configurationWasNotImported")}</AlertTitle>
								<AlertDescription>{error}</AlertDescription>
							</Alert>
						)}

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => handleOpenChange(false)}
								disabled={pending}
							>
								{t("workflow.cancel")}
							</Button>
							<Button
								type="button"
								variant="destructive"
								onClick={handleImport}
								disabled={confirmation !== CONFIRMATION}
								loading={pending}
							>
								{t("workflow.eraseAndImport")}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			{importResult !== null && (
				<Alert variant={importResult.warnings.length ? "warning" : "default"}>
					<AlertTitle>
						{t("workflow.configurationImportedFor", { name: importResult.target.name })}
					</AlertTitle>
					<AlertDescription className="space-y-2">
						<p>{t("workflow.reviewSourcesAndSchedulesThenDownload")}</p>
						{importResult.warnings.length > 0 && (
							<ul className="list-disc pl-5">
								{importResult.warnings.map((warning, index) => (
									<li key={`${index}-${warning}`}>{warning}</li>
								))}
							</ul>
						)}
					</AlertDescription>
				</Alert>
			)}
		</div>
	);
}
