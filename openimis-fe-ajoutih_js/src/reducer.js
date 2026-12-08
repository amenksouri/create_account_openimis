import { dispatchMutationReq, dispatchMutationResp, dispatchMutationErr } from "@openimis/fe-core";

export const initialState = {
  submittingMutation: false,
  mutation: {},
  usernameValid: null,
  checkingUsername: false,
};

function reducer(state = initialState, action) {
  switch (action.type) {
    case "AJOUTIH_USER_MUTATION_REQ":
      return dispatchMutationReq(state, action);
    case "AJOUTIH_USER_CREATE_RESP":
      return dispatchMutationResp(state, "createUser", action);
    case "AJOUTIH_USER_MUTATION_ERR":
      return dispatchMutationErr(state, action);

    case "AJOUTIH_USERNAME_CHECK_REQ":
      return { ...state, checkingUsername: true, usernameValid: null };
    case "AJOUTIH_USERNAME_CHECK_RESP":
      return {
        ...state,
        checkingUsername: false,
        usernameValid: action.payload?.data?.validateUsername?.isValid ?? null,
      };
    case "AJOUTIH_USERNAME_CHECK_ERR":
      return { ...state, checkingUsername: false, usernameValid: null };

    default:
      return state;
  }
}

export default reducer;
