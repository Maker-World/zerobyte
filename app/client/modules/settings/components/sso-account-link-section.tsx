import { type TFunction, useTranslation } from "~/client/lib/i18n";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useRef, useState, type RefObject } from "react";
import { toast } from "sonner";
import {
	confirmSsoAccountLinkMutation,
	getSsoAccountLinkConfirmationOptions,
	getSsoAccountLinkProvidersOptions,
	startSsoAccountLinkMutation,
	unlinkSsoAccountMutation,
} from "~/client/api-client/@tanstack/react-query.gen";
import { Alert, AlertDescription } from "~/client/components/ui/alert";
import { Button } from "~/client/components/ui/button";
import { parseError } from "~/client/lib/errors";
import { ConfirmActionDialog } from "./confirm-action-dialog";
import { SettingsSection } from "./settings-layout";

function getLinkFailureMessage(t: TFunction, error?: string) {
	switch (error) {
		case "SSO_LINK_ALREADY_LINKED":
			return t("releaseUi.ssoAccountLinkSection.thisProviderAccountIsAlready");
		case "EMAIL_NOT_VERIFIED":
		case "email_not_verified":
			return t("releaseUi.ssoAccountLinkSection.verifyYourEmailAtThe");
		case "SSO_LINK_UNAVAILABLE":
			return t("releaseUi.ssoAccountLinkSection.thisLinkAttemptIsUnavailable");
		case "invalid_provider":
		case "discovery_failed":
			return t("releaseUi.ssoAccountLinkSection.zerobyteCouldNotCompleteSign");
		default:
			return undefined;
	}
}

export function SsoAccountLinkSection() {
	const { t } = useTranslation();
	const { ssoLink } = useSearch({ from: "/(dashboard)/settings/security" });
	const navigate = useNavigate({ from: "/settings/security" });
	const sectionHeading = useRef<HTMLHeadingElement>(null);

	const { data: providers, isError } = useQuery(getSsoAccountLinkProvidersOptions());

	function dismissConfirmation() {
		void navigate({
			search: (search) => ({ ...search, ssoLink: undefined }),
			replace: true,
		});
	}

	const startLink = useMutation({
		...startSsoAccountLinkMutation(),
		onSuccess: ({ url }) => {
			window.location.assign(url);
		},
		onError: (error) => {
			toast.error(t("releaseUi.ssoAccountLinkSection.couldNotStartSsoLinking"), {
				description: parseError(error)?.message,
			});
		},
	});

	if (!providers?.length && !isError && !ssoLink) return null;

	return (
		<SettingsSection
			title={t("releaseUi.ssoAccountLinkSection.singleSignOn")}
			description={t("releaseUi.ssoAccountLinkSection.linkAProviderYouTrust")}
			headingRef={sectionHeading}
			contentClassName="space-y-3"
		>
			{ssoLink?.kind === "failed" && <SsoLinkFailure code={ssoLink.code} description={ssoLink.description} />}
			{ssoLink?.kind === "confirm" && (
				<SsoLinkConfirmation
					key={ssoLink.linkId}
					linkId={ssoLink.linkId}
					onDismiss={dismissConfirmation}
					returnFocusRef={sectionHeading}
				/>
			)}
			{isError && <p role="alert">{t("releaseUi.ssoAccountLinkSection.couldNotLoadSsoProviders")}</p>}
			{providers?.map((provider) => (
				<div
					key={provider.providerId}
					className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
				>
					<div className="min-w-0">
						<div className="font-medium">{provider.providerId}</div>
						<div className="break-all text-sm text-muted-foreground">{provider.issuer}</div>
					</div>
					{provider.linked ? (
						<div className="flex items-center gap-3">
							<span className="text-sm text-muted-foreground">
								{t("releaseUi.ssoAccountLinkSection.linked")}
							</span>
							<UnlinkSsoAccountButton providerId={provider.providerId} sectionHeading={sectionHeading} />
						</div>
					) : (
						<Button
							type="button"
							size="sm"
							variant="outline"
							disabled={startLink.isPending}
							loading={
								startLink.isPending && startLink.variables?.body.providerId === provider.providerId
							}
							onClick={() => startLink.mutate({ body: { providerId: provider.providerId } })}
						>
							{t("releaseUi.ssoAccountLinkSection.linkSso")}
						</Button>
					)}
				</div>
			))}
		</SettingsSection>
	);
}

