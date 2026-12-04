import { useTranslation } from "~/client/lib/i18n";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "~/client/components/ui/button";
import { Input } from "~/client/components/ui/input";
import { Label } from "~/client/components/ui/label";
import { authClient } from "~/client/lib/auth-client";
import { logger } from "~/client/lib/logger";
import { SettingsSection } from "./settings-layout";

const MINIMUM_PASSWORD_LENGTH = 8;

export function ChangePasswordSection() {
	const { t } = useTranslation();
	const navigate = useNavigate();

	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [isChangingPassword, setIsChangingPassword] = useState(false);

	const handleLogout = async () => {
		await authClient.signOut({
			fetchOptions: {
				onSuccess: () => {
					void navigate({ to: "/login", replace: true });
				},
				onError: ({ error }) => {
					logger.error(error);
					toast.error(t("layout.logoutFailed"), { description: error.message });
				},
			},
		});
	};

	const handleChangePassword = async (event: React.SubmitEvent) => {
		event.preventDefault();

		if (newPassword !== confirmPassword) {
			toast.error(t("auth.passwordsDoNotMatch"));
			return;
		}
		if (newPassword.length < MINIMUM_PASSWORD_LENGTH) {
			toast.error(
				t("releaseUi.changePasswordSection.passwordMustBeAtLeast", { length: MINIMUM_PASSWORD_LENGTH }),
			);
			return;
		}

		await authClient.changePassword({
			newPassword,
			currentPassword,
			revokeOtherSessions: true,
			fetchOptions: {
				onSuccess: () => {
					toast.success(t("settings.settings.passwordChangedSuccessfullyYou"));
					setTimeout(() => {
						void handleLogout();
					}, 1500);
				},
				onError: ({ error }) => {
					toast.error(t("settings.settings.failedToChangePassword"), { description: error.message });
				},
				onRequest: () => {
					setIsChangingPassword(true);
				},
				onResponse: () => {
					setIsChangingPassword(false);
				},
			},
		});
	};

	return (
		<SettingsSection
			title={t("auth.password")}
			description={t("releaseUi.changePasswordSection.changingYourPasswordSignsYou")}
		>
			<form onSubmit={handleChangePassword} className="max-w-md space-y-4">
				<div className="space-y-2">
					<Label htmlFor="current-password">{t("settings.apiKeysSection.currentPassword")}</Label>
					<Input
						id="current-password"
						type="password"
						autoComplete="current-password"
						value={currentPassword}
						onChange={(event) => setCurrentPassword(event.target.value)}
						required
					/>
				</div>
				<div className="space-y-2">
					<Label htmlFor="new-password">{t("releaseUi.changePasswordSection.newPassword")}</Label>
					<Input
						id="new-password"
						type="password"
						autoComplete="new-password"
						value={newPassword}
						onChange={(event) => setNewPassword(event.target.value)}
						required
						minLength={MINIMUM_PASSWORD_LENGTH}
					/>
					<p className="text-xs text-muted-foreground">
						Must be at least {MINIMUM_PASSWORD_LENGTH} characters long
					</p>
				</div>
				<div className="space-y-2">
					<Label htmlFor="confirm-password">{t("releaseUi.changePasswordSection.confirmNewPassword")}</Label>
					<Input
						id="confirm-password"
						type="password"
						autoComplete="new-password"
						value={confirmPassword}
						onChange={(event) => setConfirmPassword(event.target.value)}
						required
						minLength={MINIMUM_PASSWORD_LENGTH}
					/>
				</div>

				<Button type="submit" variant="primary" loading={isChangingPassword}>
					{t("releaseUi.changePasswordSection.changePassword")}
				</Button>
			</form>
		</SettingsSection>
	);
}
