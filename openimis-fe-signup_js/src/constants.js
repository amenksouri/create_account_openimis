// Le droit n'est pas celui qui autorise la validation : il ne fait qu'afficher
// l'entree de menu. La seule autorite est le backend, qui compare le login au
// parametre "validator_usernames" (par defaut ["Admin"]).
export const RIGHT_USER_CREATE = 121702;

export const ROUTE_SIGNUP = "signup";
export const ROUTE_ACCOUNT_REQUESTS = "signup/requests";

export const STATUS_PENDING = "PENDING";
export const STATUS_APPROVED = "APPROVED";
export const STATUS_REJECTED = "REJECTED";

export const INITIAL_REQUEST = {
  username: "",
  lastName: "",
  otherNames: "",
  email: "",
  phone: "",
  language: "en",
  motivation: "",
};
