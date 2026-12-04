import { useTranslation } from "~/client/lib/i18n";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "~/client/components/ui/button";
import { usePermissions } from "~/client/hooks/use-permissions";
import { SsoProvidersSection } from "~/client/modules/sso/components/sso-providers-section";
import { SettingsPage } from "../components/settings-layout";

export function OrganizationSsoSettingsPage() {
	const { t } = useTranslation();
	const permissions = usePermissions();

	return (
		<SettingsPage>
			<SsoProvidersSection
				action={
					permissions.can("ssoProvider.create") && (
						<Button asChild variant="primary">
							<Link to="/settings/organization/sso/new">
								<Plus className="mr-2 size-4" aria-hidden="true" />
								{t("releaseUi.organizationSso.registerProvider")}
							</Link>
						</Button>
					)
				}
			/>
		</SettingsPage>
	);
}
