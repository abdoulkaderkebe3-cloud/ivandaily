import { useState } from "react";
import { useAppContexte } from "./Contexte/AppContexte";
import EcranChargement from "./Ecrans/EcranChargement";
import EcranConnexion from "./Ecrans/EcranConnexion";
import EcranApp from "./Ecrans/EcranApp";
import EcranBienvenue from "./Ecrans/EcranBienvenue";
import Notification from "./Components/Notification";
import { connexion, inscriptionInitiate, inscriptionVerify, motDePasseOublieInitiate, motDePasseOublieVerify, deconnexion } from "./services/api";
import ImageZoom from "./Components/ImageZoom";

const AppContenu = () => {
  const { donneesUtilisateur, setDonneesUtilisateur, notification } = useAppContexte();
  const [afficherBienvenue, setAfficherBienvenue] = useState(false);

  const gererConnexion = async ({ identite, motDePasse }) => {
    const data = await connexion({ identite, motDePasse });
    const utilisateur = data.user;
    localStorage.setItem("utilisateur", JSON.stringify(utilisateur));
    localStorage.setItem("date_connexion", Date.now().toString());
    setAfficherBienvenue(true); // ← afficher l'animation
    setTimeout(() => {
      setDonneesUtilisateur(utilisateur);
    }, 2700); // ← attendre la fin de l'animation
  };

  const gererInscriptionInitiate = async ({ pseudo, identite, motDePasse }) => {
    return await inscriptionInitiate({ pseudo, identite, motDePasse });
  };

  const gererInscriptionVerify = async ({ sessionId, code }) => {
    const data = await inscriptionVerify({ sessionId, code });
    const utilisateur = data.user;
    localStorage.setItem("utilisateur", JSON.stringify(utilisateur));
    localStorage.setItem("date_connexion", Date.now().toString());
    setAfficherBienvenue(true);
    setTimeout(() => {
      setDonneesUtilisateur(utilisateur);
    }, 2700);
  };

  const gererMotDePasseOublieInitiate = async (emailOrUsername) => {
    return await motDePasseOublieInitiate(emailOrUsername);
  };

  const gererMotDePasseOublieVerify = async ({ sessionId, code, newPassword }) => {
    await motDePasseOublieVerify({ sessionId, code, newPassword });
  };

  const gererDeconnexion = async () => {
    await deconnexion();
    localStorage.removeItem("date_connexion");
    setDonneesUtilisateur(false);
  };

  return (
    <>
      <Notification
        visible={notification.visible}
        message={notification.message}
        type={notification.type}
      />

      <ImageZoom />

      {/* Animation bienvenue après connexion */}
      {afficherBienvenue && (
        <EcranBienvenue onTermine={() => setAfficherBienvenue(false)} />
      )}

      {donneesUtilisateur === null && <EcranChargement />}

      {donneesUtilisateur === false && !afficherBienvenue && (
        <EcranConnexion
          onConnexion={gererConnexion}
          onInscriptionInitiate={gererInscriptionInitiate}
          onInscriptionVerify={gererInscriptionVerify}
          onMotDePasseOublieInitiate={gererMotDePasseOublieInitiate}
          onMotDePasseOublieVerify={gererMotDePasseOublieVerify}
        />
      )}

      {donneesUtilisateur && (
        <EcranApp onDeconnexion={gererDeconnexion} />
      )}
    </>
  );
};

export default AppContenu;