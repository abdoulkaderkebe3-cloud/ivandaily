import { useAppContexte } from "../Contexte/AppContexte";

const CommunityFooter = () => {
  const { afficherNotification } = useAppContexte();

  const gererRejoindreCommunaute = () => {
    window.open("https://whatsapp.com/channel/0029Vb6avN0InlqWut6HV70k", "_blank");
  };

  const gererParrainage = async () => {
    const texte = "Rejoins-moi sur The Daily Muse pour relever le défi quotidien ! 💡";
    
    if (navigator.share) {
      try {
        await navigator.share({ title: "The Daily Muse", text: texte, url: "https://daily-muse.fun" });
      } catch (err) {
        // L'utilisateur a annulé le partage
        return;
      }
    } else {
      navigator.clipboard.writeText(texte + "\nhttps://daily-muse.fun");
      afficherNotification("Lien de parrainage copié !", "succes");
    }
  };

  return (
    <>
      <div className="carte footer-profil" style={{ padding: '30px 24px' }}>
        <button 
          onClick={gererRejoindreCommunaute}
          type="button"
          style={{
            backgroundColor: '#ffffff',
            color: '#000000',
            width: '100%',
            padding: '16px',
            borderRadius: '16px',
            fontWeight: '700',
            fontSize: '0.85rem',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            border: 'none',
            marginBottom: '24px'
          }}
        >
          REJOINDRE LA COMMUNAUTÉ
        </button>

        <div style={{ height: '1px', backgroundColor: 'var(--bordure)', width: '100%', marginBottom: '24px', opacity: 0.5 }} />

        <button 
          onClick={gererParrainage}
          type="button"
          style={{
            backgroundColor: 'transparent',
            color: 'var(--texte)',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            width: '100%',
            fontWeight: '700',
            fontSize: '0.85rem',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            padding: 0
          }}
        >
          <i className="ph ph-share-network" style={{ fontSize: '1.3rem' }} />
          <span>PARRAINER UN AMI</span>
        </button>
      </div>

      <div style={{ 
        marginTop: "10px", 
        textAlign: "center", 
        fontSize: "0.85rem", 
        fontWeight: '600'
      }}>
        <a 
          href="https://linktr.ee/VisoStudio.co" 
          target="_blank" 
          rel="noopener noreferrer" 
          style={{ color: "#3b82f6", textDecoration: "underline" }}
        >
          Liens utiles
        </a>
        <span style={{ margin: '0 6px', color: 'var(--texte)', opacity: 0.8 }}>et</span>
        <a 
          href="/conditions/condition.html" 
          target="_blank" 
          rel="noopener noreferrer" 
          style={{ color: "#3b82f6", textDecoration: "underline" }}
        >
          conditions d'utilisations
        </a>
      </div>
    </>
  );
};

export default CommunityFooter;
