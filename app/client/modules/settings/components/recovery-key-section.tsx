import { useTranslation } from "~/client/lib/i18n";
import { ConfigExportDialog } from "./config-export-dialog";
import { RecoveryKeyDownloadDialog } from "./recovery-key-download-dialog";
import { SettingRow, SettingsSection } from "./settings-layout";

type Props = {
	passwordAuthSupported: boolean;
	hasPassword: boolean;
};

export function RecoveryKeySection({ passwordAuthSupported, hasPassword }: Props) {
	const { t } = useTranslation();
	return (
		<SettingsSection
			title={t("releaseUi.recoveryKeySection.recoveryKey")}
			description={t("releaseUi.recoveryKeySection.theEncryptionPasswordResticUses")}
		>
			<SettingRow
				label={t("releaseUi.recoveryKeySection.recoveryKeyFile")}
				description={t("releaseUi.recoveryKeySection.storeItInAPassword")}
			>
				<RecoveryKeyDownloadDialog passwordAuthSupported={passwordAuthSupported} hasPassword={hasPassword} />
			</SettingRow>
		</SettingsSection>
	);
}

export function ConfigExportSection({ passwordAuthSupported, hasPassword }: Props) {
	const { t } = useTranslation();
	return (
		<SettingsSection
			title={t("releaseUi.recoveryKeySection.configurationExport")}
			description={t("releaseUi.recoveryKeySection.aPortableEncryptedCopyOf")}
		>
			<SettingRow
				label={t("releaseUi.recoveryKeySection.encryptedExport")}
				description={t("releaseUi.recoveryKeySection.importItDuringOnboardingOn")}
			>
				<ConfigExportDialog hasPassword={hasPassword} passwordAuthSupported={passwordAuthSupported} />
			</SettingRow>
		</SettingsSection>
	);
}
