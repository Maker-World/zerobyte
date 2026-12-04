import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import { ChevronDown, Database, Pencil, Square, Stethoscope, Trash2, Unlock } from "lucide-react";
import {
	cancelTaskMutation,
	deleteRepositoryMutation,
	getRepositoryOptions,
	startDoctorMutation,
	unlockRepositoryMutation,
} from "~/client/api-client/@tanstack/react-query.gen";
import { TimeAgo } from "~/client/components/time-ago";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogHeader,
	AlertDialogTitle,
} from "~/client/components/ui/alert-dialog";
import { Badge } from "~/client/components/ui/badge";
import { Button } from "~/client/components/ui/button";
import { Card } from "~/client/components/ui/card";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "~/client/components/ui/dropdown-menu";
import { Separator } from "~/client/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/client/components/ui/tabs";
import { parseError } from "~/client/lib/errors";
import { cn } from "~/client/lib/utils";
import type { BackupScheduleListItem, Snapshot } from "~/client/lib/types";
import type { GetRepositoryStatsResponse } from "~/client/api-client/types.gen";
import { useRepositoryDoctorTask } from "../doctor-tasks";
import { RepositoryInfoTabContent } from "../tabs/info";
import { RepositorySnapshotsTabContent } from "../tabs/snapshots";
import { useTimeFormat } from "~/client/lib/datetime";
import { useTranslation } from "~/client/lib/i18n";

