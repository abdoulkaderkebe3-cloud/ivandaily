import { Component } from "react";

// FrontiereErreur (ErrorBoundary)
// Capture toute erreur de rendu React et affiche un écran convivial
// au lieu d'une page blanche (« white screen of death »).
// Autonome : n'utilise ni contexte ni traductions (ils pourraient être la cause du crash),
// donc textes en dur bilingues courts.

const styles = {
  ecran: {
    position: "fixed",
    inset: 0,
    zIndex: 99999,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "18px",
    padding: "24px",
    textAlign: "center",
    background: "var(--bg, #09090b)",
    color: "var(--texte, #ededed)",
    fontFamily:
      "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  icone: { fontSize: "56px", lineHeight: 1, opacity: 0.85 },
  titre: {
    margin: 0,
    fontSize: "1.5rem",
    fontWeight: 600,
    letterSpacing: "-0.5px",
  },
  texte: {
    margin: 0,
    maxWidth: "320px",
    fontSize: "0.95rem",
    lineHeight: 1.5,
    opacity: 0.65,
  },
  bouton: {
    marginTop: "8px",
    padding: "14px 28px",
    border: "none",
    borderRadius: "99px",
    background: "var(--accent, #ffffff)",
    color: "var(--accent-texte, #000000)",
    fontSize: "0.95rem",
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: "inherit",
  },
};

class FrontiereErreur extends Component {
  constructor(props) {
    super(props);
    this.state = { aErreur: false };
  }

  static getDerivedStateFromError() {
    return { aErreur: true };
  }

  componentDidCatch(error, info) {
    // On journalise pour le debug sans exposer à l'utilisateur.
    console.error("Erreur capturée par la FrontiereErreur:", error, info);
  }

  gererRechargement = () => {
    // Recharge proprement l'application.
    window.location.reload();
  };

  render() {
    if (this.state.aErreur) {
      return (
        <div style={styles.ecran} role="alert" aria-live="assertive">
          <div style={styles.icone}>✦</div>
          <h1 style={styles.titre}>Oups, une erreur est survenue</h1>
          <p style={styles.texte}>
            L'application a rencontré un souci inattendu. Rechargez la page pour
            continuer votre défi.
            <br />
            <span style={{ opacity: 0.7 }}>
              Something went wrong — please reload the page.
            </span>
          </p>
          <button
            type="button"
            style={styles.bouton}
            onClick={this.gererRechargement}
          >
            Recharger
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default FrontiereErreur;
