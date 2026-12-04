import { useTranslation } from "~/client/lib/i18n";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { getUserSsoInvitationsOptions } from "~/client/api-client/@tanstack/react-query.gen";
import { startInvitationSsoVerification, type Options } from "~/client/api-client/sdk.gen";
import type { GetUserSsoInvitationsResponse, StartInvitationSsoVerificationData } from "~/client/api-client/types.gen";
import { Button } from "~/client/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/client/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/client/components/ui/table";
import { useTimeFormat } from "~/client/lib/datetime";
import { parseError } from "~/client/lib/errors";
import { cn } from "~/client/lib/utils";
import { startSsoSignIn } from "~/client/modules/sso/start-sso-sign-in";
import { SettingsPage, SettingsSection } from "../components/settings-layout";

type UserInvitation = GetUserSsoInvitationsResponse[number];
type VerifyInvitationVariables = Options<StartInvitationSsoVerificationData>;

type Props = {
	userEmail?: string | null;
};

export function InvitationsSettingsPage({ userEmail }: Props) {
	const { t, tDynamic } = useTranslation();
	const { formatDateTime } = useTimeFormat();
	const [selectedInvitationProviders, setSelectedInvitationProviders] = useState<Record<string, string>>({});

	const { data: pendingInvitations } = useSuspenseQuery(getUserSsoInvitationsOptions());

	const verifyInvitation = useMutation({
		mutationFn: async (variables: VerifyInvitationVariables) => {
			await startInvitationSsoVerification({ ...variables, throwOnError: true });

			return startSsoSignIn({
				providerId: variables.body.providerId,
				callbackURL: "/settings/invitations",
				loginHint: userEmail ?? undefined,
			});
		},
		onSuccess: (url) => {
			window.location.href = url;
		},
		onError: (error) => {
			toast.error(t("settings.pendingInvitationsSection.failedToStartSso"), {
				description: parseError(error)?.message,
			});
		},
	});

	const getSelectedInvitationProvider = (invitation: UserInvitation) => {
		return selectedInvitationProviders[invitation.id] ?? invitation.ssoProviders[0]?.providerId ?? "";
	};

	return (
		<SettingsPage>
			<SettingsSection
				title={t("releaseUi.orgInvitationsSection.invitations")}
				description={t("releaseUi.invitations.organizationsThatInvitedThisAccount")}
			>
				<div className="rounded-md border">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{t("settings.scopes.organization")}</TableHead>
								<TableHead>{t("settings.orgMembersSection.role")}</TableHead>
								<TableHead>{t("settings.apiKeysSection.expires")}</TableHead>
								<TableHead className="text-right">{t("common.actions")}</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{pendingInvitations.map((invitation) => {
								const providerId = getSelectedInvitationProvider(invitation);
								const hasMultipleProviders = invitation.ssoProviders.length > 1;
								const isVerifying =
									verifyInvitation.isPending &&
									verifyInvitation.variables?.path.invitationId === invitation.id;

								return (
									<TableRow key={invitation.id}>
										<TableCell className="font-medium">{invitation.organizationName}</TableCell>
										<TableCell className="uppercase">
											{tDynamic(`roles.${invitation.role}`, invitation.role)}
										</TableCell>
										<TableCell>{formatDateTime(new Date(invitation.expiresAt))}</TableCell>
										<TableCell className="text-right">
											<div className="flex justify-end gap-2">
												{hasMultipleProviders && (
													<Select
														value={providerId}
														onValueChange={(nextProviderId) =>
															setSelectedInvitationProviders((current) => ({
																...current,
																[invitation.id]: nextProviderId,
															}))
														}
													>
														<SelectTrigger
															className="h-9 w-40"
															aria-label={t(
																"settings.pendingInvitationsSection.ssoProvider",
															)}
														>
															<SelectValue />
														</SelectTrigger>
														<SelectContent>
															{invitation.ssoProviders.map((provider) => (
																<SelectItem
																	key={provider.providerId}
																	value={provider.providerId}
																>
																	{provider.providerId}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												)}
												<Button
													type="button"
													variant="outline"
													size="sm"
													title={t("settings.pendingInvitationsSection.verifyWithSso")}
													loading={isVerifying}
													disabled={!providerId || verifyInvitation.isPending}
													onClick={() =>
														verifyInvitation.mutate({
															path: { invitationId: invitation.id },
															body: { providerId },
														})
													}
												>
													<ShieldCheck size={16} className="mr-2" />
													{t("auth.verify")}
												</Button>
											</div>
										</TableCell>
									</TableRow>
								);
							})}
							<TableRow className={cn({ hidden: pendingInvitations.length > 0 })}>
								<TableCell colSpan={4} className="text-center text-sm text-muted-foreground">
									{t("settings.pendingInvitationsSection.noPendingInvitations")}
								</TableCell>
							</TableRow>
						</TableBody>
					</Table>
				</div>
			</SettingsSection>
		</SettingsPage>
	);
}
