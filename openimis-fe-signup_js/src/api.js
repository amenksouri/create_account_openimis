/**
 * Appels GraphQL du module.
 *
 * La page publique est rendue hors de toute session : on n'utilise donc pas le
 * middleware redux de fe-core, qui ajoute un jeton et redirige vers /login sur
 * 401. Un fetch direct suffit — /api/graphql est csrf_exempt cote backend.
 */

const ENDPOINT = "/api/graphql";

async function callGraphql(query, variables) {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });

  const body = await response.json().catch(() => null);
  // Le corps est lu avant de regarder le statut : graphene repond 400 sur une
  // erreur de validation de requete, et le message utile n'est que la.
  if (body?.errors?.length) {
    throw new Error(body.errors.map((e) => e.message).join("; "));
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return body?.data;
}

/** Depot d'une demande par un visiteur. Pas d'authentification. */
export async function submitAccountRequest(values) {
  const data = await callGraphql(
    `
    mutation (
      $username: String!, $lastName: String!, $otherNames: String!,
      $email: String!, $phone: String, $language: String, $motivation: String
    ) {
      createAccountRequest(
        username: $username, lastName: $lastName, otherNames: $otherNames,
        email: $email, phone: $phone, language: $language, motivation: $motivation
      ) {
        success
        error
      }
    }
  `,
    values,
  );
  return data.createAccountRequest;
}

export async function fetchAccountRequests(status) {
  const data = await callGraphql(
    `
    query ($status: String) {
      isAccountRequestValidator
      accountRequests(status: $status) {
        id username lastName otherNames email phone language motivation
        status requestedDate reviewedBy reviewedDate rejectionReason
      }
    }
  `,
    { status },
  );
  return data;
}

export async function approveAccountRequest(id, roles) {
  const data = await callGraphql(
    `
    mutation ($id: String!, $roles: [Int]!) {
      approveAccountRequest(id: $id, roles: $roles) {
        success
        error
        username
        temporaryPassword
        emailSent
      }
    }
  `,
    { id, roles },
  );
  return data.approveAccountRequest;
}

export async function rejectAccountRequest(id, reason) {
  const data = await callGraphql(
    `
    mutation ($id: String!, $reason: String) {
      rejectAccountRequest(id: $id, reason: $reason) {
        success
        error
      }
    }
  `,
    { id, reason },
  );
  return data.rejectAccountRequest;
}
