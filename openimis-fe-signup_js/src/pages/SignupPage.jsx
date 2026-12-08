import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { Helmet, useTranslations, useModulesManager } from "@openimis/fe-core";
import { INITIAL_REQUEST } from "../constants";
import { submitAccountRequest } from "../api";

/**
 * Page publique, rendue hors de toute session via la contribution
 * "core.UnauthenticatedRouter". Elle ne cree aucun compte : elle depose une
 * demande, qu'un validateur devra approuver.
 *
 * Elle porte sa propre mise en page, sans barre d'application ni menu, puisque
 * ceux-ci supposent un utilisateur connecte.
 */
const SignupPage = () => {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations("signup", modulesManager);

  const [values, setValues] = useState(INITIAL_REQUEST);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const setValue = (field) => (event) =>
    setValues((prev) => ({ ...prev, [field]: event.target.value }));

  const isComplete =
    !!values.username.trim() &&
    !!values.lastName.trim() &&
    !!values.otherNames.trim() &&
    !!values.email.trim();

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitAccountRequest({
        ...values,
        phone: values.phone || null,
        motivation: values.motivation || null,
      });
      if (result?.success) {
        setSubmitted(true);
      } else {
        setError(result?.error ?? formatMessage("signup.error.generic"));
      }
    } catch (e) {
      setError(formatMessage("signup.error.network"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 2,
        bgcolor: "background.default",
      }}
    >
      <Helmet title={formatMessage("signup.page.title")} />
      <Card sx={{ maxWidth: 760, width: "100%" }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" gutterBottom>
            {formatMessage("signup.page.title")}
          </Typography>

          {submitted ? (
            // Volontairement, on ne reaffiche pas le formulaire : une seconde
            // soumission creerait un doublon que le validateur devrait trier.
            <>
              <Alert severity="success" sx={{ mt: 2 }}>
                {formatMessage("signup.submitted")}
              </Alert>
              <Box sx={{ mt: 3 }}>
                <Button component={Link} to="/login" variant="outlined">
                  {formatMessage("signup.backToLogin")}
                </Button>
              </Box>
            </>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary">
                {formatMessage("signup.page.subtitle")}
              </Typography>
              <Divider sx={{ my: 3 }} />

              {error && (
                <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
                  {error}
                </Alert>
              )}

              <Grid container spacing={3}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    required
                    variant="standard"
                    label={formatMessage("signup.field.username")}
                    value={values.username}
                    onChange={setValue("username")}
                    helperText={formatMessage("signup.field.username.help")}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    required
                    variant="standard"
                    label={formatMessage("signup.field.lastName")}
                    value={values.lastName}
                    onChange={setValue("lastName")}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    required
                    variant="standard"
                    label={formatMessage("signup.field.otherNames")}
                    value={values.otherNames}
                    onChange={setValue("otherNames")}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 5 }}>
                  <TextField
                    fullWidth
                    required
                    type="email"
                    variant="standard"
                    label={formatMessage("signup.field.email")}
                    value={values.email}
                    onChange={setValue("email")}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    variant="standard"
                    label={formatMessage("signup.field.phone")}
                    value={values.phone}
                    onChange={setValue("phone")}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  {/* Liste figee : le selecteur de langue de fe-core interroge
                      le backend avec le jeton de session, absent ici. */}
                  <TextField
                    select
                    fullWidth
                    variant="standard"
                    label={formatMessage("signup.field.language")}
                    value={values.language}
                    onChange={setValue("language")}
                  >
                    <MenuItem value="en">English</MenuItem>
                    <MenuItem value="fr">Francais</MenuItem>
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    variant="standard"
                    label={formatMessage("signup.field.motivation")}
                    value={values.motivation}
                    onChange={setValue("motivation")}
                    helperText={formatMessage("signup.field.motivation.help")}
                  />
                </Grid>
              </Grid>

              <Box sx={{ mt: 4, display: "flex", gap: 2, alignItems: "center" }}>
                <Button
                  variant="contained"
                  disabled={!isComplete || submitting}
                  onClick={handleSubmit}
                >
                  {formatMessage("signup.submit")}
                </Button>
                <Button component={Link} to="/login" variant="text">
                  {formatMessage("signup.backToLogin")}
                </Button>
              </Box>

              <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: "block" }}>
                {formatMessage("signup.notice")}
              </Typography>
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default SignupPage;
