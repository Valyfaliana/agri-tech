import {
  apiCreateMerkleTree,
  apiGetStructureMerkle,
  apiHashData,
} from "../api/frontApiMerkleTree";

/**
 * Crée un arbre de Merkle à partir d'un tableau de data
 * @param {Array<Object>} _dataArray - Tableau de data
 * @returns {Object} contenant les infos utiles a l'arbre de merkle.
 */
export const createMerkleTree = async (_dataArray) => {
  const tree = await apiCreateMerkleTree(_dataArray);
  console.log("||||||||| Arbre de merkle recuperer depuis watcher : ", tree);
  return tree.data;
};

/**
 * Crée un arbre de Merkle à partir d'un tableau de data
 * @param {Array<Object>} _dataArray - Tableau de data
 * @returns {Object} contenant les infos utiles a l'arbre de merkle.
 */
export const getStructureMerkleTree = async (_dataArray) => {
  const res = await apiGetStructureMerkle(_dataArray);
  console.log("||||||| Structure merkle tree depuis watcher : ", res.data);
  return res.data;
};

// Chercher donnee falsifier et le marquer
export const searchDataFalsify = async (data, leaves, queryClient, queryKey) => {
  const hash = (await apiHashData(data)).data.hash;
  if (!leaves.includes(hash)) {
    console.log("Data falsifier : ", data);
    queryClient.setQueryData(
      queryKey,
      (old) => {
        const newData = old.map((el) => {
          if (Number(el.id) === Number(data.id)) return { ...el, isFalsify: true };
          else return el;
        });
        
        return newData;
      }
    );
  }
};
