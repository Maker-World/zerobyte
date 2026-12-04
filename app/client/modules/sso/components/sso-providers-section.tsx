import { useTranslation } from "~/client/lib/i18n";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { deleteSsoProviderMutation, getSsoSettingsOptions } from "~/client/api-client/@tanstack/react-query.gen";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "~/client/components/ui/alert-dialog";
import { Button } from "~/client/components/ui/button";
import { Input } from "~/client/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/client/components/ui/table";
import { getOrigin } from "~/client/functions/get-origin";
import { cn } from "~/client/lib/utils";
import { SettingsSection } from "~/client/modules/settings/components/settings-layout";
import { EditSsoProviderDialog } from "./edit-sso-provider-dialog";

export function SsoProvidersSection({ action }: { action?: ReactNode }) {
	const { t } = useTranslation();
	const originQuery = useServerFn(getOrigin);
	const { data } = useSuspenseQuery({ queryKey: ["app-origin"], queryFn: originQuery });

	const ssoSettingsQuery = useSuspenseQuery(getSsoSettingsOptions());
	const providers = ssoSettingsQuery.data.providers;

	const deleteProviderMutation = useMutation({
		...deleteSsoProviderMutation(),
		onSuccess: () => {
			toast.success(t("sso.ssoSettingsSection.ssoProviderDeleted"));
		},
		onError: (error) => {
			toast.error(t("sso.ssoSettingsSection.failedToDeleteProvider"), { description: error.message });
		},
	});

	return (
		<SettingsSection
			title={t("releaseUi.ssoProvidersSection.identityProviders")}
			description={t("releaseUi.ssoProvidersSection.oidcProvidersThatMembersOf")}
			action={action}
		>
			<div className="rounded-md border">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>{t("sso.ssoSettingsSection.providerId")}</TableHead>
							<TableHead>{t("sso.ssoSettingsSection.domain")}</TableHead>
							<TableHead>{t("sso.ssoSettingsSection.issuer")}</TableHead>
							<TableHead>{t("common.type")}</TableHead>
							<TableHead>{t("sso.ssoSettingsSection.callbackUrl")}</TableHead>
							<TableHead className="text-right">{t("common.actions")}</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{providers.map((provider) => (
							<TableRow key={provider.providerId}>
								<TableCell className="font-medium">
									<div className="flex items-center gap-2">{provider.providerId}</div>
								</TableCell>
								<TableCell>{provider.domain}</TableCell>
								<TableCell className="break-all">{provider.issuer}</TableCell>
								<TableCell>
									<div className="flex items-center gap-2">
										<span className="uppercase text-xs font-medium px-2 py-0.5 rounded border">
											{provider.type}
										</span>
									</div>
								</TableCell>
								<TableCell>
									<Input
										type="text"
										readOnly
										value={`${data}/api/auth/sso/callback/${provider.providerId}`}
										className="h-8 max-w-62.5 font-mono text-xs text-muted-foreground"
										onClick={(e) => e.currentTarget.select()}
									/>
								</TableCell>
								<TableCell className="text-right">
									{provider.type === "oidc" && (
										<EditSsoProviderDialog providerId={provider.providerId} />
									)}
									<AlertDialog>
										<AlertDialogTrigger asChild>
											<Button
												type="button"
												variant="ghost"
												size="icon"
												title={t("sso.ssoSettingsSection.deleteProvider")}
												loading={deleteProviderMutation.isPending}
												disabled={deleteProviderMutation.isPending}
											>
												<Trash2 className="h-4 w-4 text-destructive" />
											</Button>
										</AlertDialogTrigger>
										<AlertDialogContent>
											<AlertDialogHeader>
												<AlertDialogTitle>
													{t("sso.ssoSettingsSection.deleteSsoProvider")}
												</AlertDialogTitle>
												<AlertDialogDescription>
													{t("releaseUi.ssoProvidersSection.deleteConfirmation", {
														name: provider.providerId,
													})}
												</AlertDialogDescription>
											</AlertDialogHeader>
											<AlertDialogFooter>
												<AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
												<AlertDialogAction
													className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
													onClick={() =>
														deleteProviderMutation.mutate({
															path: { providerId: provider.providerId },
														})
													}
												>
													{t("settings.passkeysSection.delete")}
												</AlertDialogAction>
											</AlertDialogFooter>
										</AlertDialogContent>
									</AlertDialog>
								</TableCell>
							</TableRow>
						))}
						<TableRow className={cn({ hidden: providers.length > 0 })}>
							<TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
								{t("sso.ssoSettingsSection.noProvidersRegisteredYet")}
							</TableCell>
						</TableRow>
					</TableBody>
				</Table>
			</div>
		</SettingsSection>
	);
}
