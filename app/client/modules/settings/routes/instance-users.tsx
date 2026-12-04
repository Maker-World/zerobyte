import { useTranslation } from "~/client/lib/i18n";
import { CreateUserDialog } from "../components/create-user-dialog";
import { SettingsPage, SettingsSection } from "../components/settings-layout";
import { UserManagement } from "../components/user-management";

type Props = {
	currentUser: { id: string } | undefined | null;
};

export function InstanceUsersSettingsPage({ currentUser }: Props) {
	const { t } = useTranslation();
	return (
		<SettingsPage>
			<SettingsSection
				title={t("releaseUi.instanceUsers.users")}
				description={t("releaseUi.instanceUsers.everyAccountOnThisZerobyte")}
				action={<CreateUserDialog />}
			>
				<UserManagement currentUser={currentUser} />
			</SettingsSection>
		</SettingsPage>
	);
}
