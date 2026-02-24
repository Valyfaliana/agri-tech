import { getIPFSURL } from "../../utils/ipfsUtils";

/* eslint-disable react/prop-types */
const IntrantsDisplay = ({
  intrants,
  maxVisible = 3,
  dateRecolte,
  dateRecoltePrecedente,
  isFalsify = false
}) => {
  // Fonction pour formater la période d'application
  const formatPeriodeApplication = () => {
    if (!dateRecolte) return "";
    const dateDebut = dateRecoltePrecedente
      ? new Date(dateRecoltePrecedente).toLocaleDateString("fr-FR", {
          day: "2-digit",
          month: "short",
        })
      : "Début parcelle";
    const dateFin = new Date(dateRecolte).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
    });
    return `Période: ${dateDebut} → ${dateFin}`;
  };

  if (!intrants || intrants.length === 0) {
    return (
      <div className="mb-2">
        {dateRecolte && (
          <div className="mt-1 mb-1">
            <small className="text-muted">{formatPeriodeApplication()}</small>
          </div>
        )}
        <div className="mt-1">
          <span className="badge bg-light text-muted">
            Aucun intrant enregistré
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-2">
      {dateRecolte && (
        <div className="mt-1 mb-1">
          <small className="text-muted">{formatPeriodeApplication()}</small>
        </div>
      )}
      <div className="mt-1">
        {intrants.slice(0, maxVisible).map((intrant, index) => {
          let badgeClass = intrant.valider ? "bg-success" : "bg-secondary";
          // Si falsifier -> bg-danger
          if (isFalsify) badgeClass = "bg-danger";

          const tooltipText = `${
            intrant.nom || intrant.type || "Intrant"
          } - Ajouté le: ${intrant.dateAjout || "Date inconnue"}${
            intrant.quantite ? ` - Quantité: ${intrant.quantite}` : ""
          }${intrant.unite ? ` ${intrant.unite}` : ""}${
            intrant.description ? ` - ${intrant.description}` : ""
          } - ${intrant.valider ? "✓ certifiée" : "X non certifiée"}`;

          return (
            <a
              key={index}
              className={`badge ${badgeClass} me-1 mb-1`}
              title={tooltipText}
              style={{ cursor: intrant.valider ? "pointer" : "help" }}
              onClick={(e) => !intrant.valider && e.preventDefault()} // Non cliquable si non certifier
              href={intrant.valider ? getIPFSURL(intrant.certificat) : undefined} // Ouvrir la certificat de l'intrant
              target={"_blank"}
              rel="noopener noreferrer"
            >
              {intrant.nom || intrant.type || "Intrant"}
              {intrant.quantite && (
                <small className="ms-1">
                  ({intrant.quantite}
                  {intrant.unite || ""})
                </small>
              )}
            </a>
          );
        })}
        {intrants.length > maxVisible && (
          <span
            className="badge bg-light text-dark"
            title={`Autres intrants: ${intrants
              .slice(maxVisible)
              .map((i) => i.nom || i.type || "Intrant")
              .join(", ")}`}
            style={{ cursor: "help" }}
          >
            +{intrants.length - maxVisible} autres
          </span>
        )}
      </div>
    </div>
  );
};

export default IntrantsDisplay;
