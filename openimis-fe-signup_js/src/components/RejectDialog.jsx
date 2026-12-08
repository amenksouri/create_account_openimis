import React, { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from "@mui/material";
import { useTranslations, useModulesManager } from "@openimis/fe-core";

const RejectDialog = ({ request, onClose, onReject }) => {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations("signup", modulesManager);

  const [reason, setReason] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);

  const handleReject = async () => {
    setWorking(true);
    setError(null);
    try {
      const response = await onReject(request.id, reason);
      if (response?.success) {
        onClose();
      } else {
        setError(response?.error ?? formatMessage("requests.error.generic"));
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setWorking(false);
    }
  };

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={onClose}>
      <DialogTitle>{formatMessage("requests.reject.title")}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>
          {formatMessage("requests.reject.intro")} <strong>{request.username}</strong>.
        </DialogContentText>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <TextField
          fullWidth
          multiline
          minRows={2}
          variant="standard"
          label={formatMessage("requests.reject.reason")}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={working}>
          {formatMessage("requests.cancel")}
        </Button>
        <Button color="error" variant="contained" onClick={handleReject} disabled={working}>
          {formatMessage("requests.reject.confirm")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RejectDialog;
