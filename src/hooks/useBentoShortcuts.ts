import { invoke } from "@tauri-apps/api/core";
import { useCallback } from "react";

import type { BentoGroup, Shortcut } from "../components/BentoGrid/BentoGrid";

interface UseBentoShortcutsParams {
	setGroups: React.Dispatch<React.SetStateAction<BentoGroup[]>>;
}

interface SavedShortcut {
	id: string;
	group_id: string;
	name: string;
	target: string;
	source: string;
	icon: string | null;
	reserve_path2icon: string | null;
	sort_order: number;
}

/**
 * Операции с ярлыками.
 *
 * Отвечает за:
 * createShortcut: Создаёт ярлык в БД и добавляет его в локальную группу.
 * loadShortcuts: Загружает все ярлыки одним запросом и распределяет их по группам.
 * updateShortcutsOrder: Сохраняет порядок ярлыков в БД.
 * moveShortcut: Переносит ярлык в конец выбранной группы, сохраняет порядок
 * ярлыков в обеих группах в БД и обновляет локальное состояние.
 * deleteShortcut: Удаляет ярлык из БД и локального состояния.
 */

export function useBentoShortcuts({ setGroups }: UseBentoShortcutsParams) {
	const createShortcut = useCallback(
		async (groupId: string, shortcut: Omit<Shortcut, "id">) => {
			try {
				const saved = await invoke<SavedShortcut>("create_shortcut", {
					groupId,
					name: shortcut.name,
					target: shortcut.target,
					source: shortcut.source,
					icon: shortcut.icon,
					reserve_path2icon: shortcut.reserve_path2icon ?? null,
				});

				setGroups((prev) =>
					prev.map((group) =>
						group.id === groupId
							? {
									...group,
									shortcuts: [
										...group.shortcuts,
										{
											id: saved.id,
											name: saved.name,
											target: saved.target,
											source: saved.source,
											icon: saved.icon,
											reserve_path2icon: saved.reserve_path2icon ?? undefined,
										},
									],
								}
							: group,
					),
				);
			} catch (error) {
				console.error("Не удалось создать ярлык:", error);
				throw error;
			}
		},
		[setGroups],
	);

	const loadShortcuts = useCallback(async () => {
		return await invoke<SavedShortcut[]>("get_shortcuts");
	}, []);

	const updateShortcut = useCallback(
		async (
			id: string,
			shortcut: Pick<
				Shortcut,
				"name" | "target" | "icon" | "reserve_path2icon"
			>,
		) => {
			try {
				const saved = await invoke<SavedShortcut>("update_shortcut", {
					id,
					name: shortcut.name,
					target: shortcut.target,
					icon: shortcut.icon,
					reserve_path2icon: shortcut.reserve_path2icon ?? null,
				});

				setGroups((prev) =>
					prev.map((group) => ({
						...group,
						shortcuts: group.shortcuts.map((item) =>
							item.id === id
								? {
										...item,
										name: saved.name,
										target: saved.target,
										icon: saved.icon,
										reserve_path2icon: saved.reserve_path2icon ?? undefined,
									}
								: item,
						),
					})),
				);
			} catch (error) {
				console.error("Не удалось обновить ярлык:", error);
				throw error;
			}
		},
		[setGroups],
	);

	const updateShortcutsOrder = useCallback(
		async (
			shortcuts: {
				id: string;
				groupId: string;
				sortOrder: number;
			}[],
		) => {
			try {
				await invoke("update_shortcuts_order", {
					shortcuts: shortcuts.map((shortcut) => [
						shortcut.id,
						shortcut.groupId,
						shortcut.sortOrder,
					]),
				});
			} catch (error) {
				console.error("Не удалось сохранить порядок ярлыков:", error);
				throw error;
			}
		},
		[],
	);

	const moveShortcut = useCallback(
		async (groups: BentoGroup[], id: string, targetId: string) => {
			const source = groups.find((group) =>
				group.shortcuts.some((shortcut) => shortcut.id === id),
			);
			const target = groups.find((group) => group.id === targetId);
			if (!source || !target || source === target) return;

			function transfer(current: BentoGroup[]) {
				const shortcut = current
					.find((group) => group.id === source?.id)
					?.shortcuts.find((item) => item.id === id);
				if (!shortcut || !current.some((group) => group.id === targetId)) {
					return current;
				}

				return current.map((group) => {
					if (group.id === source?.id) {
						return {
							...group,
							shortcuts: group.shortcuts.filter((item) => item.id !== id),
						};
					}
					if (group.id === targetId) {
						return { ...group, shortcuts: [...group.shortcuts, shortcut] };
					}
					return group;
				});
			}

			const order = transfer(groups)
				.filter((group) => group.id === source.id || group.id === targetId)
				.flatMap((group) =>
					group.shortcuts.map((item, sortOrder) => ({
						id: item.id,
						groupId: group.id,
						sortOrder,
					})),
				);

			await updateShortcutsOrder(order);
			setGroups(transfer);
		},
		[setGroups, updateShortcutsOrder],
	);

	const deleteShortcut = useCallback(
		async (id: string) => {
			try {
				await invoke("delete_shortcut", { id });

				setGroups((prev) =>
					prev.map((group) => ({
						...group,
						shortcuts: group.shortcuts.filter((shortcut) => shortcut.id !== id),
					})),
				);
			} catch (error) {
				console.error("Не удалось удалить ярлык:", error);
				throw error;
			}
		},
		[setGroups],
	);

	return {
		createShortcut,
		loadShortcuts,
		updateShortcut,
		updateShortcutsOrder,
		moveShortcut,
		deleteShortcut,
	};
}
