import { useAppContexte } from "../../Contexte/AppContexte";

const EtatEchec = ({ reponseCorrecte, explication, sourceUrl }) => {
  const { t } = useAppContexte();

  return (
    <div className="etat-resultat etat-echec">
      <div className="icone-resultat icone-echec">
        <i className="ph ph-warning-circle" />
      </div>
      <h3>{t("titre_echec")}</h3>

      <p className="label-bonne-reponse">La réponse était :</p>
      <p className="bonne-reponse">
        {reponseCorrecte || "..."}
      </p>

      <p style={{ opacity: 0.7, fontSize: "0.9rem", marginTop: "12px", fontStyle: "italic" }}>
        {explication || ""}
      </p>

      {sourceUrl && (
        <div style={{ marginTop: "16px", marginBottom: "16px" }}>
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="lien-ressource"
          >
            <i className="ph ph-link" /> En savoir plus
          </a>
        </div>
      )}

      <p className="message-resultat">{t("msg_pas_loin")}</p>
    </div>
  );
};

export default EtatEchec;