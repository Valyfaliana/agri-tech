import { getFileFromPinata, getMetadataFromPinata } from "./ipfsUtils";

export const getIntrantsDetails = async (intrants) => {
  let intrantsDetails = [];
  for (let intrant of intrants) {
    const detail = await getFileFromPinata(intrant.cid);
    const metadata = await getMetadataFromPinata(intrant.cid);
    intrantsDetails.push({
      ...intrant,
      ...detail.data.items,
      ...metadata.keyvalues,
      id: metadata.id,
      valider: Boolean(metadata.keyvalues.valider == "true"),
    });
  }
  console.log("Intrant details : ", intrantsDetails);

  return intrantsDetails;
};
