import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@mui/material";
import { useTranslations, useModulesManager } from "@openimis/fe-core";
import { ROUTE_SIGNUP } from "../constants";

/**
 * Bouton « Create account » depose sur l'ecran de connexion via la
 * contribution "core.LoginPage" de fe-core, juste a cote de « Forgot
 * password ».
 *
 * Sans lui, la page /front/signup n'est atteignable qu'en tapant son URL :
 * c'est le seul point d'entree visible pour un visiteur.
 *
 * On passe par <Link>, et non par un history.push code en dur, pour que le
 * basename "/front" du routeur soit applique.
 */
const SignupLink = () => {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations("signup", modulesManager);

  return (
    <Button component={Link} to={`/${ROUTE_SIGNUP}`}>
      {formatMessage("signup.createAccount")}
    </Button>
  );
};

export default SignupLink;
