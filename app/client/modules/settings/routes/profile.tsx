import { useTranslation } from "~/client/lib/i18n";
import type { AppContext } from "~/context";
import { SettingRow, SettingRows, SettingsPage, SettingsSection } from "../components/settings-layout";

type Props = {
	user: AppContext["user"];
};

export function ProfileSettingsPage({ user }: Props) {
	const { t } = useTranslation();
	return (
		<SettingsPage>
			<SettingsSection
				title={t("releaseUi.profile.accountDetails")}
				description={t("releaseUi.profile.setWhenTheAccountWas")}
			>
				<SettingRows>
					<SettingRow label={t("common.name")}>
						<p className="text-sm text-muted-foreground">{user?.name}</p>
					</SettingRow>
					<SettingRow label={t("auth.username")}>
						<p className="font-mono text-sm text-muted-foreground">{user?.username}</p>
					</SettingRow>
					<SettingRow label={t("auth.email")}>
						<p className="text-sm break-all text-muted-foreground">{user?.email}</p>
					</SettingRow>
				</SettingRows>
			</SettingsSection>
		</SettingsPage>
	);
}
