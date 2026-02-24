import {
  getCommandeProduit,
  getConditionTransportCE,
  getLotProduitEnrichi,
} from "../collecteurExporatateur";
import {
  DEBUT_EXPEDITION,
  getCollecteurExportateurContract,
  getExportateurClientContract,
} from "../contract";
import {
  ajouterKeyValuesFileIpfs,
  deleteFromIPFSByCid,
  getFileFromPinata,
  stringifyAll,
} from "../ipfsUtils";
import { createMerkleTree } from "../frontMerkleUtils";
import { getConditionTransportPC, getRecolte } from "./collecteurProducteur";
import { getActeur } from "./gestionnaireActeurs";
import { getParcelle } from "./producteur";
import {
  filtrerLotProduitData,
  filtrerParcelleData,
  filtrerRecolteData,
} from "../onChain/frontOnChainUtils";
import {
  exportateurClientRead,
  getExportateurClientWrite,
} from "../../config/onChain/frontContracts";
import { hasRole } from "../roles";
import { uploadExpedition } from "../ifps/exportateurClient";

const collecteurExportateur = await getCollecteurExportateurContract();

/**
 *
 * @param {Array} _idCommandeProduits commandes produits que forme l'article
 * @param {number} _prix
 * @param {Object} _metadata pour stocker les data sup de l'expedition
 */
export const ajouterExpedition = async (
  _idCommandeProduits,
  _prix,
  _metadata
) => {
  // CALCULER LE ROOT MERKLE A L'ARTICLE.
  console.log("Recuperation des data pour merkle root...");
  const allData = await getAllDataAnterieur(_idCommandeProduits);
  const tree = await createMerkleTree(allData);
  const merkleRoot = tree.root;
  console.log("Merkle root obtenue : ", merkleRoot);

  // Ajouter leaves a metadata
  const metadata = { ..._metadata, leavesMerkle: tree.leaves };

  const exportateurClient = await getExportateurClientWrite();

  // Pour stocker cid ipfs expedition
  let cid;

  try {
    // Uploader metadata sur ipfs
    const resIpfs = await uploadExpedition(metadata);
    cid = resIpfs.cid;

    const res = await exportateurClient.write("ajouterExpedition", [
      _idCommandeProduits,
      _prix,
      cid,
      merkleRoot,
    ]);

    // ajouter hash transaction aux keyvalues du fichier sur ipfs
    await ajouterKeyValuesFileIpfs(cid, { hashTransaction: res.hash });
    console.log("Ajout de keyvalues a ipfs :", true);

    return res;
  } catch (error) {
    console.error("Creation d'une article : ", error);

    // supprimer le fichier ipfs si erreur
    if (cid !== "") deleteFromIPFSByCid(cid);

    throw new Error("Creation article.");
  }
};

/**
 * Recupere tous les hashs feuilles d'une expedition
 * @param {Array} _idCommandeProduits ids des commandes de lot produits
 * @returns {Array}
 */
export const getAllDataAnterieur = async (_idCommandeProduits) => {
  const allData = [];
  // Recuperation de tous les donnees anterieur a l'expedition
  const parcelles = await getParcellesExpedition({
    idCommandeProduit: _idCommandeProduits,
  });
  allData.push(...filtrerParcelleData(parcelles));
  const recoltes = await getRecoltesExpedition({
    idCommandeProduit: _idCommandeProduits,
  });
  allData.push(...filtrerRecolteData(recoltes));
  const lotProduits = await getLotProduisExpedition({
    idCommandeProduit: _idCommandeProduits,
  });
  allData.push(...filtrerLotProduitData(lotProduits));
  const conditionsTransport = await getConditionsTransportExpedition({
    idCommandeProduit: _idCommandeProduits,
  });
  allData.push(...conditionsTransport);

  return stringifyAll(allData);
};

/**
 *
 * @param {string} _ref
 * @returns {object}
 */
export const getDetailsExpeditionByRef = async (_ref) => {
  try {
    const contrat = await getExportateurClientContract();
    // recuperer info on-chain
    const expeditionOnChain = await contrat.getExpeditionByReference(_ref);

    // convertir en array
    const idCommandeProduit = Object.values(
      expeditionOnChain.idCommandeProduit
    );

    let expeditionComplet = {
      id: Number(expeditionOnChain.id),
      ref: expeditionOnChain.ref,
      idCommandeProduit: idCommandeProduit.map((el) => Number(el)),
      quantite: Number(expeditionOnChain.quantite),
      prix: Number(expeditionOnChain.prix),
      exportateur: await getActeur(expeditionOnChain.exportateur),
      cid: expeditionOnChain.cid,
      rootMerkle: expeditionOnChain.rootMerkle,
      certifier: expeditionOnChain.certifier,
      cidCertificat: expeditionOnChain.cidCertificat,
    };
    // recuperer info off-chain
    const expeditionIpfs = await getFileFromPinata(expeditionComplet.cid);
    expeditionComplet = {
      ...expeditionComplet,
      ...expeditionIpfs.data.items,
      ...expeditionIpfs?.keyvalues,
    };
    return expeditionComplet;
  } catch (error) {
    console.error("Erreur recuperation expedition by ref : ", error);
    throw new Error("Erreur recuperation expedition by ref");
  }
};

