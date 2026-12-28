import type { TFunction } from "~/client/lib/i18n";
import type { RetentionPolicy } from "~/schemas/retention";

type CountKey = Exclude<keyof RetentionPolicy, "keepWithinDuration">;

export const retentionCounts = [
	{ key: "keepLast", period: "last", placeholder: "backups.retentionSection.optional" },
	{ key: "keepHourly", period: "hourly", placeholder: "backups.retentionSection.optional" },
	{ key: "keepDaily", period: "daily", placeholder: "backups.retentionSection.eG7" },
	{ key: "keepWeekly", period: "weekly", placeholder: "backups.retentionSection.eG4" },
	{ key: "keepMonthly", period: "monthly", placeholder: "backups.retentionSection.eG6" },
	{ key: "keepYearly", period: "yearly", placeholder: "backups.retentionSection.optional" },
] as const satisfies readonly { key: CountKey; period: string; placeholder: string }[];

type RetentionDisplayValues = Partial<Record<CountKey, number | string>> & Pick<RetentionPolicy, "keepWithinDuration">;

export function getRetentionParts(t: TFunction, policy?: RetentionDisplayValues | null) {
	if (!policy) return [];
	const parts: string[] = [];
	for (const { key, period } of retentionCounts) {
		const count = Number(policy[key]);
		if (count) parts.push(t(`backups.retentionSummary.${period}`, { count }));
	}
	const duration = policy.keepWithinDuration?.trim();
	if (duration) parts.push(t("workflow.withinDuration", { duration }));
	return parts;
}
