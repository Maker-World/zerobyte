import { useTranslation } from "~/client/lib/i18n";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/client/components/ui/select";
import { useRootLoaderData } from "~/client/hooks/use-root-loader-data";
import { authClient } from "~/client/lib/auth-client";
import {
	DATE_FORMATS,
	type DateFormatPreference,
	TIME_FORMATS,
	type TimeFormatPreference,
	useTimeFormat,
} from "~/client/lib/datetime";
import { SettingRow, SettingRows, SettingsSection } from "./settings-layout";

export function DateTimeFormatSection() {
	const { t } = useTranslation();
	const router = useRouter();
	const [previewDate] = useState(() => new Date());

	const { dateFormat, timeFormat } = useRootLoaderData();
	const { formatDateTime } = useTimeFormat();

	const handleDateTimeFormatChange = async (
		nextDateFormat: DateFormatPreference,
		nextTimeFormat: TimeFormatPreference,
	) => {
		await authClient.updateUser({
			dateFormat: nextDateFormat,
			timeFormat: nextTimeFormat,
			fetchOptions: {
				onError: ({ error }) => {
					toast.error(t("settings.dateTimeFormatSection.failedToUpdateDate"), {
						description: error.message,
					});
				},
				onSuccess: () => {
					void router.invalidate();
				},
			},
		});
	};

	const handleDateFormatChange = async (nextDateFormat: DateFormatPreference) => {
		if (nextDateFormat === dateFormat) {
			return;
		}

		await handleDateTimeFormatChange(nextDateFormat, timeFormat);
	};

	const handleTimeFormatChange = async (nextTimeFormat: TimeFormatPreference) => {
		if (nextTimeFormat === timeFormat) {
			return;
		}

		await handleDateTimeFormatChange(dateFormat, nextTimeFormat);
	};

	return (
		<SettingsSection
			title={t("releaseUi.dateTimeFormatSection.dateAndTime")}
			description={t("releaseUi.dateTimeFormatSection.howDatesAndTimesAre")}
		>
			<SettingRows>
				<SettingRow label={t("settings.dateTimeFormatSection.dateFormat")} htmlFor="date-format">
					<Select
						value={dateFormat}
						onValueChange={(value) => void handleDateFormatChange(value as DateFormatPreference)}
					>
						<SelectTrigger id="date-format" className="w-full sm:w-48">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{DATE_FORMATS.map((value) => (
								<SelectItem key={value} value={value}>
									{value}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</SettingRow>
				<SettingRow label={t("settings.dateTimeFormatSection.timeFormat")} htmlFor="time-format">
					<Select
						value={timeFormat}
						onValueChange={(value) => void handleTimeFormatChange(value as TimeFormatPreference)}
					>
						<SelectTrigger id="time-format" className="w-full sm:w-48">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{TIME_FORMATS.map((value) => (
								<SelectItem key={value} value={value}>
									{value}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</SettingRow>
				<SettingRow
					label={t("releaseUi.dateTimeFormatSection.preview")}
					description={t("releaseUi.dateTimeFormatSection.changesApplyAsSoonAs")}
				>
					<p className="text-sm tabular-nums text-muted-foreground">{formatDateTime(previewDate)}</p>
				</SettingRow>
			</SettingRows>
		</SettingsSection>
	);
}
