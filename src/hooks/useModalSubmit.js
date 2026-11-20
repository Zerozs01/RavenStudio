import { useCallback, useState } from "react";

/**
 * Custom hook to safely wrap modal submit actions.
 * Ensures try-catch-finally execution, handles submitting state, and automatically closes the modal on success.
 *
 * @param {Function} closeModals - Function to close active modals from UI store
 * @returns {Object} { wrapSubmit, isSubmitting, submitError, setSubmitError }
 */
export const useModalSubmit = (closeModals) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const wrapSubmit = useCallback(
    (actionFn, options = {}) => {
      const { autoClose = true, onError } = options;
      return async (...args) => {
        setIsSubmitting(true);
        setSubmitError(null);
        try {
          const result = await actionFn(...args);
          if (autoClose && typeof closeModals === "function") {
            closeModals();
          }
          return result;
        } catch (error) {
          console.error("Modal action error:", error);
          const errorMsg = error?.message || "An unexpected error occurred during save";
          setSubmitError(errorMsg);
          if (typeof onError === "function") {
            onError(error);
          }
        } finally {
          setIsSubmitting(false);
        }
      };
    },
    [closeModals]
  );

  return { wrapSubmit, isSubmitting, submitError, setSubmitError };
};

export default useModalSubmit;
