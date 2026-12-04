import { useTranslation } from "~/client/lib/i18n";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Ban, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { deleteSsoInvitationMutation, getSsoSettingsOptions } from "~/client/api-client/@tanstack/react-query.gen";
import { Alert, AlertDescription } from "~/client/components/ui/alert";
import { Button } from "~/client/components/ui/button";
import { Input } from "~/client/components/ui/input";
import { Label } from "~/client/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/client/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/client/components/ui/table";
import { useOrganizationContext } from "~/client/hooks/use-org-context";
import { authClient } from "~/client/lib/auth-client";
import { useTimeFormat } from "~/client/lib/datetime";
import { cn } from "~/client/lib/utils";
import { SettingsSection } from "./settings-layout";

type InvitationRole = "member" | "admin" | "owner";

export function OrgInvitationsSection() {
	const { t } = useTranslation();
	const { formatDateWithMonth } = useTimeFormat();
	const { activeOrganization } = useOrganizationContext();

	const [inviteEmail, setInviteEmail] = useState("");
	const [inviteRole, setInviteRole] = useState<InvitationRole>("member");

	const ssoSettingsQuery = useSuspenseQuery(getSsoSettingsOptions());
	const invitations = ssoSettingsQuery.data.invitations;
	const hasProviders = ssoSettingsQuery.data.providers.length > 0;

	const inviteMemberMutation = useMutation({
		mutationFn: async () => {
			if (!activeOrganization) {
				throw new Error("No active organization found in session");
			}

			const normalizedEmail = inviteEmail.trim().toLowerCase();
			if (!normalizedEmail) {
				throw new Error("Email is required");
			}

			const { error } = await authClient.organization.inviteMember({
				email: normalizedEmail,
				role: inviteRole,
				organizationId: activeOrganization.id,
			});

			if (error) {
				throw error;
			}
		},
		onSuccess: () => {
			toast.success(t("sso.ssoSettingsSection.invitationCreated"));
			setInviteEmail("");
			setInviteRole("member");
		},
		onError: (error) => {
			toast.error(t("sso.ssoSettingsSection.failedToCreateInvitation"), { description: error.message });
		},
	});

	const cancelInvitationMutation = useMutation({
		mutationFn: async (invitationId: string) => {
			const { error } = await authClient.organization.cancelInvitation({ invitationId });
			if (error) {
				throw error;
			}
		},
		onSuccess: () => {
			toast.success(t("sso.ssoSettingsSection.invitationCancelled"));
		},
		onError: (error) => {
			toast.error(t("sso.ssoSettingsSection.failedToCancelInvitation"), { description: error.message });
		},
	});

	const deleteInvitationMutation = useMutation({
		...deleteSsoInvitationMutation(),
		onSuccess: () => {
			toast.success(t("sso.ssoSettingsSection.invitationDeleted"));
		},
		onError: (error) => {
			toast.error(t("sso.ssoSettingsSection.failedToDeleteInvitation"), { description: error.message });
		},
	});

	return (
		<SettingsSection
			title={t("releaseUi.orgInvitationsSection.invitations")}
			description={t("releaseUi.orgInvitationsSection.invitedPeopleJoinBySigning")}
			contentClassName="space-y-4"
		>
			{!hasProviders && (
				<Alert variant="warning">
					<AlertDescription>
						{t("releaseUi.orgInvitationsSection.noIdentityProviderIsRegistered")}{" "}
						<Link to="/settings/organization/sso" className="underline underline-offset-4">
							{t("releaseUi.orgInvitationsSection.setUpSingleSignOn")}
						</Link>
					</AlertDescription>
				</Alert>
			)}

			<div className="grid gap-3 @md:grid-cols-[minmax(0,1fr)_180px_auto]">
				<div className="space-y-2">
					<Label htmlFor="invite-email">{t("auth.email")}</Label>
					<Input
						id="invite-email"
						type="email"
						value={inviteEmail}
						onChange={(event) => setInviteEmail(event.target.value)}
						placeholder="teammate@example.com"
						disabled={!activeOrganization || inviteMemberMutation.isPending}
					/>
				</div>

				<div className="space-y-2">
					<Label htmlFor="invite-role">{t("settings.orgMembersSection.role")}</Label>
					<Select
						value={inviteRole}
						onValueChange={(value) => setInviteRole(value as InvitationRole)}
						disabled={!activeOrganization || inviteMemberMutation.isPending}
					>
						<SelectTrigger id="invite-role">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="member">{t("roles.member")}</SelectItem>
							<SelectItem value="admin">{t("roles.admin")}</SelectItem>
							<SelectItem value="owner">{t("roles.owner")}</SelectItem>
						</SelectContent>
					</Select>
				</div>

				<div className="flex items-end">
					<Button
						type="button"
						loading={inviteMemberMutation.isPending}
						onClick={() => inviteMemberMutation.mutate()}
						disabled={!activeOrganization}
					>
						{t("sso.ssoSettingsSection.invite")}
					</Button>
				</div>
			</div>

			<div className="rounded-md border">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>{t("auth.email")}</TableHead>
							<TableHead>{t("settings.orgMembersSection.role")}</TableHead>
							<TableHead>{t("common.status")}</TableHead>
							<TableHead>{t("settings.apiKeysSection.expires")}</TableHead>
							<TableHead className="text-right">{t("common.actions")}</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{invitations.map((invitation) => (
							<TableRow key={invitation.id}>
								<TableCell className="font-medium">{invitation.email}</TableCell>
								<TableCell className="uppercase">{invitation.role}</TableCell>
								<TableCell>
									<span
										className={cn(`text-xs font-medium px-2 py-0.5 rounded border`, {
											"bg-primary/10 border-primary/20": invitation.status === "pending",
											"bg-muted border-muted-foreground/20": invitation.status !== "pending",
										})}
									>
										{invitation.status}
									</span>
								</TableCell>
								<TableCell>{formatDateWithMonth(invitation.expiresAt)}</TableCell>
								<TableCell className="text-right">
									<Button
										type="button"
										variant="ghost"
										size="icon"
										title={t("sso.ssoSettingsSection.cancelInvitation")}
										loading={cancelInvitationMutation.isPending}
										disabled={cancelInvitationMutation.isPending}
										onClick={() => cancelInvitationMutation.mutate(invitation.id)}
										className={cn({ hidden: invitation.status !== "pending" })}
									>
										<Ban className="h-4 w-4" />
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										title={t("sso.ssoSettingsSection.deleteInvitation")}
										loading={deleteInvitationMutation.isPending}
										disabled={deleteInvitationMutation.isPending}
										onClick={() =>
											deleteInvitationMutation.mutate({
												path: { invitationId: invitation.id },
											})
										}
										className={cn({ hidden: invitation.status === "pending" })}
									>
										<Trash2 className="h-4 w-4 text-destructive" />
									</Button>
								</TableCell>
							</TableRow>
						))}
						<TableRow className={cn({ hidden: invitations.length > 0 })}>
							<TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
								{t("sso.ssoSettingsSection.noInvitationsYet")}
							</TableCell>
						</TableRow>
					</TableBody>
				</Table>
			</div>
		</SettingsSection>
	);
}
