import { useTranslation } from "~/client/lib/i18n";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
	getPasswordLoginStatusOptions,
	getRegistrationStatusOptions,
	setPasswordLoginStatusMutation,
	setRegistrationStatusMutation,
} from "~/client/api-client/@tanstack/react-query.gen";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "~/client/components/ui/alert-dialog";
import { Switch } from "~/client/components/ui/switch";
import { usePermissions } from "~/client/hooks/use-permissions";
import { parseError } from "~/client/lib/errors";
import { SettingRow, SettingRows, SettingsPage, SettingsSection } from "../components/settings-layout";

export function InstanceAuthenticationSettingsPage() {
	const { t } = useTranslation();
	const permissions = usePermissions();

	return (
		<SettingsPage>
			{permissions.can("registration.manage") && (
				<SettingsSection title={t("releaseUi.instanceAuthentication.signUp")}>
					<RegistrationSetting />
				</SettingsSection>
			)}

			<SettingsSection title={t("releaseUi.instanceAuthentication.signInMethods")}>
				<SettingRows>
					{permissions.can("passwordLogin.manage") && <PasswordLoginSetting />}
					<SettingRow
						label={t("releaseUi.ssoAccountLinkSection.singleSignOn")}
						description={t("releaseUi.instanceAuthentication.identityProvidersAreRegisteredPer")}
					>
						{permissions.can("sso.manage") && (
							<Link to="/settings/organization/sso" className="text-sm underline underline-offset-4">
								{t("releaseUi.instanceAuthentication.organizationSingleSignOn")}
							</Link>
						)}
					</SettingRow>
				</SettingRows>
			</SettingsSection>
		</SettingsPage>
	);
}

function RegistrationSetting() {
	const { t } = useTranslation();
	const registrationStatus = useSuspenseQuery(getRegistrationStatusOptions());

	const updateRegistrationStatus = useMutation({
		...setRegistrationStatusMutation(),
		onSuccess: () => {
			toast.success(t("settings.instanceSettings.registrationSettingsUpdated"));
		},
		onError: (error) => {
			toast.error(t("settings.instanceSettings.failedToUpdateRegistration"), {
				description: parseError(error)?.message,
			});
		},
	});

	return (
		<SettingRow
			label={t("releaseUi.instanceAuthentication.newUserRegistrations")}
			htmlFor="enable-registrations"
			description={t("releaseUi.instanceAuthentication.whenEnabledAnyoneWhoCan")}
		>
			<Switch
				id="enable-registrations"
				checked={registrationStatus.data.enabled}
				onCheckedChange={(checked) => updateRegistrationStatus.mutate({ body: { enabled: checked } })}
				disabled={updateRegistrationStatus.isPending}
			/>
		</SettingRow>
	);
}

function PasswordLoginSetting() {
	const { t } = useTranslation();
	const [showDisableConfirmation, setShowDisableConfirmation] = useState(false);

	const passwordLoginStatus = useSuspenseQuery(getPasswordLoginStatusOptions());

	const updatePasswordLoginStatus = useMutation({
		...setPasswordLoginStatusMutation(),
		onSuccess: () => {
			toast.success(t("settings.instanceSettings.loginSettingsUpdated"));
		},
		onError: (error) => {
			toast.error(t("settings.instanceSettings.failedToUpdateLogin"), {
				description: parseError(error)?.message,
			});
		},
	});

	const setPasswordLoginDisabled = (disabled: boolean) => {
		updatePasswordLoginStatus.mutate({ body: { disabled } });
	};

	const handleCheckedChange = (checked: boolean) => {
		if (checked) {
			setPasswordLoginDisabled(false);
			return;
		}

		setShowDisableConfirmation(true);
	};

	return (
		<>
			<SettingRow
				label={t("releaseUi.instanceAuthentication.passwordLogin")}
				htmlFor="enable-password-login"
				description={t("releaseUi.instanceAuthentication.whenDisabledTheUsernameAnd")}
			>
				<Switch
					id="enable-password-login"
					checked={!passwordLoginStatus.data.disabled}
					onCheckedChange={handleCheckedChange}
					disabled={updatePasswordLoginStatus.isPending}
				/>
			</SettingRow>

			<AlertDialog open={showDisableConfirmation} onOpenChange={setShowDisableConfirmation}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>{t("settings.instanceSettings.disablePasswordLogin")}</AlertDialogTitle>
						<AlertDialogDescription>
							If you do not have SSO or a passkey configured, disabling password login can lock you out of
							this instance. You can recover by running&nbsp;
							<code>docker exec -it zerobyte bun run cli enable-password-login</code> on the server.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
						<AlertDialogAction onClick={() => setPasswordLoginDisabled(true)}>
							{t("settings.instanceSettings.disablePasswordLogin2")}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
