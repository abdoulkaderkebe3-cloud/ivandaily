// Traduction centralisée des erreurs réseau/API en messages clairs pour l'utilisateur.
// Objectif : ne JAMAIS exposer une erreur technique brute (500, stack, "Network Error"...).
// Utilisé partout (connexion, accueil, profil, classement) pour une expérience cohérente.
//
// Usage : traduireErreur(err, t)  →  chaîne prête à afficher.
// `t` est la fonction de traduction du contexte (optionnelle : des messages de repli existent).

export const traduireErreur = (err, t = (k) => k) => {
  // Repli si t ne renvoie rien d'utile (ex: clé absente → renvoie la clé)
  const tr = (cle, repli) => {
    const valeur = t(cle);
    return valeur && valeur !== cle ? valeur : repli;
  };

  // 1) Pas de réponse du serveur → problème réseau / hors-ligne / serveur injoignable
  if (!err || !err.response) {
    // Timeout axios
    if (
      err &&
      (err.code === "ECONNABORTED" || /timeout/i.test(err.message || ""))
    ) {
      return tr(
        "err_timeout",
        "La connexion est trop lente. Vérifiez votre réseau et réessayez.",
      );
    }
    // Hors-ligne détecté par le navigateur
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return tr(
        "err_hors_ligne",
        "Vous semblez hors ligne. Vérifiez votre connexion internet.",
      );
    }
    // Réseau générique (CORS, serveur down, DNS...)
    return tr(
      "err_reseau",
      "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    );
  }

  const status = err.response.status;
  const msg = err.response.data?.message;

  // 2) Codes HTTP connus → messages guidés
  if (status === 400) {
    if (Array.isArray(msg)) {
      if (msg.some((m) => String(m).includes("password")))
        return tr("err_mdp_invalide", "Mot de passe invalide.");
      if (msg.some((m) => String(m).includes("email")))
        return tr("err_email_invalide", "Email invalide.");
    }
    return tr("err_donnees", "Informations incorrectes, vérifiez vos données.");
  }
  if (status === 401)
    return tr("err_identifiants", "Identifiants ou code incorrects.");
  if (status === 403)
    return tr("err_acces_refuse", "Action non autorisée pour le moment.");
  if (status === 404) return tr("err_non_trouve", "Élément introuvable.");
  if (status === 409) return tr("err_compte_existe", "Ce compte existe déjà.");
  if (status === 429)
    return tr(
      "err_trop_requetes",
      "Trop de tentatives. Patientez un instant avant de réessayer.",
    );
  if (status >= 500)
    return tr(
      "err_serveur",
      "Service momentanément indisponible, veuillez réessayer plus tard.",
    );

  // 3) Repli sur le message serveur si présent (et déjà lisible)
  if (msg) {
    if (Array.isArray(msg)) return msg.join(", ");
    return String(msg);
  }

  // 4) Dernier repli générique
  return tr("err_generique", "Une erreur est survenue. Réessayez.");
};

export default traduireErreur;
