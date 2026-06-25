import { useAppContexte } from "../../Contexte/AppContexte";

const EtatIntro = ({ onDecouvrir }) => {
  const { t } = useAppContexte();

  return (
    <div className="etat-resultat etat-intro">
      <div className="icone-resultat" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "var(--accent)" }}>
        <i className="ph ph-timer" style={{ fontSize: "44px" }} />
      </div>

      <h3 style={{ 
        fontFamily: "var(--police-serif)", 
        fontSize: "1.8rem", 
        marginBottom: "12px",
        color: "var(--accent)" 
      }}>
        {t("bulle_intro")}
      </h3>

      <p style={{ 
        opacity: 0.5, 
        fontSize: "0.95rem", 
        lineHeight: "1.5", 
        maxWidth: "300px", 
        margin: "0 auto 32px" 
      }}>
        {t("texte_intro")}
      </p>
      
      <button 
        onClick={onDecouvrir}
        className="btn-decouvrir"
        style={{ 
          maxWidth: "320px", 
          margin: "0 auto",
          textTransform: "uppercase",
          letterSpacing: "2px",
          height: "64px",
          background: "#ffffff",
          color: "#000000",
          borderRadius: "18px",
          fontWeight: "800"
        }}
      >
        {t("btn_decouvrir")}
      </button>
    </div>
  );
};

export default EtatIntro;
