import messages_en from "./translations/en.json";
import messages_fr from "./translations/fr.json";
import SignupPage from "./pages/SignupPage";
import AccountRequestsPage from "./pages/AccountRequestsPage";
import SignupLink from "./components/SignupLink";
import { ROUTE_ACCOUNT_REQUESTS, ROUTE_SIGNUP, RIGHT_USER_CREATE } from "./constants";

const DEFAULT_CONFIG = {
  translations: [
    { key: "en", messages: messages_en },
    { key: "fr", messages: messages_fr },
  ],

  // Bouton « Create account » sur l'ecran de connexion : le seul point
  // d'entree visible vers la page publique.
  "core.LoginPage": [SignupLink],

  // Route publique : rendue sans session, hors de RequireAuth.
  "core.UnauthenticatedRouter": [
    {
      path: ROUTE_SIGNUP,
      component: SignupPage,
    },
  ],

  // File d'attente : reservee aux utilisateurs connectes. Le droit ci-dessous
  // ne fait qu'afficher l'entree ; l'autorisation de statuer est verifiee par
  // le backend, qui n'accepte que les logins declares validateurs.
  "core.Router": [
    {
      path: ROUTE_ACCOUNT_REQUESTS,
      id: "signup.requests",
      icon: "HowToReg",
      text: "signup.menu.requests",
      rights: [RIGHT_USER_CREATE],
      component: AccountRequestsPage,
    },
  ],

  "core.MainMenu": [
    {
      name: "SignupMainMenu",
      id: "ajoutih.MainMenu",
      icon: "PersonAdd",
      text: "signup.mainMenu",
    },
  ],
  "ajoutih.MainMenu": [{ route: ROUTE_ACCOUNT_REQUESTS }],

  refs: [
    { key: "signup.route.signup", ref: ROUTE_SIGNUP },
    { key: "signup.route.requests", ref: ROUTE_ACCOUNT_REQUESTS },
  ],
};

export const SignupModule = (cfg) => ({ ...DEFAULT_CONFIG, ...cfg });
