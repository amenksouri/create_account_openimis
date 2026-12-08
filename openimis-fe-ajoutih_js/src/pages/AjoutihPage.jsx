import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Alert } from "@mui/material";
import { Helmet, journalize, useTranslations, useModulesManager } from "@openimis/fe-core";
import AjoutihForm from "../components/AjoutihForm";
import { createUser } from "../actions";

const AjoutihPage = () => {
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations("ajoutih", modulesManager);

  const submitting = useSelector((state) => state.ajoutih?.submittingMutation);
  const mutation = useSelector((state) => state.ajoutih?.mutation);

  const [feedback, setFeedback] = useState(null);
  // Vide le formulaire seulement une fois la mutation acquittee.
  const resetForm = useRef(null);
  const wasSubmitting = useRef(false);

  useEffect(() => {
    // Front montant -> descendant du flag : la mutation vient de se terminer.
    if (wasSubmitting.current && !submitting) {
      dispatch(journalize(mutation));
      if (mutation?.error) {
        setFeedback({ severity: "error", text: formatMessage("page.error") });
      } else {
        setFeedback({ severity: "success", text: formatMessage("page.success") });
        resetForm.current?.();
      }
    }
    wasSubmitting.current = submitting;
  }, [submitting]);

  const handleSubmit = (values, reset) => {
    resetForm.current = reset;
    setFeedback(null);
    dispatch(createUser(values, formatMessage("mutation.createUserLabel")));
  };

  return (
    <Box sx={{ p: 3 }}>
      <Helmet title={formatMessage("page.title")} />
      {feedback && (
        <Alert severity={feedback.severity} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}
      <AjoutihForm onSubmit={handleSubmit} submitting={!!submitting} />
    </Box>
  );
};

export default AjoutihPage;
