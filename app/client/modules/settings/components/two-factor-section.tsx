import { useTranslation } from "~/client/lib/i18n";
import { useState } from "react";
import { Button } from "~/client/components/ui/button";
import { Badge } from "~/client/components/ui/badge";
import { TwoFactorSetupDialog } from "./two-factor-setup-dialog";
import { TwoFactorDisableDialog } from "./two-factor-disable-dialog";
import { BackupCodesDialog } from "./backup-codes-dialog";
import { SettingRow, SettingsSection } from "./settings-layout";

type TwoFactorSectionProps = {
	twoFactorEnabled?: boolean | null;
};

export const TwoFactorSection = ({ twoFactorEnabled }: TwoFactorSectionProps) => {
	const { t } = useTranslation();
	const [setupDialogOpen, setSetupDialogOpen] = useState(false);
	const [disableDialogOpen, setDisableDialogOpen] = useState(false);
	const [backupCodesDialogOpen, setBackupCodesDialogOpen] = useState(false);

	const handleSuccess = async () => {
		window.location.reload();
	};

	return (
		<>
			<SettingsSection
				title={t("releaseUi.twoFactorSection.twoFactorAuthentication")}
				description={t("releaseUi.twoFactorSection.requireACodeFromYour")}
			>
				<SettingRow
					label={t("releaseUi.twoFactorSection.authenticatorApp")}
					description={t("releaseUi.twoFactorSection.backupCodesLetYouSign")}
				>
					<div className="flex flex-wrap items-center gap-3">
						{twoFactorEnabled && (
							<Badge variant="outline" className="border-success/40 text-success">
								{t("settings.twoFactorSection.enabled")}
							</Badge>
						)}
						{!twoFactorEnabled && <Badge variant="secondary">{t("status.disabled")}</Badge>}

						{!twoFactorEnabled && (
							<Button onClick={() => setSetupDialogOpen(true)}>
								{t("settings.twoFactorSection.enable2fa")}
							</Button>
						)}
						{twoFactorEnabled && (
							<>
								<Button variant="outline" onClick={() => setBackupCodesDialogOpen(true)}>
									{t("settings.backupCodesDialog.backupCodes")}
								</Button>
								<Button variant="destructive" onClick={() => setDisableDialogOpen(true)}>
									{t("settings.twoFactorDisableDialog.disable2fa")}
								</Button>
							</>
						)}
					</div>
				</SettingRow>
			</SettingsSection>

			<TwoFactorSetupDialog open={setupDialogOpen} onOpenChange={setSetupDialogOpen} onSuccess={handleSuccess} />

			<TwoFactorDisableDialog
				open={disableDialogOpen}
				onOpenChange={setDisableDialogOpen}
				onSuccess={handleSuccess}
			/>

			<BackupCodesDialog open={backupCodesDialogOpen} onOpenChange={setBackupCodesDialogOpen} />
		</>
	);
};
