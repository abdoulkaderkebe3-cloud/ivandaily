import { useAppContexte } from "../../Contexte/AppContexte";

const EtatSucces = ({ explication, sourceUrl }) => {
  const { t } = useAppContexte();

  return (
    <div className="etat-resultat etat-succes">
      <div className="icone-resultat icone-succes">
        <i className="ph ph-check" />
      </div>
      <h3>{t("titre_succes")}</h3>

      {explication && (
        <p style={{ opacity: 0.7, fontSize: "0.9rem", marginTop: "12px", fontStyle: "italic" }}>
          {explication}
        </p>
      )}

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

      <p className="message-resultat">{t("msg_revenir")}</p>
    </div>
  );
};

export default EtatSucces;