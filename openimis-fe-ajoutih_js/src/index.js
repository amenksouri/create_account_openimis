import messages_en from "./translations/en.json";
import messages_fr from "./translations/fr.json";
import reducer from "./reducer";
import AjoutihPage from "./pages/AjoutihPage";
import { RIGHT_USER_CREATE } from "./constants";

const ROUTE_AJOUTIH_ADD_USER = "ajoutih/addUser";

const DEFAULT_CONFIG = {
  translations: [
    { key: "en", messages: messages_en },
    { key: "fr", messages: messages_fr },
  ],

  // Branche le reducer sous state.ajoutih
  reducers: [{ key: "ajoutih", reducer }],

  // Entree de premier niveau dans le menu principal. L'id sert aussi de point
  // de contribution pour les sous-entrees (voir "ajoutih.MainMenu" ci-dessous).
  "core.MainMenu": [
    {
      name: "AjoutihMainMenu",
      id: "ajoutih.MainMenu",
      icon: "PersonAdd",
      text: "ajoutih.mainMenu",
    },
  ],

  // Sous-entrees : le libelle, l'icone et les droits sont repris de la route.
  "ajoutih.MainMenu": [{ route: ROUTE_AJOUTIH_ADD_USER }],

  "core.Router": [
    {
      path: ROUTE_AJOUTIH_ADD_USER,
      id: "ajoutih.addUser",
      icon: "PersonAdd",
      text: "ajoutih.menu.addUser",
      // Sans ce droit l'entree de menu disparait et la route est refusee.
      // Le backend refait la verification dans CreateUserMutation.
      rights: [RIGHT_USER_CREATE],
      component: AjoutihPage,
    },
  ],

  refs: [{ key: "ajoutih.route.addUser", ref: ROUTE_AJOUTIH_ADD_USER }],
};

export const AjoutihModule = (cfg) => ({ ...DEFAULT_CONFIG, ...cfg });
