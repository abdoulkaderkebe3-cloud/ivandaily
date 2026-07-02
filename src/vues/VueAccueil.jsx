import { useState, useEffect, useRef, useCallback } from "react";
import confetti from "canvas-confetti";
import { useAppContexte } from "../Contexte/AppContexte";
import CarteQuestion from "../Components/CarteQuestion";
import BadgeStreak from "../Components/BadgeStreak";
import {
  obtenirQuestionDuJour,
  obtenirQuestion,
  soumettreReponse,
  skiperQuestion,
  obtenirStatsUtilisateur,
} from "../services/api";
import { traduireErreur } from "../services/erreurs";

const VueAccueil = () => {
  const {
    t,
    donneesUtilisateur,
    setDonneesUtilisateur,
    afficherNotification,
    setDefiEnCours,
    defiEnCours,
  } = useAppContexte();

  const userId = donneesUtilisateur?.id;

  const [question, setQuestion] = useState("");
  const [questionId, setQuestionId] = useState("");
  const [categorie, setCategorie] = useState("");
  const [reponseCorrecte, setReponseCorrecte] = useState("");
  const [explication, setExplication] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [chargement, setChargement] = useState(true);
  const [etat, setEtat] = useState("actif");
  const [erreurChargement, setErreurChargement] = useState(null);
  const [rechargeToken, setRechargeToken] = useState(0);

  const chargementFait = useRef(false);

  const reessayerChargement = useCallback(() => {
    // Réinitialisation faite ici (dans le handler) plutôt que dans l'effet
    // pour éviter un setState synchrone au sein de useEffect.
    setErreurChargement(null);
    setChargement(true);
    chargementFait.current = false;
    setRechargeToken((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!userId || chargementFait.current) return;
    chargementFait.current = true;

    obtenirQuestionDuJour(userId)
      .then(async (data) => {
        let content = data.content;
        let qId = data.id;
        let category = data.category;
        let apiRep = data.correctAnswer || data.correct_answer || "";
        let apiExpl = data.explanation || "";
        let apiSource = data.source_url || "";

        // Si déjà joué mais contenu ou détails absents, tenter la "route de récupération"
        if (data.alreadyPlayed && qId && (!content || !apiRep || !apiExpl)) {
          try {
            const questionDetail = await obtenirQuestion(qId);
            content = questionDetail.content || content;
            category = questionDetail.category || category;
            apiRep =
              apiRep ||
              questionDetail.correct_answer ||
              questionDetail.correctAnswer ||
              "";
            apiExpl = apiExpl || questionDetail.explanation || "";
            apiSource = apiSource || questionDetail.source_url || "";
          } catch (e) {
            console.warn(
              "Échec de la récupération du détail de la question:",
              e,
            );
          }
        }

        // Sauvegarde et mise à jour de l'état
        if (content) {
          setQuestion(content);
          localStorage.setItem("derniere_question_" + userId, content);
        } else {
          setQuestion(
            localStorage.getItem("derniere_question_" + userId) || "",
          );
        }

        if (qId) {
          setQuestionId(qId);
          localStorage.setItem("derniere_question_id_" + userId, qId);
        } else {
          setQuestionId(
            localStorage.getItem("derniere_question_id_" + userId) || "",
          );
        }

        if (category) {
          setCategorie(category);
          localStorage.setItem("derniere_categorie_" + userId, category);
        } else {
          setCategorie(
            localStorage.getItem("derniere_categorie_" + userId) || "",
          );
        }

        if (data.alreadyPlayed) {
          let dernierEtat =
            data.state ||
            (data.isCorrect !== undefined
              ? data.isCorrect
                ? "succes"
                : "echec"
              : null);
          if (!dernierEtat) {
            dernierEtat = localStorage.getItem("etat_" + userId) || "succes";
          }

          const rep = apiRep || localStorage.getItem("rep_" + userId) || "";
          const expl = apiExpl || localStorage.getItem("expl_" + userId) || "";
          const source =
            apiSource || localStorage.getItem("source_url_" + userId) || "";

          // Mettre à jour le cache local pour la cohérence
          if (rep) localStorage.setItem("rep_" + userId, rep);
          if (expl) localStorage.setItem("expl_" + userId, expl);
          if (source) localStorage.setItem("source_url_" + userId, source);
          localStorage.setItem("etat_" + userId, dernierEtat);

          setReponseCorrecte(rep);
          setExplication(expl);
          setSourceUrl(source);
          setEtat(dernierEtat);

          // IMPORTANT: Ne pas écraser la question avec t("err_deja_joue_msg") !
          // On garde le "content" de la question du jour pour qu'elle reste affichée et partageable.
        } else {
          // Vérification anti-rejeu local : si le défi a été commencé pour cette question
          const commenceId = localStorage.getItem("commence_" + userId);
          if (commenceId && commenceId === qId) {
            // Le défi a été commencé mais pas terminé (ex: refresh ou triche)
            // On force l'état échec
            setEtat("echec");
          } else {
            setEtat("intro");
          }
        }
      })
      .catch((err) => {
        // On mémorise l'erreur (objet) pour afficher un message clair + bouton réessayer,
        // au lieu de laisser un écran vide.
        setErreurChargement(err || new Error("chargement"));
      })
      .finally(() => setChargement(false));
    // rechargeToken permet de relancer manuellement via « Réessayer ».
  }, [userId, rechargeToken]);

  // Gestion de l'anti-triche (changement d'onglet / fermeture)
  useEffect(() => {
    const handleTriche = async () => {
      if (defiEnCours && userId && questionId) {
        // Désactiver immédiatement le défi en cours localement pour éviter les doubles appels
        setDefiEnCours(false);
        afficherNotification(t("msg_anti_triche"), "erreur");

        // Marquer l'échec localement immédiatement par sécurité
        localStorage.setItem("etat_" + userId, "echec");

        try {
          // Envoyer la réponse vide au backend
          const data = await soumettreReponse({
            userId,
            questionId,
            reponse: "",
          });

          // Mettre à jour l'état local pour afficher l'échec et la réponse correcte
          const rep = data.correctAnswer || "";
          const expl = data.explanation || "";
          const source = data.source_url || "";

          localStorage.setItem("rep_" + userId, rep);
          localStorage.setItem("expl_" + userId, expl);
          localStorage.setItem("source_url_" + userId, source);

          setReponseCorrecte(rep);
          setExplication(expl);
          setSourceUrl(source);
          setEtat("echec");
        } catch (error) {
          console.error("Erreur lors de l'envoi anti-triche:", error);
          // En cas d'erreur, on reste sur l'état échec local
          setEtat("echec");
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" && defiEnCours) {
        handleTriche();
      }
    };

    const handleBeforeUnload = (e) => {
      if (defiEnCours) {
        // Marquer l'échec immédiatement en local
        localStorage.setItem("etat_" + userId, "echec");

        // Version synchrone/fiable pour la fermeture
        fetch("/api/questions/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, questionId, userInput: "" }),
          keepalive: true,
        });
        // Note: pas de setState ici car la page se ferme
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [
    defiEnCours,
    userId,
    questionId,
    setDefiEnCours,
    t,
    afficherNotification,
  ]);

  const gererSoumission = useCallback(
    async ({ reponse }) => {
      setDefiEnCours(false);
      try {
        const data = await soumettreReponse({ userId, questionId, reponse });

        if (data.newTotalScore !== undefined) {
          const u = JSON.parse(localStorage.getItem("utilisateur") || "{}");
          u.total_score = data.newTotalScore;
          localStorage.setItem("utilisateur", JSON.stringify(u));
        }

        const rep = data.correctAnswer || "";
        const expl = data.explanation || "";
        const source = data.source_url || "";

        localStorage.setItem("rep_" + userId, rep);
        localStorage.setItem("expl_" + userId, expl);
        localStorage.setItem("source_url_" + userId, source);

        setReponseCorrecte(rep);
        setExplication(expl);
        setSourceUrl(source);

        if (data.isCorrect) {
          localStorage.setItem("etat_" + userId, "succes");
          confetti({
            particleCount: 120,
            spread: 80,
            origin: { y: 0.6 },
            colors: ["#000000", "#ffffff", "#10b981", "#f59e0b"],
          });
          afficherNotification(`Correct ! +${data.pointsEarned} pts`, "succes");
          setEtat("succes");

          // Rafraîchir les stats de l'utilisateur
          try {
            const stats = await obtenirStatsUtilisateur(userId);
            const utilisateurMisAJour = { ...donneesUtilisateur, ...stats };
            localStorage.setItem(
              "utilisateur",
              JSON.stringify(utilisateurMisAJour),
            );
            setDonneesUtilisateur(utilisateurMisAJour);
          } catch (e) {
            console.error("Erreur rafraîchissement stats:", e);
          }
        } else {
          localStorage.setItem("etat_" + userId, "echec");
          afficherNotification("Mauvaise réponse !", "erreur");
          setEtat("echec");
        }

        return data;
      } catch (err) {
        // Message guidé selon la cause (réseau, serveur, hors-ligne...).
        afficherNotification(traduireErreur(err, t), "erreur");
      }
    },
    [
      userId,
      questionId,
      donneesUtilisateur,
      setDonneesUtilisateur,
      afficherNotification,
      t,
    ],
  );

  const gererSkip = useCallback(async () => {
    try {
      const data = await skiperQuestion(userId);
      setQuestion(data.content || "");
      if (data.content)
        localStorage.setItem("derniere_question_" + userId, data.content);

      setQuestionId(data.id || "");
      if (data.id)
        localStorage.setItem("derniere_question_id_" + userId, data.id);

      setCategorie(data.category || "");
      if (data.category)
        localStorage.setItem("derniere_categorie_" + userId, data.category);

      setEtat("actif");
      afficherNotification("Nouvelle question !", "succes");
    } catch (err) {
      afficherNotification(
        err.response?.status === 403
          ? "Tu as déjà passé aujourd'hui !"
          : "Impossible de passer pour l'instant.",
        "erreur",
      );
    }
  }, [userId]);

  const gererDecouverte = useCallback(() => {
    setEtat("actif");
    setDefiEnCours(true);
    // Marquer le début du défi pour cette question spécifique (anti-rejeu local)
    if (userId && questionId) {
      localStorage.setItem("commence_" + userId, questionId);
    }
  }, [setDefiEnCours, userId, questionId]);

  const gererPartage = useCallback(() => {
    const texte = `Le Daily Muse m'a mis en difficulté aujourd'hui\n❓ « ${question} »\nCurieux de voir si tu t'en sors mieux que moi ! On compare nos scores ?\nhttps://daily-muse.fun`;

    if (navigator.share) {
      navigator.share({ title: "The Daily Muse", text: texte });
    } else {
      navigator.clipboard.writeText(texte);
      afficherNotification("Copié !", "succes");
    }
  }, [question]);

  return (
    <section className="vue vue-accueil">
      <div className="entete-accueil">
        <h2 className="titre-vue">{t("titre_enigme")}</h2>
        <BadgeStreak streak={donneesUtilisateur?.streak ?? 0} />
      </div>

      {chargement ? (
        <div
          className="carte"
          style={{ textAlign: "center", padding: "60px 20px" }}
        >
          <i
            className="ph ph-circle-notch icone-spin"
            style={{ fontSize: "40px", opacity: 0.5 }}
          />
        </div>
      ) : erreurChargement ? (
        <div className="carte carte-erreur-chargement">
          <i className="ph ph-cloud-warning" aria-hidden="true" />
          <p>{traduireErreur(erreurChargement, t)}</p>
          <button
            type="button"
            className="btn-reessayer"
            onClick={reessayerChargement}
          >
            <i className="ph ph-arrow-clockwise" aria-hidden="true" />
            {t("btn_reessayer")}
          </button>
        </div>
      ) : (
        <CarteQuestion
          etat={etat}
          question={question}
          categorie={categorie}
          reponseCorrecte={reponseCorrecte}
          explication={explication}
          sourceUrl={sourceUrl}
          onSoumettre={gererSoumission}
          onPartager={gererPartage}
          onSkip={gererSkip}
          onDecouvrir={gererDecouverte}
        />
      )}
    </section>
  );
};

export default VueAccueil;
