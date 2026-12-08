import { graphqlWithVariables, prepareMutation, decodeId } from "@openimis/fe-core";
import { USER_TYPE_INTERACTIVE } from "./constants";

/**
 * Traduit l'etat du formulaire vers CreateUserMutationInput.
 *
 * Les champs obligatoires cote backend (core/schema.py, classe UserBase) sont
 * username, lastName, otherNames, language et userTypes. Les autres sont
 * omis plutot qu'envoyes vides : le backend distingue "absent" de "vide".
 */
export function formatUserInput(values) {
  const input = {
    username: values.username?.trim(),
    lastName: values.lastName?.trim(),
    otherNames: values.otherNames?.trim(),
    language: values.language,
    userTypes: [USER_TYPE_INTERACTIVE],
    roles: (values.roles ?? []).map((role) => decodeId(role.id)),
    districts: [],
  };
  if (values.email?.trim()) input.email = values.email.trim();
  if (values.phone?.trim()) input.phone = values.phone.trim();
  if (values.password) input.password = values.password;
  return input;
}

export function createUser(values, clientMutationLabel) {
  const mutation = prepareMutation(
    `
    mutation ($input: CreateUserMutationInput!) {
      createUser(input: $input) {
        clientMutationId
        internalId
      }
    }
  `,
    formatUserInput(values),
    { clientMutationLabel },
  );

  return graphqlWithVariables(
    mutation.operation,
    mutation.variables,
    ["AJOUTIH_USER_MUTATION_REQ", "AJOUTIH_USER_CREATE_RESP", "AJOUTIH_USER_MUTATION_ERR"],
    { clientMutationId: mutation.clientMutationId, clientMutationLabel },
  );
}

/** Verifie l'unicite du nom d'utilisateur avant d'envoyer la mutation. */
export function validateUsername(username) {
  return graphqlWithVariables(
    `
    query ($username: String!) {
      validateUsername(username: $username) { isValid }
    }
  `,
    { username },
    ["AJOUTIH_USERNAME_CHECK_REQ", "AJOUTIH_USERNAME_CHECK_RESP", "AJOUTIH_USERNAME_CHECK_ERR"],
  );
}
