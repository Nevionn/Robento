import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useBentoGroups } from "../../hooks/useBentoGroups";
import type { ViewName } from "../../shared/types/View";
import WindowFocusIndicator from "../WindowFocusIndicator/WindowFocusIndicator";

import styles from "./NavBar.module.css";

type NavBarProps = {
	activeView: ViewName;
	setActiveView: (view: ViewName) => void;
};

/**
 * Панель навигации между основными представлениями приложения.
 *
 * Состояние синхронизируется с событиями создания и удаления групп.
 * Сетка, настройки, горячие клавиши и индикатор фокуса окна.
 */

export default function NavBar({ activeView, setActiveView }: NavBarProps) {
	const [hasGroups, setHasGroups] = useState(false);

	const { checkHasGroups } = useBentoGroups({
		setGroups: () => {},
	});

	const { t } = useTranslation();

	useEffect(() => {
		const unlisteners: (() => void)[] = [];
		let cancelled = false;

		async function init() {
			const updateHasGroups = async () => {
				const result = await checkHasGroups();

				if (!cancelled) {
					setHasGroups(result);
				}
			};

			try {
				await updateHasGroups();

				if (cancelled) return;

				for (const event of [
					"group-created",
					"group-deleted",
					"all-groups-deleted",
				]) {
					const unlisten = await listen(event, updateHasGroups);
					if (cancelled) {
						unlisten();
						return;
					}

					unlisteners.push(unlisten);
				}
			} catch (error) {
				console.error("Не удалось инициализировать навигацию:", error);
			}
		}

		void init();

		return () => {
			cancelled = true;
			for (const unlisten of unlisteners) {
				unlisten();
			}
		};
	}, [checkHasGroups]);

	return (
		<div className={styles.navWrapper}>
			<nav className={styles.nav}>
				<button
					className={`${styles.button} ${
						activeView === "grid" ? styles.active : ""
					}`}
					onClick={() => setActiveView("grid")}
				>
					{t("navigation.grid")}
				</button>

				<button
					className={`${styles.button} ${
						activeView === "settings" ? styles.active : ""
					}`}
					onClick={() => setActiveView("settings")}
				>
					{t("navigation.settings")}
				</button>

				{hasGroups && (
					<button
						className={`${styles.button} ${
							activeView === "hotkeys" ? styles.active : ""
						}`}
						onClick={() => setActiveView("hotkeys")}
					>
						{t("navigation.hotkeys")}
					</button>
				)}
			</nav>

			<div className={styles.focusIndicator}>
				<WindowFocusIndicator />
			</div>
		</div>
	);
}
