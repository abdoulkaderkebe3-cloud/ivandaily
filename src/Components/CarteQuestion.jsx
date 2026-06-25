import EtatIntro from "./etatsQuestion/EtatIntro";
import EtatActif from "./etatsQuestion/EtatActif";
import EtatSucces from "./etatsQuestion/EtatSucces";
import EtatEchec from "./etatsQuestion/EtatEchec";

// etat → "actif" | "succes" | "echec"
const CarteQuestion = ({
  etat = "actif",
  question,
  categorie,
  reponseCorrecte,
  explication,
  sourceUrl,
  onSoumettre,
  onPartager,
  onDecouvrir,
}) => {
  return (
    <div className="carte carte-question">
      {(etat === "succes" || etat === "echec") && (
        <button
          className="btn-partage"
          onClick={onPartager}
          aria-label="Partager la question"
        >
          <i className="ph ph-share-network" />
        </button>
      )}

      {etat === "intro" ? (
        <EtatIntro onDecouvrir={onDecouvrir} />
      ) : (
        <>
          {etat === "actif" && (
            <EtatActif
              question={question}
              categorie={categorie}
              onSoumettre={onSoumettre}
            />
          )}

          {etat === "succes" && (
            <EtatSucces
              explication={explication}
              sourceUrl={sourceUrl}
            />
          )}

          {etat === "echec" && (
            <EtatEchec
              reponseCorrecte={reponseCorrecte}
              explication={explication}
              sourceUrl={sourceUrl}
            />
          )}
        </>
      )}
    </div>
  );
};

export default CarteQuestion;