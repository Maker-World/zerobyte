import { type TFunction, translate } from "~/client/lib/i18n";
import type { BackupScheduleListItem } from "~/client/lib/types";
import { getSourceLabel } from "~/client/modules/volumes/source-presentation";

export type JobNotification = BackupScheduleListItem["notifications"][number];
export type JobMirror = BackupScheduleListItem["mirrors"][number];

export type BackupJob = {
	shortId: string;
	name: string;
	enabled: boolean;
	status: "success" | "warning" | "error" | null;
	isRunning: boolean;
	sourceLabel: string;
	repositoryId: string;
	repositoryName: string;
	cron: string;
	lastBackupAt: number | null;
	nextBackupAt: number | null;
	notifications: JobNotification[];
	mirrors: JobMirror[];
};

export type JobHealth = "running" | "error" | "warning" | "active" | "paused";

export const toBackupJob = (schedule: BackupScheduleListItem, isRunning: boolean): BackupJob => ({
	shortId: schedule.shortId,
	name: schedule.name,
	enabled: schedule.enabled,
	status: schedule.lastBackupStatus === "in_progress" ? null : schedule.lastBackupStatus,
	isRunning,
	sourceLabel: getSourceLabel(schedule.volume),
	repositoryId: schedule.repository.shortId,
	repositoryName: schedule.repository.name,
	cron: schedule.cronExpression,
	lastBackupAt: schedule.lastBackupAt,
	nextBackupAt: schedule.nextBackupAt,
	notifications: schedule.notifications,
	mirrors: schedule.mirrors,
});

const translateEnglish: TFunction = (key, params) => translate("en", key, params);

export const countJobs = (count: number, t = translateEnglish) =>
	t(count === 1 ? "releaseUi.backupJobs.oneJob" : "releaseUi.backupJobs.manyJobs", { count });

export const getJobHealth = (job: BackupJob): JobHealth => {
	if (job.isRunning) return "running";
	if (job.status === "error") return "error";
	if (job.status === "warning") return "warning";
	if (job.enabled) return "active";
	return "paused";
};

export const HEALTH_LABELS: Record<JobHealth, string> = {
	running: "Backup in progress",
	error: "Error",
	warning: "Warning",
	active: "Active",
	paused: "Paused",
};

export const needsAttention = (job: BackupJob) => {
	const health = getJobHealth(job);
	return health === "error" || health === "warning";
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const isNumber = (value: string) => /^\d+$/.test(value);
const pad = (value: string | number) => value.toString().padStart(2, "0");

export const describeCron = (cron: string, t = translateEnglish) => {
	if (!cron) return t("releaseUi.backupJobs.manual");

	const parts = cron.trim().split(/\s+/);
	if (parts.length !== 5) return cron;

	const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
	const time = isNumber(minute) && isNumber(hour) ? `${pad(hour)}:${pad(minute)}` : null;
	const everyDay = dayOfMonth === "*" && month === "*" && dayOfWeek === "*";

	if (minute.startsWith("*/") && hour === "*" && everyDay)
		return t("releaseUi.backupJobs.everyMinutes", { minutes: minute.slice(2) });
	if (isNumber(minute) && hour === "*" && everyDay)
		return t("releaseUi.backupJobs.hourlyAt", { minute: pad(minute) });
	if (isNumber(minute) && hour.startsWith("*/") && everyDay)
		return t("releaseUi.backupJobs.everyHours", { hours: hour.slice(2), minute: pad(minute) });
	if (time && everyDay) return t("releaseUi.backupJobs.daily", { time });
	if (time && dayOfMonth === "*" && month === "*" && /^[\d,]+$/.test(dayOfWeek)) {
		const days = dayOfWeek.split(",").map((day) => WEEKDAYS[Number(day) % 7]);
		return `${days.join(", ")} ${time}`;
	}
	if (time && /^[\d,]+$/.test(dayOfMonth) && month === "*" && dayOfWeek === "*") {
		return t("releaseUi.backupJobs.monthly", { day: dayOfMonth, time });
	}

	return cron;
};
