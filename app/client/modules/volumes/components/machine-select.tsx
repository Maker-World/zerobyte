import { useTranslation } from "~/client/lib/i18n";
import { BUILT_IN_LOCAL_AGENT_ID } from "@zerobyte/contracts/backup-context";
import type { SourceMachine } from "@zerobyte/contracts/volumes";
import { FormControl } from "~/client/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/client/components/ui/select";
import { getMachineStatus, isMachineAvailable } from "~/client/lib/machine-status";

type Props = {
	machines: SourceMachine[];
	value: string;
	onValueChange: (value: string) => void;
	includeServer?: boolean;
};

export const MachineSelect = ({ machines, value, onValueChange, includeServer }: Props) => {
	const { t } = useTranslation();
	return (
		<Select value={value} onValueChange={onValueChange}>
			<FormControl>
				<SelectTrigger className="w-full">
					<SelectValue placeholder={t("workflow.chooseAMachine")} />
				</SelectTrigger>
			</FormControl>
			<SelectContent>
				{includeServer && <SelectItem value={BUILT_IN_LOCAL_AGENT_ID}>{t("workflow.thisServer")}</SelectItem>}
				{machines.map((machine) => (
					<SelectItem key={machine.id} value={machine.id} disabled={!isMachineAvailable(machine)}>
						{machine.name} · {t(`releaseUi.machineStatus.${getMachineStatus(machine)}`)}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
};