/**
 *
 * @param {object} _expedition
 * @returns {object}
 */
export const getParcellesExpedition = async (_expedition) => {
  // recuperer les ids recolte
  let idRecoltes = [];
  for (let id of _expedition.idCommandeProduit) {
    try {
      const commande = await getCommandeProduit(id);
      const lotProduit = await getLotProduitEnrichi(commande.idLotProduit);
      idRecoltes.push(...lotProduit.idRecolte);
    } catch (error) {
      console.error("Recuperation des ids des lot produits : ", error);
      return;
    }
  }
  // recuperer les ids parcelles
  let idParcelles = [];
  for (let id of idRecoltes) {
    try {
      const recolte = await getRecolte(id);
      idParcelles.push(...recolte.idParcelle);
    } catch (error) {
      console.error("Recuperation ids recoltes : ", error);
      return;
    }
  }

  // SUPPRIMER LES DOUBLANTS
  idParcelles = [...new Set(idParcelles)];

  // recuperer les parcelles
  let parcelles = [];
  for (let id of idParcelles) {
    const parcelle = await getParcelle(id);
    parcelles.push(parcelle);
  }

  return parcelles;
};

/**
 *
 * @param {object} _expedition
 * @returns {object}
 */
export const getRecoltesExpedition = async (_expedition) => {
  // recuperer les ids recolte
  let idRecoltes = [];
  for (let id of _expedition.idCommandeProduit) {
    try {
      const commande = await getCommandeProduit(id);
      const lotProduit = await getLotProduitEnrichi(commande.idLotProduit);
      idRecoltes.push(...lotProduit.idRecolte);
    } catch (error) {
      console.error("Recuperation des ids des lot produits : ", error);
      return;
    }
  }

  // SUPPRIMER LES DOUBLANTS
  idRecoltes = [...new Set(idRecoltes)];

  // recuperer les recoltes
  let recoltes = [];
  for (let id of idRecoltes) {
    const recolte = await getRecolte(id);
    recoltes.push(recolte);
  }

  return recoltes;
};

/**
 *
 * @param {object} _expedition
 * @returns {object}
 */
export const getLotProduisExpedition = async (_expedition) => {
  // recuperer les ids des lot de produits (collecteur)
  let idLotProduits = [];
  for (let id of _expedition.idCommandeProduit) {
    try {
      const commande = await collecteurExportateur.getCommande(id);
      idLotProduits.push(commande.idLotProduit);
    } catch (error) {
      console.error("Recuperation des ids des lot produits : ", error);
      return;
    }
  }

  // suprimmer les doublants
  idLotProduits = [...new Set(idLotProduits)];

  // recuperer les lot produits
  let lotProduits = [];
  for (let id of idLotProduits) {
    const lotProduit = await getLotProduitEnrichi(id);
    lotProduits.push(lotProduit);
  }

  return lotProduits;
};

/**
 *
 * @param {object} _expedition
 * @returns {object}
 */
export const getConditionsTransportExpedition = async (_expedition) => {
  let conditions = [];
  let idCommandeRecoltes = [];
  // recuperer les conditions transport CE
  for (let id of _expedition.idCommandeProduit) {
    const condition = await getConditionTransportCE(id);
    if (condition.cid && condition.cid !== "") conditions.push(condition);
    // recuperer les ids des commandes recoltes
    try {
      const commande = await collecteurExportateur.getCommande(id);
      const lotProduit = await collecteurExportateur.getLotProduit(
        commande.idLotProduit
      );
      idCommandeRecoltes.push(...lotProduit.idCommandeRecoltes);
    } catch (error) {
      console.error("Recuperation des ids des commandes recoltes : ", error);
      return;
    }
  }

  // suprimmer les doublants
  idCommandeRecoltes = [...new Set(idCommandeRecoltes)];

  // recuperer les conditions transport PC
  for (let id of idCommandeRecoltes) {
    const condition = await getConditionTransportPC(id);
    if (condition.cid && condition.cid !== "") conditions.push(condition);
  }

  return conditions;
};

// Recuperer expedition par id
export const getExpedition = async (id, roles = [], account = "") => {
  try {
    const exp = await exportateurClientRead.read("getExpedition", id);

    // ignore les expeditions n'appartenant pas a l'exportateur et non certificateur
    if (
      hasRole(roles, 6) &&
      !hasRole(roles, 2) &&
      account.toLowerCase() !== exp.exportateur.toLowerCase()
    )
      return { isProprietaire: false };

    return await getDetailsExpeditionByRef(exp.ref);
  } catch {
    /* empty */
  }
};

// Recuper tous les expeditions d'un coup
export const getAllExpeditions = async () => {
  try {
    const count = Number(
      await exportateurClientRead.read("compteurExpeditions")
    );
    let allExpeditions = [];
    for (let i = count; i >= DEBUT_EXPEDITION; i--) {
      const exp = await getExpedition(i);
      if (!exp || !exp.id) continue;
      // Ajoute un a un les expeditions dans allExpeditions
      allExpeditions.push(exp);
    }
    return allExpeditions;
  } catch (e) {
    console.error("Erreur chargement expéditions: ", e?.message || e);
  }
};
