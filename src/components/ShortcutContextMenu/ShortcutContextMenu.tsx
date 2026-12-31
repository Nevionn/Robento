import { ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import styles from "./ShortcutContextMenu.module.css";

interface Props {
	moveTargets: { id: string; title: string }[];
	onMove: (targetId: string) => Promise<void>;
	x: number;
	y: number;
	onClose: () => void;
	onLaunch: () => Promise<void>;
	onDelete: () => Promise<void>;
	onEdit: () => void;
}

/**
 * Контекстное меню ярлыка.
 *
 * Отображает действия запуска, редактирования, переноса и удаления.
 * Закрывается при клике вне меню или нажатии Escape.
 */

export default function ShortcutContextMenu({
	moveTargets,
	onMove,
	x,
	y,
	onClose,
	onLaunch,
	onDelete,
	onEdit,
}: Props) {
	const { t } = useTranslation();
	const menuRef = useRef<HTMLDivElement>(null);
	const moveRef = useRef<HTMLButtonElement>(null);
	const submenuRef = useRef<HTMLDivElement>(null);
	const [moveOpen, setMoveOpen] = useState(false);
	const [moving, setMoving] = useState(false);
	const [moveFailed, setMoveFailed] = useState(false);
	const [position, setPosition] = useState({ x, y });

	useLayoutEffect(() => {
		const menu = menuRef.current;
		if (!menu) return;

		const rect = menu.getBoundingClientRect();
		const margin = 8;

		const viewportWidth = document.documentElement.clientWidth;
		const viewportHeight = document.documentElement.clientHeight;

		let left = x;
		let top = y;

		// Если меню выходит за правую границу — открываем влево
		if (left + rect.width > viewportWidth - margin) {
			left = x - rect.width;
		}

		// Если меню выходит за нижнюю границу — открываем вверх
		if (top + rect.height > viewportHeight - margin) {
			top = y - rect.height;
		}

		// Не позволяем меню выходить за остальные границы
		left = Math.max(
			margin,
			Math.min(left, viewportWidth - rect.width - margin),
		);

		top = Math.max(
			margin,
			Math.min(top, viewportHeight - rect.height - margin),
		);

		setPosition({ x: left, y: top });
	}, [x, y]);

	useLayoutEffect(() => {
		if (!moveOpen) return;

		const submenu = submenuRef.current;
		const trigger = moveRef.current;
		if (!submenu || !trigger) return;

		const place = () => {
			const rect = trigger.getBoundingClientRect();
			const margin = 8;
			const right = document.documentElement.clientWidth - margin;
			const bottom = document.documentElement.clientHeight - margin;
			const width = submenu.offsetWidth;
			const left = rect.right + width <= right ? rect.right : rect.left - width;
			const top = Math.min(rect.top - 5, bottom - submenu.offsetHeight);
			submenu.style.left = `${Math.max(margin, Math.min(left, right - width))}px`;
			submenu.style.top = `${Math.max(margin, top)}px`;
		};

		place();
		const observer = new ResizeObserver(place);
		observer.observe(submenu);
		observer.observe(trigger);
		window.addEventListener("resize", place);
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", place);
		};
	}, [moveOpen]);

	async function handleMove(targetId: string) {
		if (moving) return;
		setMoving(true);
		setMoveFailed(false);
		try {
			await onMove(targetId);
			onClose();
		} catch {
			setMoveFailed(true);
		} finally {
			setMoving(false);
		}
	}

	useEffect(() => {
		function handlePointerDown(event: PointerEvent) {
			if (
				event.target instanceof Node &&
				!menuRef.current?.contains(event.target)
			) {
				onClose();
			}
		}

		function handleKeyDown(event: KeyboardEvent) {
			if (event.key === "Escape") {
				onClose();
			}
		}

		document.addEventListener("pointerdown", handlePointerDown);
		document.addEventListener("keydown", handleKeyDown);

		return () => {
			document.removeEventListener("pointerdown", handlePointerDown);
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [onClose]);

	return createPortal(
		<div
			ref={menuRef}
			className={styles.menu}
			role="menu"
			style={{ left: position.x, top: position.y }}
			onContextMenu={(event) => event.preventDefault()}
			onClick={(event) => event.stopPropagation()}
		>
			<button
				className={styles.menuItem}
				type="button"
				role="menuitem"
				disabled={moving}
				onClick={() => void onLaunch()}
			>
				{t("ShortcutContextMenu.launch")}
			</button>

			<button
				className={styles.menuItem}
				type="button"
				role="menuitem"
				disabled={moving}
				onClick={() => {
					onEdit();
					onClose();
				}}
			>
				{t("ShortcutContextMenu.edit")}
			</button>

			<div
				onPointerLeave={() => {
					if (!moving) setMoveOpen(false);
				}}
			>
				<button
					ref={moveRef}
					type="button"
					role="menuitem"
					className={styles.menuItem}
					aria-haspopup="menu"
					aria-expanded={moveOpen}
					disabled={!moveTargets.length || moving}
					onPointerEnter={() => {
						if (moveTargets.length) setMoveOpen(true);
					}}
					onClick={() => setMoveOpen(true)}
				>
					{t("ShortcutContextMenu.move")}
					<ChevronRight size={16} aria-hidden="true" />
				</button>
				{moveOpen && (
					<div
						ref={submenuRef}
						className={styles.menu}
						role="menu"
						aria-label={t("ShortcutContextMenu.move")}
					>
						{moveTargets.map(({ id, title }) => (
							<button
								key={id}
								type="button"
								role="menuitem"
								className={styles.menuItem}
								disabled={moving}
								onClick={() => void handleMove(id)}
							>
								{title}
							</button>
						))}
						{moveFailed && (
							<div role="alert" className={styles.delete}>
								{t("ShortcutContextMenu.moveError")}
							</div>
						)}
					</div>
				)}
			</div>

			<button
				className={`${styles.menuItem} ${styles.delete}`}
				type="button"
				role="menuitem"
				disabled={moving}
				onClick={() => void onDelete()}
			>
				{t("ShortcutContextMenu.delete")}
			</button>
		</div>,
		document.body,
	);
}
