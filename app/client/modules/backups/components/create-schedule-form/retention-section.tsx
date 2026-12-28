import { useTranslation } from "~/client/lib/i18n";
import { retentionCounts } from "../../lib/retention";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "~/client/components/ui/form";
import { Input } from "~/client/components/ui/input";
import type { UseFormReturn } from "react-hook-form";
import type { InternalFormValues } from "./types";

const descriptions = {
	hourly: "backups.retentionSection.keepTheLastN",
	daily: "backups.retentionSection.keepTheLastN2",
	weekly: "backups.retentionSection.keepTheLastN3",
	monthly: "backups.retentionSection.keepTheLastN4",
	yearly: "backups.retentionSection.keepTheLastN5",
} as const;
type RetentionSectionProps = {
	form: UseFormReturn<InternalFormValues>;
};

export const RetentionSection = ({ form }: RetentionSectionProps) => {
	const { t } = useTranslation();
	return (
		<>
			{retentionCounts.map(({ key, period, placeholder }) => (
				<FormField
					key={key}
					control={form.control}
					name={`retentionPolicy.${key}`}
					render={({ field }) => (
						<FormItem>
							<FormLabel>
								{key === "keepLast"
									? t("workflow.keepLastNSnapshots")
									: t(`backups.retentionSection.${key}`)}
							</FormLabel>
							<FormControl>
								<Input
									{...field}
									type="number"
									min={0}
									placeholder={t(placeholder)}
									value={field.value ?? ""}
								/>
							</FormControl>
							<FormDescription>
								{key === "keepLast"
									? t("workflow.keepTheNMostRecentSnapshots")
									: t(descriptions[period])}
							</FormDescription>
							<FormMessage />
						</FormItem>
					)}
				/>
			))}
			<FormField
				control={form.control}
				name="retentionPolicy.keepWithinDuration"
				render={({ field }) => (
					<FormItem>
						<FormLabel>{t("workflow.keepWithinDuration")}</FormLabel>
						<FormControl>
							<Input {...field} placeholder={t("workflow.eG90dOr1y6m")} value={field.value ?? ""} />
						</FormControl>
						<FormDescription>{t("workflow.keepEverySnapshotMadeWithinThis")}</FormDescription>
						<FormMessage />
					</FormItem>
				)}
			/>
		</>
	);
};
