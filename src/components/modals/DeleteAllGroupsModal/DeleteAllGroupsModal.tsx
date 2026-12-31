import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import sharedStyles from "../CreateGroupModal/CreateGroupModal.module.css";
import styles from "./DeleteAllGroupsModal.module.css";

interface DeleteAllGroupsModalProps {
	onClose: () => void;
	onConfirm: () => Promise<void>;
}

/**
 * Модальное окно для удаления всех групп и ярлыков.
 */

export function DeleteAllGroupsModal({
	onClose,
	onConfirm,
}: DeleteAllGroupsModalProps) {
	const { t } = useTranslation();
	const dialogRef = useRef<HTMLDialogElement>(null);
	const cancelButtonRef = useRef<HTMLButtonElement>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const [hasError, setHasError] = useState(false);

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;

		dialog.showModal();
		cancelButtonRef.current?.focus();

		return () => dialog.close();
	}, []);

	async function handleConfirm() {
		if (isDeleting) return;

		setIsDeleting(true);
		setHasError(false);

		try {
			await onConfirm();
			onClose();
		} catch (error) {
			console.error("Failed to delete all groups and shortcuts:", error);
			setHasError(true);
			setIsDeleting(false);
		}
	}

	return (
		<dialog
			ref={dialogRef}
			className={`${sharedStyles.modal} ${styles.dialog}`}
			aria-labelledby="delete-all-groups-title"
			aria-describedby="delete-all-groups-description"
			onCancel={(event) => {
				event.preventDefault();
				if (!isDeleting) onClose();
			}}
		>
			<h2 id="delete-all-groups-title" className={sharedStyles.title}>
				{t("DeleteAllGroupsModal.title")}
			</h2>
			<p id="delete-all-groups-description" className={sharedStyles.label}>
				{t("DeleteAllGroupsModal.description")}
			</p>
			{hasError && (
				<p className={sharedStyles.error} role="alert">
					{t("DeleteAllGroupsModal.error")}
				</p>
			)}
			<div className={sharedStyles.actions}>
				<button
					type="button"
					className={`${sharedStyles.button} ${styles.deleteButton}`}
					onClick={handleConfirm}
					disabled={isDeleting}
				>
					{isDeleting
						? t("DeleteAllGroupsModal.deleting")
						: t("DeleteAllGroupsModal.confirm")}
				</button>
				<button
					ref={cancelButtonRef}
					type="button"
					className={`${sharedStyles.button} ${sharedStyles.cancelButton}`}
					onClick={onClose}
					disabled={isDeleting}
				>
					{t("actionButton.cancel")}
				</button>
			</div>
		</dialog>
	);
}
