// Droit backend requis pour createUser : core.apps._PERM_CFG["user"]["create"] -> 121702.
export const RIGHT_USER_CREATE = 121702;

// core/user_types.py : seul INTERACTIVE ouvre une session dans l'interface.
export const USER_TYPE_INTERACTIVE = "INTERACTIVE";

export const MODULE_NAME = "ajoutih";

// Preserve dans le state redux entre deux ouvertures de la page.
export const INITIAL_FORM = {
  username: "",
  lastName: "",
  otherNames: "",
  email: "",
  phone: "",
  password: "",
  language: null,
  roles: [],
};
