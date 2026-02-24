import { uploadConsolidatedData } from "../ipfsUtils";

/**
 *
 * @param {string} _nomProduit
 * @param {Date} _dateExpedition
 * @param {string} _lieuDepart
 * @param {string} _destination
 * @param {string} _typeTransport
 */
export const uploadExpedition = async (metadata) => {
  try {
    const expeditionConsolidee = {
      type: "expedition",
      nomProduit: metadata.nomProduit,
      dateExpedition: metadata.dateExpedition,
      lieuDepart: metadata.lieuDepart,
      destination: metadata.destination,
      typeTransport: metadata.typeTransport,
      leavesMerkle: metadata.leavesMerkle,
      timestamp: Date.now(),
      version: "1.0",
    };
    const articleUpload = await uploadConsolidatedData(
      expeditionConsolidee,
      "expedition"
    );
    return articleUpload;
  } catch (error) {
    console.error("Upload expedition : ", error);
    return;
  }
};