export default function RepositoryDetailsPage({
	repositoryId,
	initialSnapshots,
	initialBackupSchedules,
	initialStats,
}: {
	repositoryId: string;
	initialSnapshots?: Snapshot[];
	initialBackupSchedules?: BackupScheduleListItem[];
	initialStats?: GetRepositoryStatsResponse;
}) {
	const { t } = useTranslation();
	const { formatDateTime } = useTimeFormat();
	const navigate = useNavigate();
	const { tab } = useSearch({ from: "/(dashboard)/repositories/$repositoryId/" });
	const activeTab = tab || "info";

	const { data: repository } = useSuspenseQuery({
		...getRepositoryOptions({ path: { shortId: repositoryId } }),
	});
	const { activeDoctorTask } = useRepositoryDoctorTask(repositoryId);

	const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

	const deleteRepo = useMutation({
		...deleteRepositoryMutation(),
		onSuccess: () => {
			toast.success(t("repositories.repositoryDetails.repositoryDeletedSuccessfully"));
			void navigate({ to: "/repositories" });
		},
		onError: (error) => {
			toast.error(t("repositories.repositoryDetails.failedToDeleteRepository"), {
				description: parseError(error)?.message,
			});
		},
	});

	const startDoctor = useMutation({
		...startDoctorMutation(),
		onSuccess: () => {
			toast.info(t("repositories.repositoryDetails.doctorStarted"));
		},
		onError: (error) => {
			toast.error(t("repositories.repositoryDetails.failedToStartDoctor"), {
				description: parseError(error)?.message,
			});
		},
	});

	const cancelDoctor = useMutation({
		...cancelTaskMutation(),
		onError: (error) => {
			toast.error(t("repositories.repositoryDetails.failedToCancelDoctor"), {
				description: parseError(error)?.message,
			});
		},
	});

	const unlockRepo = useMutation({
		...unlockRepositoryMutation(),
	});

	const handleConfirmDelete = () => {
		setShowDeleteConfirm(false);
		deleteRepo.mutate({ path: { shortId: repository.shortId } });
	};

	const isDoctorRunning = activeDoctorTask !== null || startDoctor.isPending;
	const displayStatus = isDoctorRunning ? "doctor" : repository.status;

	return (
		<>
			<div className="flex flex-col gap-6 @container">
				<Card className="px-6 py-5">
					<div className="flex flex-col @wide:flex-row @wide:items-center justify-between gap-4">
						<div className="flex items-center gap-4">
							<div className="hidden @medium:flex items-center justify-center w-10 h-10 rounded-lg bg-muted/50 border border-border/50">
								<Database className="h-5 w-5 text-muted-foreground" />
							</div>
							<div>
								<div className="flex items-center gap-2">
									<h2 className="text-lg font-semibold tracking-tight">{repository.name}</h2>
									<Separator orientation="vertical" className="h-4 mx-1" />
									<Badge variant="outline" className="capitalize gap-1.5">
										<span
											className={cn("w-2 h-2 rounded-full shrink-0", {
												"bg-success": displayStatus === "healthy",
												"bg-red-500": displayStatus === "error",
												"bg-amber-500":
													displayStatus !== "healthy" && displayStatus !== "error",
												"animate-pulse": isDoctorRunning,
											})}
										/>
										{displayStatus || t("status.unknown")}
									</Badge>
									<Badge variant="secondary">{repository.type}</Badge>
									{repository.provisioningId && (
										<Badge variant="secondary">{t("repositories.repositoryDetails.managed")}</Badge>
									)}
								</div>
								<p className="text-sm text-muted-foreground mt-0.5">
									{t("releaseUi.backupJobsTable.createdAt", {
										date: formatDateTime(repository.createdAt),
									})}
									{" · "}
									{t("releaseUi.backupJobsTable.lastChecked")}{" "}
									<TimeAgo date={repository.lastChecked} />
								</p>
							</div>
						</div>
						<div className="flex items-center gap-2">
							{activeDoctorTask ? (
								<Button
									type="button"
									variant="destructive"
									loading={cancelDoctor.isPending}
									onClick={() => cancelDoctor.mutate({ path: { taskId: activeDoctorTask.id } })}
								>
									<Square className="h-4 w-4 mr-2" />
									{t("repositories.repositoryDetails.cancelDoctor")}
								</Button>
							) : (
								<Button
									type="button"
									variant="outline"
									onClick={() => startDoctor.mutate({ path: { shortId: repository.shortId } })}
									disabled={startDoctor.isPending}
								>
									<Stethoscope className="h-4 w-4 mr-2" />
									{t("repositories.repositoryDetails.runDoctor")}
								</Button>
							)}
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button variant="outline">
										{t("common.actions")}
										<ChevronDown className="h-4 w-4 ml-1" />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuItem
										onClick={() => navigate({ to: `/repositories/${repository.shortId}/edit` })}
									>
										<Pencil />
										{t("common.edit")}
									</DropdownMenuItem>
									<DropdownMenuItem
										onClick={() =>
											toast.promise(
												unlockRepo.mutateAsync({ path: { shortId: repository.shortId } }),
												{
													loading: t("repositories.repositoryDetails.unlockingRepo"),
													success: t(
														"repositories.repositoryDetails.repositoryUnlockedSuccessfully",
													),
													error: (e) =>
														toast.error(
															t(
																"repositories.repositoryDetails.failedToUnlockRepository",
															),
															{
																description: parseError(e)?.message,
															},
														),
												},
											)
										}
										disabled={unlockRepo.isPending}
									>
										<Unlock />
										{t("repositories.repositoryDetails.unlock")}
									</DropdownMenuItem>
									<DropdownMenuSeparator />
									<DropdownMenuItem
										variant="destructive"
										onClick={() => setShowDeleteConfirm(true)}
										disabled={deleteRepo.isPending}
									>
										<Trash2 />
										{t("settings.passkeysSection.delete")}
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					</div>
				</Card>

				{repository.lastError && (
					<Card className="px-6 py-6">
						<div className="space-y-2">
							<p className="text-sm font-medium text-destructive">
								{t("volumes.volumeDetails.lastError")}
							</p>
							<p className="text-sm text-muted-foreground wrap-break-word">{repository.lastError}</p>
						</div>
					</Card>
				)}

				<Tabs
					value={activeTab}
					onValueChange={(value) => navigate({ to: ".", search: () => ({ tab: value }) })}
				>
					<TabsList className="mb-2">
						<TabsTrigger value="info">{t("volumes.volumeDetails.configuration")}</TabsTrigger>
						<TabsTrigger value="snapshots">
							{t("repositories.compressionStatsChart.snapshots2")}
						</TabsTrigger>
					</TabsList>
					<TabsContent value="info">
						<RepositoryInfoTabContent
							repository={repository}
							initialStats={initialStats}
							isDoctorRunning={isDoctorRunning}
						/>
					</TabsContent>
					<TabsContent value="snapshots">
						<RepositorySnapshotsTabContent
							repository={repository}
							initialSnapshots={initialSnapshots}
							initialBackupSchedules={initialBackupSchedules}
						/>
					</TabsContent>
				</Tabs>
			</div>

			<AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>{t("repositories.repositoryDetails.deleteRepository")}</AlertDialogTitle>
						<AlertDialogDescription>
							{t("repositories.repositoryDetails.areYouSureYou")} <strong>{repository.name}</strong>
							{t("repositories.repositoryDetails.thisWillNotRemove")}
							<br />
							<br />
							{t("repositories.repositoryDetails.allBackupSchedulesAssociated")}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<div className="flex gap-3 justify-end">
						<AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
						<AlertDialogAction
							onClick={handleConfirmDelete}
							disabled={deleteRepo.isPending}
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						>
							<Trash2 className="h-4 w-4 mr-2" />
							{t("repositories.repositoryDetails.deleteRepository2")}
						</AlertDialogAction>
					</div>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
