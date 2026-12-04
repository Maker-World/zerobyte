import { useTranslation } from "~/client/lib/i18n";
import { Input } from "~/client/components/ui/input";
import { useOrganizationContext } from "~/client/hooks/use-org-context";
import { SettingRow, SettingRows, SettingsPage, SettingsSection } from "../components/settings-layout";

export function OrganizationGeneralSettingsPage() {
	const { t } = useTranslation();
	const { activeOrganization } = useOrganizationContext();

	return (
		<SettingsPage>
			<SettingsSection title={t("releaseUi.organizationGeneral.organizationDetails")}>
				<SettingRows>
					<SettingRow label={t("common.name")}>
						<p className="text-sm text-muted-foreground">{activeOrganization.name}</p>
					</SettingRow>
					<SettingRow
						label={t("settings.settings.organizationId")}
						htmlFor="organization-id"
						description={t("releaseUi.organizationGeneral.identifiesThisOrganizationInApi")}
					>
						<Input
							id="organization-id"
							value={activeOrganization.id}
							readOnly
							className="w-full font-mono text-sm sm:w-80"
							onClick={(event) => event.currentTarget.select()}
						/>
					</SettingRow>
				</SettingRows>
			</SettingsSection>
		</SettingsPage>
	);
}