function UnlinkSsoAccountButton({
	providerId,
	sectionHeading,
}: {
	providerId: string;
	sectionHeading: RefObject<HTMLElement | null>;
}) {
	const { t } = useTranslation();
	const [open, setOpen] = useState(false);
	const triggerRef = useRef<HTMLButtonElement>(null);

	const unlink = useMutation({
		...unlinkSsoAccountMutation(),
		onSuccess: () => {
			setOpen(false);
			toast.success(t("releaseUi.ssoAccountLinkSection.ssoProviderUnlinked"));
		},
	});

	return (
		<>
			<Button
				ref={triggerRef}
				type="button"
				size="sm"
				variant="outline"
				aria-label={t("releaseUi.ssoAccountLinkSection.unlink", { name: providerId })}
				onClick={() => {
					unlink.reset();
					setOpen(true);
				}}
			>
				Unlink
			</Button>
			<ConfirmActionDialog
				open={open}
				onOpenChange={setOpen}
				title={`Unlink ${providerId}?`}
				description={t("releaseUi.ssoAccountLinkSection.thisRemovesTheProviderAs")}
				confirmLabel={t("releaseUi.ssoAccountLinkSection.unlinkProvider")}
				variant="destructive"
				pending={unlink.isPending}
				disabled={unlink.isPending}
				lockDismissal={unlink.isPending}
				error={
					unlink.error
						? (parseError(unlink.error)?.message ??
							t("releaseUi.ssoAccountLinkSection.couldNotUnlinkThisProvider"))
						: null
				}
				returnFocusRef={triggerRef}
				getFallbackFocus={() => sectionHeading.current}
				onConfirm={() => unlink.mutate({ path: { providerId } })}
			/>
		</>
	);
}

function SsoLinkFailure({ code, description }: { code?: string; description?: string }) {
	const { t } = useTranslation();
	const message = getLinkFailureMessage(t, code);

	return (
		<Alert variant="destructive">
			<AlertDescription>
				<p>{message ?? "SSO linking failed. Start a new link and try again."}</p>
				{!message && (code || description) && (
					<div className="mt-2 space-y-1 [overflow-wrap:anywhere]">
						{code && (
							<p>
								<strong>{t("releaseUi.ssoAccountLinkSection.errorCode")}</strong>{" "}
								<code className="whitespace-pre-wrap">{code}</code>
							</p>
						)}
						{description && (
							<p>
								<strong>{t("releaseUi.ssoAccountLinkSection.errorDescription")}</strong>{" "}
								<code className="whitespace-pre-wrap">{description}</code>
							</p>
						)}
					</div>
				)}
			</AlertDescription>
		</Alert>
	);
}

function SsoLinkConfirmation({
	linkId,
	onDismiss,
	returnFocusRef,
}: {
	linkId: string;
	onDismiss: () => void;
	returnFocusRef: RefObject<HTMLElement | null>;
}) {
	const { t } = useTranslation();
	const confirmation = useQuery({
		...getSsoAccountLinkConfirmationOptions({ path: { linkId } }),
		retry: false,
	});

	const confirmLink = useMutation({
		...confirmSsoAccountLinkMutation(),
		onSuccess: onDismiss,
	});

	if (confirmation.isPending) return <output>{t("releaseUi.ssoAccountLinkSection.checkingTheLinkAttempt")}</output>;
	if (confirmation.isError) return <SsoLinkFailure code="SSO_LINK_UNAVAILABLE" />;

	return (
		<ConfirmActionDialog
			open
			title={t("releaseUi.ssoAccountLinkSection.confirmSsoLink")}
			description={t("releaseUi.ssoAccountLinkSection.theProviderAccountBelowWill")}
			confirmLabel={t("releaseUi.ssoAccountLinkSection.confirmLink")}
			variant="primary"
			pending={confirmLink.isPending}
			lockDismissal={confirmLink.isPending}
			error={
				confirmLink.error
					? (parseError(confirmLink.error)?.message ??
						t("releaseUi.ssoAccountLinkSection.couldNotConfirmTheLink"))
					: null
			}
			returnFocusRef={returnFocusRef}
			onOpenChange={(open) => {
				if (!open) onDismiss();
			}}
			onConfirm={() => confirmLink.mutate({ path: { linkId }, body: {} })}
		>
			<div className="min-w-0 [overflow-wrap:anywhere]">
				<p className="font-medium">{confirmation.data.email}</p>
				<p className="text-sm text-muted-foreground">
					{confirmation.data.providerId} · {confirmation.data.issuer}
				</p>
			</div>
		</ConfirmActionDialog>
	);
}
