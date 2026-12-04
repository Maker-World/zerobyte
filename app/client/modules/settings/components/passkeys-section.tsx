import { useTranslation } from "~/client/lib/i18n";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Fingerprint, Plus, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "~/client/components/ui/button";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "~/client/components/ui/alert-dialog";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "~/client/components/ui/dialog";
import { Input } from "~/client/components/ui/input";
import { Label } from "~/client/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/client/components/ui/tooltip";
import { getIsSecureContext } from "~/client/functions/is-secure-context";
import { authClient } from "~/client/lib/auth-client";
import { logger } from "~/client/lib/logger";
import { useTimeFormat } from "~/client/lib/datetime";
import { cn } from "~/client/lib/utils";
import { SettingsSection } from "./settings-layout";

type PasskeyEntry = {
	id: string;
	name?: string | null;
	createdAt: Date | string;
	deviceType?: string;
};

export function PasskeysSection() {
	const { t } = useTranslation();
	const { formatDateTime } = useTimeFormat();
	const isSecureContext = getIsSecureContext();
	const { data: passkeys, isPending } = useQuery({
		queryKey: ["passkeys"],
		queryFn: async () => {
			const { data, error } = await authClient.passkey.listUserPasskeys();
			if (error) throw error;
			return data;
		},
	});

	const [deletePasskeyOpen, setDeletePasskeyOpen] = useState(false);
	const [addDialogOpen, setAddDialogOpen] = useState(false);
	const [newPasskeyName, setNewPasskeyName] = useState("");

	const [renameTarget, setRenameTarget] = useState<PasskeyEntry | null>(null);
	const [renameValue, setRenameValue] = useState("");

	const [deleteTarget, setDeleteTarget] = useState<PasskeyEntry | null>(null);

	const addPasskeyMutation = useMutation({
		mutationFn: async (name: string | undefined) => {
			const { error } = await authClient.passkey.addPasskey({ name });
			if (error) throw error;
		},
		onSuccess: () => {
			toast.success(t("settings.passkeysSection.passkeyAdded"));
			setAddDialogOpen(false);
			setNewPasskeyName("");
		},
		onError: (error: Error) => {
			logger.error(error);
			toast.error(t("settings.passkeysSection.failedToAddPasskey"), { description: error.message });
		},
	});

	const renamePasskeyMutation = useMutation({
		mutationFn: async ({ id, name }: { id: string; name: string }) => {
			const { error } = await authClient.passkey.updatePasskey({ id, name });
			if (error) throw error;
		},
		onSuccess: () => {
			toast.success(t("settings.passkeysSection.passkeyRenamed"));
			setRenameTarget(null);
			setRenameValue("");
		},
		onError: (error: Error) => {
			logger.error(error);
			toast.error(t("settings.passkeysSection.failedToRenamePasskey"), { description: error.message });
		},
	});

	const deletePasskeyMutation = useMutation({
		mutationFn: async (id: string) => {
			const { error } = await authClient.passkey.deletePasskey({ id });
			if (error) throw error;
		},
		onMutate: () => {
			setDeletePasskeyOpen(false);
		},
		onSuccess: () => {
			toast.success(t("settings.passkeysSection.passkeyDeleted"));
			setDeleteTarget(null);
		},
		onError: (error: Error) => {
			logger.error(error);
			toast.error(t("settings.passkeysSection.failedToDeletePasskey"), { description: error.message });
		},
	});

	const handleAddPasskey = (e: React.ChangeEvent) => {
		e.preventDefault();
		if (!isSecureContext) return;

		const name = newPasskeyName.trim() || undefined;
		addPasskeyMutation.mutate(name);
	};

	const handleRename = (e: React.ChangeEvent) => {
		e.preventDefault();
		if (!renameTarget) return;
		const name = renameValue.trim();
		if (!name) {
			toast.error(t("settings.apiKeysSection.nameIsRequired"));
			return;
		}
		renamePasskeyMutation.mutate({ id: renameTarget.id, name });
	};

	const handleDelete = () => {
		if (!deleteTarget) return;
		deletePasskeyMutation.mutate(deleteTarget.id);
	};

	return (
		<>
			<SettingsSection
				title={t("settings.passkeysSection.passkeys")}
				description={t("releaseUi.passkeysSection.signInWithYourDevice")}
				contentClassName="space-y-4"
				action={
					<Tooltip>
						<TooltipTrigger asChild>
							<span className="inline-flex">
								<Button onClick={() => setAddDialogOpen(true)} disabled={!isSecureContext}>
									<Plus className="h-4 w-4 mr-2" />
									{t("settings.passkeysSection.addPasskey")}
								</Button>
							</span>
						</TooltipTrigger>
						<TooltipContent className={cn({ hidden: isSecureContext })}>
							<p>{t("settings.passkeysSection.passkeysCanOnlyBe")}</p>
						</TooltipContent>
					</Tooltip>
				}
			>
				{isPending && (
					<p className="text-sm text-muted-foreground">{t("settings.passkeysSection.loadingPasskeys")}</p>
				)}
				{passkeys?.length === 0 && (
					<p className="text-sm text-muted-foreground">{t("settings.passkeysSection.noPasskeysYetAdd")}</p>
				)}
				<ul
					className={cn("divide-y divide-border/50 rounded-md border border-border/50", {
						hidden: !passkeys?.length,
					})}
				>
					{passkeys?.map((p) => (
						<li key={p.id} className="flex items-center justify-between gap-4 p-3">
							<div className="min-w-0 flex-1">
								<p className="text-sm font-medium truncate">
									{p.name?.trim() || t("settings.passkeysSection.unnamedPasskey")}
								</p>
								<p className="text-xs text-muted-foreground">
									{t("settings.passkeysSection.added", {
										dateTime: formatDateTime(new Date(p.createdAt)),
									})}
								</p>
							</div>
							<div className="flex gap-2">
								<Button
									variant="outline"
									size="sm"
									aria-label={t("settings.passkeysSection.renamePasskey2", {
										value: p.name?.trim() || t("settings.passkeysSection.unnamedPasskey"),
									})}
									title={t("settings.passkeysSection.renamePasskey2", {
										value: p.name?.trim() || t("settings.passkeysSection.unnamedPasskey"),
									})}
									onClick={() => {
										setRenameTarget(p);
										setRenameValue(p.name ?? "");
									}}
								>
									<Pencil className="h-4 w-4" />
								</Button>
								<Button
									variant="destructive"
									size="sm"
									aria-label={t("settings.passkeysSection.deletePasskey2", {
										value: p.name?.trim() || t("settings.passkeysSection.unnamedPasskey"),
									})}
									title={t("settings.passkeysSection.deletePasskey2", {
										value: p.name?.trim() || t("settings.passkeysSection.unnamedPasskey"),
									})}
									onClick={() => {
										setDeleteTarget(p);
										setDeletePasskeyOpen(true);
									}}
								>
									<Trash2 className="h-4 w-4" />
								</Button>
							</div>
						</li>
					))}
				</ul>
			</SettingsSection>

			<Dialog
				open={addDialogOpen}
				onOpenChange={(open) => {
					setAddDialogOpen(open);
					if (!open) setNewPasskeyName("");
				}}
			>
				<DialogContent>
					<form onSubmit={handleAddPasskey}>
						<DialogHeader>
							<DialogTitle>{t("settings.passkeysSection.addAPasskey")}</DialogTitle>
							<DialogDescription>{t("settings.passkeysSection.giveThisPasskeyA")}</DialogDescription>
						</DialogHeader>
						<div className="space-y-4 py-4">
							<div className="space-y-2">
								<Label htmlFor="passkey-name">{t("settings.passkeysSection.nameOptional")}</Label>
								<Input
									id="passkey-name"
									value={newPasskeyName}
									onChange={(e) => setNewPasskeyName(e.target.value)}
									placeholder={t("settings.passkeysSection.myLaptop")}
								/>
							</div>
						</div>
						<DialogFooter>
							<Button type="button" variant="outline" onClick={() => setAddDialogOpen(false)}>
								{t("common.cancel")}
							</Button>
							<Button type="submit" loading={addPasskeyMutation.isPending} disabled={!isSecureContext}>
								<Fingerprint className="h-4 w-4 mr-2" />
								{t("settings.passkeysSection.addPasskey")}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<Dialog
				open={Boolean(renameTarget)}
				onOpenChange={(open) => {
					if (!open) {
						setRenameTarget(null);
						setRenameValue("");
					}
				}}
			>
				<DialogContent>
					<form onSubmit={handleRename}>
						<DialogHeader>
							<DialogTitle>{t("settings.passkeysSection.renamePasskey")}</DialogTitle>
							<DialogDescription>{t("settings.passkeysSection.chooseANameTo")}</DialogDescription>
						</DialogHeader>
						<div className="space-y-4 py-4">
							<div className="space-y-2">
								<Label htmlFor="passkey-rename">{t("common.name")}</Label>
								<Input
									id="passkey-rename"
									value={renameValue}
									onChange={(e) => setRenameValue(e.target.value)}
									required
								/>
							</div>
						</div>
						<DialogFooter>
							<Button type="button" variant="outline" onClick={() => setRenameTarget(null)}>
								{t("common.cancel")}
							</Button>
							<Button type="submit" loading={renamePasskeyMutation.isPending}>
								{t("settings.passkeysSection.save")}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<AlertDialog open={deletePasskeyOpen} onOpenChange={setDeletePasskeyOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>{t("settings.passkeysSection.deletePasskey")}</AlertDialogTitle>
						<AlertDialogDescription>
							{t("settings.passkeysSection.thisWillRemove", {
								name: deleteTarget?.name?.trim() || t("settings.passkeysSection.thisPasskey"),
							})}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={deletePasskeyMutation.isPending}>
							{t("common.cancel")}
						</AlertDialogCancel>
						<AlertDialogAction
							onClick={(e) => {
								e.preventDefault();
								handleDelete();
							}}
							disabled={deletePasskeyMutation.isPending}
						>
							{t("settings.passkeysSection.delete")}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
