import { useState, useEffect, useRef } from "react";
import { useAppContexte } from "../Contexte/AppContexte";
import { traduireErreur } from "../services/erreurs";

const MessageErreur = ({ message, succes }) => {
  if (!message) return null;
  return (
    <div className={`message-erreur ${succes ? "succes" : "erreur-secousse"}`}>
      <i className={`ph ${succes ? "ph-check-circle" : "ph-warning-circle"}`} />
      <span>{message}</span>
    </div>
  );
};

const EcranConnexion = ({
  onConnexion,
  onInscriptionInitiate,
  onInscriptionVerify,
  onMotDePasseOublieInitiate,
  onMotDePasseOublieVerify,
}) => {
  const { t, theme, basculerTheme, langue, basculerLangue } = useAppContexte();
  const codeRef = useRef(null);

  // Modes possibles: "login", "register_init", "register_verify", "forgot_init", "forgot_verify"
  const [mode, setMode] = useState("login");

  const [erreur, setErreur] = useState("");
  const [messageSucces, setMessageSucces] = useState("");
  const [errors, setErrors] = useState({});
  const [chargement, setChargement] = useState(false);

  const [pseudo, setPseudo] = useState("");
  const [identite, setIdentite] = useState(""); // Sert d'email ou username
  const [motDePasse, setMotDePasse] = useState("");
  const [code, setCode] = useState("");
  const [voirMotDePasse, setVoirMotDePasse] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [accepterConditions, setAccepterConditions] = useState(false);

  // Sécurité: Rate limiting & Verrouillage
  const [tentatives, setTentatives] = useState(0);
  const [verrouilleJusqua, setVerrouilleJusqua] = useState(0);
  const [tempsRestant, setTempsRestant] = useState(0);

  // Gestion du décompte de verrouillage
  useEffect(() => {
    let interval;
    if (verrouilleJusqua > Date.now()) {
      const majReste = () => {
        const reste = Math.ceil((verrouilleJusqua - Date.now()) / 1000);
        if (reste <= 0) {
          setTempsRestant(0);
          setTentatives(0);
          if (interval) clearInterval(interval);
        } else {
          setTempsRestant(reste);
        }
      };

      majReste();
      interval = setInterval(majReste, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [verrouilleJusqua]);

  // Auto-focus sur le champ code quand on change d'étape
  useEffect(() => {
    if (
      (mode === "register_verify" || mode === "forgot_verify") &&
      codeRef.current
    ) {
      codeRef.current.focus();
    }
  }, [mode]);

  const reinitialiserChamps = (nouveauMode) => {
    setMode(nouveauMode);
    setErrors({});
    setErreur("");
    setMessageSucces("");
    if (
      nouveauMode === "login" ||
      nouveauMode === "register_init" ||
      nouveauMode === "forgot_init"
    ) {
      setMotDePasse("");
      setCode("");
    }
  };

  const validerFormulaire = () => {
    const nouveauxErrors = {};
    if (mode === "register_init") {
      if (!pseudo.trim()) nouveauxErrors.pseudo = true;
      if (!identite.trim() || !identite.includes("@"))
        nouveauxErrors.identite = true;
      if (!motDePasse || motDePasse.trim().length < 8)
        nouveauxErrors.motDePasse = true;
      if (!accepterConditions) nouveauxErrors.accepterConditions = true;
    } else if (mode === "register_verify") {
      if (!code.trim()) nouveauxErrors.code = true;
    } else if (mode === "forgot_init") {
      if (!identite.trim() || !identite.includes("@"))
        nouveauxErrors.identite = true;
    } else if (mode === "forgot_verify") {
      if (!code.trim()) nouveauxErrors.code = true;
      if (!motDePasse || motDePasse.trim().length < 8)
        nouveauxErrors.motDePasse = true;
    } else {
      if (!identite.trim()) nouveauxErrors.identite = true;
      if (!motDePasse.trim()) nouveauxErrors.motDePasse = true;
    }

    setErrors(nouveauxErrors);
    return Object.keys(nouveauxErrors).length === 0;
  };

  // Traduction des erreurs déléguée au service centralisé
  // (gère aussi le réseau, le hors-ligne et le timeout de façon cohérente).
  const messageErreur = (err) => traduireErreur(err, t);

  const gererSoumission = async () => {
    if (!validerFormulaire()) {
      if (mode === "register_init" && !accepterConditions) {
        setErreur(t("err_accepter_conditions"));
      } else {
        setErreur(
          t("err_remplir_champs") || "Veuillez remplir tous les champs.",
        );
      }
      // Trigger shake
      const div = document.querySelector(".message-erreur");
      if (div) {
        div.classList.remove("erreur-secousse");
        void div.offsetWidth; // trigger reflow
        div.classList.add("erreur-secousse");
      }
      return;
    }

    if (verrouilleJusqua > Date.now()) {
      setErreur(t("err_trop_de_tentatives").replace("{n}", tempsRestant));
      return;
    }

    setErreur("");
    setMessageSucces("");
    setChargement(true);

    try {
      if (mode === "register_init") {
        const data = await onInscriptionInitiate({
          pseudo,
          identite,
          motDePasse,
        });
        setSessionId(data.sessionId);
        setMessageSucces(t("msg_otp_envoye"));
        setMode("register_verify");
      } else if (mode === "register_verify") {
        await onInscriptionVerify({ sessionId, code });
      } else if (mode === "forgot_init") {
        // Sécurité: Reset uniforme pour éviter l'énumération
        try {
          const identiteFormatee = identite.trim();
          const data = await onMotDePasseOublieInitiate(identiteFormatee);
          setSessionId(data.sessionId);
        } catch {
          // On ignore l'erreur (ex: 404) pour rester uniforme (anti-énumération de comptes)
          console.warn("Audit Sécurité: Reset intercepté pour anonymisation");
        }
        setMessageSucces(t("msg_reset_envoye"));
        setMode("forgot_verify");
      } else if (mode === "forgot_verify") {
        await onMotDePasseOublieVerify({
          sessionId,
          code,
          newPassword: motDePasse,
        });
        setMessageSucces(t("msg_mdp_change"));
        reinitialiserChamps("login");
      } else {
        await onConnexion({ identite, motDePasse });
        setTentatives(0); // Succès: on reset le compteur
      }
    } catch (err) {
      if (mode === "login") {
        const nouvellesTentatives = tentatives + 1;
        setTentatives(nouvellesTentatives);
        if (nouvellesTentatives >= 5) {
          setVerrouilleJusqua(Date.now() + 30000); // 30 secondes
        }
      }
      setErreur(messageErreur(err));
    } finally {
      setChargement(false);
    }
  };

  const renvoyerCode = async () => {
    setChargement(true);
    setErreur("");
    try {
      if (mode === "register_verify") {
        await onInscriptionInitiate({ pseudo, identite, motDePasse });
      } else if (mode === "forgot_verify") {
        await onMotDePasseOublieInitiate(identite);
      }
      setMessageSucces(t("msg_otp_envoye") || "Code renvoyé !");
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setChargement(false);
    }
  };

  const gererTouche = (e) => {
    if (e.key === "Enter") gererSoumission();
  };

  let titre = t("titre_connexion");
  let btnTexte = t("btn_connexion");
  if (mode.startsWith("register")) {
    titre = t("titre_inscription");
    btnTexte =
      mode === "register_verify"
        ? t("btn_verifier_creer")
        : t("btn_inscription");
  } else if (mode.startsWith("forgot")) {
    titre = t("titre_oublie");
    btnTexte =
      mode === "forgot_verify" ? t("btn_reinitialiser") : t("btn_envoyer_code");
  }

  return (
    <div className="ecran-connexion">
      <div className="carte-connexion">
        <div className="logo-connexion">
          <i className="ph ph-asterisk-simple" />
        </div>

        <h1 className="titre-app">{t("nom_app")}</h1>
        <p className="sous-titre">Viso Studio Community</p>

        <h2 className="titre-formulaire">{titre}</h2>

        <div className="formulaire-connexion">
          <MessageErreur message={erreur} />
          <MessageErreur message={messageSucces} succes={true} />

          {/* Etape 1 Inscription */}
          {mode === "register_init" && (
            <input
              type="text"
              placeholder={t("ph_pseudo")}
              value={pseudo}
              onChange={(e) => {
                setPseudo(e.target.value);
                if (errors.pseudo)
                  setErrors((prev) => ({ ...prev, pseudo: false }));
              }}
              onKeyDown={gererTouche}
              autoComplete="username"
              className={errors.pseudo ? "input-erreur" : ""}
            />
          )}

          {/* Email / Username */}
          {(mode === "login" ||
            mode === "register_init" ||
            mode === "forgot_init" ||
            mode === "register_verify" ||
            mode === "forgot_verify") && (
            <input
              type={
                mode === "login" || mode === "forgot_init" ? "text" : "email"
              }
              placeholder={
                mode === "login" || mode === "forgot_init"
                  ? t("ph_identite")
                  : "Email"
              }
              value={identite}
              readOnly={mode === "register_verify" || mode === "forgot_verify"}
              onChange={(e) => {
                if (mode !== "register_verify" && mode !== "forgot_verify") {
                  setIdentite(e.target.value);
                  if (errors.identite)
                    setErrors((prev) => ({ ...prev, identite: false }));
                }
              }}
              onKeyDown={gererTouche}
              autoComplete={mode === "login" ? "username" : "email"}
              className={`${errors.identite ? "input-erreur" : ""} ${mode === "register_verify" || mode === "forgot_verify" ? "input-verrouille" : ""}`}
              style={
                mode === "register_verify" || mode === "forgot_verify"
                  ? {
                      opacity: 0.7,
                      backgroundColor: "#f0f0f0",
                      cursor: "not-allowed",
                    }
                  : {}
              }
            />
          )}

          {/* Code (OTP) */}
          {(mode === "register_verify" || mode === "forgot_verify") && (
            <input
              ref={codeRef}
              type="text"
              placeholder={t("ph_code_otp")}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (errors.code)
                  setErrors((prev) => ({ ...prev, code: false }));
              }}
              onKeyDown={gererTouche}
              className={errors.code ? "input-erreur" : ""}
            />
          )}

          {/* Mot de passe */}
          {(mode === "login" ||
            mode === "register_init" ||
            mode === "forgot_verify") && (
            <div style={{ position: "relative", marginBottom: "15px" }}>
              <input
                type={voirMotDePasse ? "text" : "password"}
                placeholder={
                  mode === "forgot_verify"
                    ? t("ph_nouveau_mot_de_passe")
                    : t("ph_mot_de_passe")
                }
                value={motDePasse}
                onChange={(e) => {
                  setMotDePasse(e.target.value);
                  if (errors.motDePasse)
                    setErrors((prev) => ({ ...prev, motDePasse: false }));
                }}
                onKeyDown={gererTouche}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                style={{ marginBottom: 0, paddingRight: "50px" }}
                className={errors.motDePasse ? "input-erreur" : ""}
              />
              <button
                type="button"
                onClick={() => setVoirMotDePasse((v) => !v)}
                className="btn-voir-mdp"
                style={{
                  position: "absolute",
                  right: "14px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: "auto",
                  padding: "0",
                  background: "transparent",
                  border: "none",
                  color: "var(--texte)",
                  opacity: 0.5,
                  fontSize: "1.1rem",
                }}
              >
                <i
                  className={`ph ${voirMotDePasse ? "ph-eye-slash" : "ph-eye"}`}
                />
              </button>
            </div>
          )}

          {(mode === "register_init" || mode === "forgot_verify") && (
            <p
              style={{
                fontSize: "0.75rem",
                opacity: 0.5,
                marginTop: "-8px",
                marginBottom: "12px",
                textAlign: "left",
              }}
            >
              {t("h_huit_caracteres")}
            </p>
          )}

          <button
            type="button"
            disabled={chargement || tempsRestant > 0}
            onClick={gererSoumission}
          >
            {chargement ? (
              <i className="ph ph-circle-notch icone-spin-petit" />
            ) : tempsRestant > 0 ? (
              `${tempsRestant}s`
            ) : (
              btnTexte
            )}
          </button>

          {mode === "register_init" && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginTop: "12px",
                marginBottom: "5px",
                width: "100%",
                justifyContent: "center",
              }}
            >
              <input
                type="checkbox"
                id="checkbox-conditions"
                className="checkbox-conditions"
                checked={accepterConditions}
                onChange={(e) => {
                  setAccepterConditions(e.target.checked);
                  if (errors.accepterConditions)
                    setErrors((prev) => ({
                      ...prev,
                      accepterConditions: false,
                    }));
                }}
              />
              <label
                htmlFor="checkbox-conditions"
                style={{
                  fontSize: "0.85rem",
                  cursor: "pointer",
                  userSelect: "none",
                  opacity: 0.9,
                }}
              >
                {t("accepter_conditions")}{" "}
                <a
                  href="/conditions/condition.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{ color: "#3b82f6", textDecoration: "underline" }}
                >
                  {t("conditions_utilisations")}
                </a>
              </label>
            </div>
          )}

          {mode === "login" && (
            <>
              <div
                style={{
                  textAlign: "center",
                  width: "100%",
                  marginTop: "15px",
                }}
              >
                <span
                  className="lien-bascule"
                  onClick={() => reinitialiserChamps("forgot_init")}
                  style={{ display: "inline-block", textDecoration: "none" }}
                >
                  {t("mot_de_passe_oublie")}
                </span>
              </div>
            </>
          )}
        </div>

        <p
          className="lien-bascule"
          onClick={() =>
            reinitialiserChamps(
              mode.startsWith("register") ? "login" : "register_init",
            )
          }
          style={{ marginTop: mode === "login" ? "10px" : "20px" }}
        >
          {mode.startsWith("register")
            ? t("deja_un_compte")
            : t("pas_de_compte")}
        </p>

        {mode.startsWith("forgot") && (
          <p
            className="lien-bascule"
            onClick={() => reinitialiserChamps("login")}
          >
            {t("retour_connexion")}
          </p>
        )}

        {(mode === "register_verify" || mode === "forgot_verify") && (
          <div
            style={{
              marginTop: "15px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <span
              className="lien-bascule"
              onClick={() =>
                setMode(
                  mode === "register_verify" ? "register_init" : "forgot_init",
                )
              }
            >
              <i className="ph ph-arrow-left" style={{ marginRight: "5px" }} />
              Modifier les informations
            </span>
            <span
              className="lien-bascule"
              onClick={renvoyerCode}
              style={{ color: "var(--accent)", fontWeight: "600", opacity: 1 }}
            >
              Renvoyer le code
            </span>
          </div>
        )}

        <div className="controles-bas">
          <button type="button" onClick={basculerTheme} className="btn-icone">
            <i className={`ph ${theme === "dark" ? "ph-sun" : "ph-moon"}`} />
          </button>
          <button type="button" onClick={basculerLangue} className="btn-icone">
            <i className="ph ph-globe" />
            <span className="indicateur-langue">
              {langue?.toUpperCase() || "FR"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default EcranConnexion;
