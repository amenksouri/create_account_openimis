import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
  Typography,
} from "@mui/material";
import { PublishedComponent, decodeId, useTranslations, useModulesManager } from "@openimis/fe-core";

/**
 * Approbation d'une demande. Le validateur choisit les roles : le demandeur ne
 * peut pas le faire lui-meme, sans quoi n'importe quel visiteur pourrait
 * reclamer des droits d'administration.
 *
 * Le mot de passe temporaire n'est affiche qu'une fois, a la reponse du
 * backend, et n'est stocke nulle part. Le backend l'envoie aussi par
 * courriel au demandeur ; `emailSent` dit si cet envoi a abouti, pour que
 * le validateur sache s'il doit le transmettre lui-meme.
 */
const ApproveDialog = ({ request, onClose, onApprove }) => {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations("signup", modulesManager);

  const [roles, setRoles] = useState([]);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const handleApprove = async () => {
    setWorking(true);
    setError(null);
    try {
      // Le selecteur rend des identifiants Relay encodes en base64
      // ("Um9sZVR5cGU6Ng=="). Le backend attend des entiers : il faut decoder,
      // puis convertir, decodeId retournant une chaine.
      const response = await onApprove(
        request.id,
        roles.map((role) => Number(decodeId(role.id))),
      );
      if (response?.success) {
        setResult(response);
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
    <Dialog open fullWidth maxWidth="sm" onClose={result ? onClose : undefined}>
      <DialogTitle>{formatMessage("requests.approve.title")}</DialogTitle>
      <DialogContent>
        {result ? (
          <>
            <Alert severity="success" sx={{ mb: 2 }}>
              {formatMessage("requests.approve.done")}
            </Alert>
            <DialogContentText>{formatMessage("requests.approve.credentials")}</DialogContentText>
            <Box sx={{ mt: 2, p: 2, bgcolor: "action.hover", borderRadius: 1 }}>
              <Typography variant="body2">
                {formatMessage("requests.field.username")} : <strong>{result.username}</strong>
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {formatMessage("requests.approve.password")} :{" "}
                <strong style={{ fontFamily: "monospace" }}>{result.temporaryPassword}</strong>
              </Typography>
            </Box>
            <Alert severity={result.emailSent ? "info" : "warning"} sx={{ mt: 2 }}>
              {result.emailSent
                ? formatMessage("requests.approve.emailSent")
                : formatMessage("requests.approve.emailNotSent")}
            </Alert>
            <Alert severity="warning" sx={{ mt: 2 }}>
              {formatMessage("requests.approve.passwordWarning")}
            </Alert>
          </>
        ) : (
          <>
            <DialogContentText sx={{ mb: 3 }}>
              {formatMessage("requests.approve.intro")} <strong>{request.username}</strong> (
              {request.otherNames} {request.lastName}, {request.email}).
            </DialogContentText>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <PublishedComponent
              pubRef="admin.UserRolesPicker"
              required
              value={roles}
              onChange={setRoles}
            />
          </>
        )}
      </DialogContent>
      <DialogActions>
        {result ? (
          <Button variant="contained" onClick={onClose}>
            {formatMessage("requests.close")}
          </Button>
        ) : (
          <>
            <Button onClick={onClose} disabled={working}>
              {formatMessage("requests.cancel")}
            </Button>
            <Button
              variant="contained"
              onClick={handleApprove}
              disabled={working || roles.length === 0}
            >
              {formatMessage("requests.approve.confirm")}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default ApproveDialog;
