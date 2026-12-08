import React, { useState } from "react";
import { Grid, Paper, Button, Typography, Divider, Box } from "@mui/material";
import { TextInput, PublishedComponent, useTranslations, useModulesManager } from "@openimis/fe-core";
import { INITIAL_FORM } from "../constants";

/**
 * Formulaire de creation d'un utilisateur interactif.
 *
 * Volontairement reduit aux champs necessaires a un compte de connexion :
 * la fiche complete (agent d'enrolement, administrateur de demandes,
 * districts, etablissement) reste du ressort du module Administration.
 */
const AjoutihForm = ({ onSubmit, submitting }) => {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations("ajoutih", modulesManager);
  const [values, setValues] = useState(INITIAL_FORM);

  const setValue = (field) => (value) => setValues((prev) => ({ ...prev, [field]: value }));

  // Les cinq champs que le backend refuse de voir vides (core/schema.py, UserBase).
  const isComplete =
    !!values.username?.trim() &&
    !!values.lastName?.trim() &&
    !!values.otherNames?.trim() &&
    !!values.language &&
    (values.roles?.length ?? 0) > 0;

  const handleSubmit = () => {
    onSubmit(values, () => setValues(INITIAL_FORM));
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        {formatMessage("form.title")}
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        {formatMessage("form.subtitle")}
      </Typography>
      <Divider sx={{ my: 2 }} />

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <TextInput
            module="ajoutih"
            label="form.username"
            required
            value={values.username}
            onChange={setValue("username")}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <TextInput
            module="ajoutih"
            label="form.lastName"
            required
            value={values.lastName}
            onChange={setValue("lastName")}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <TextInput
            module="ajoutih"
            label="form.otherNames"
            required
            value={values.otherNames}
            onChange={setValue("otherNames")}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <TextInput module="ajoutih" label="form.email" value={values.email} onChange={setValue("email")} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <TextInput module="ajoutih" label="form.phone" value={values.phone} onChange={setValue("phone")} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <TextInput
            module="ajoutih"
            label="form.password"
            type="password"
            value={values.password}
            onChange={setValue("password")}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          {/* Fourni par fe-core (ref "core.LanguagePicker") : la liste vient du backend. */}
          <PublishedComponent
            pubRef="core.LanguagePicker"
            required
            value={values.language}
            onChange={setValue("language")}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          {/* Fourni par fe-core (ref "admin.UserRolesPicker") : interroge la query role. */}
          <PublishedComponent
            pubRef="admin.UserRolesPicker"
            required
            value={values.roles}
            onChange={setValue("roles")}
          />
        </Grid>
      </Grid>

      <Box sx={{ mt: 3, display: "flex", gap: 2, alignItems: "center" }}>
        <Button variant="contained" disabled={!isComplete || submitting} onClick={handleSubmit}>
          {formatMessage("form.submit")}
        </Button>
        <Button variant="text" disabled={submitting} onClick={() => setValues(INITIAL_FORM)}>
          {formatMessage("form.reset")}
        </Button>
        {!isComplete && (
          <Typography variant="caption" color="text.secondary">
            {formatMessage("form.incomplete")}
          </Typography>
        )}
      </Box>
    </Paper>
  );
};

export default AjoutihForm;
