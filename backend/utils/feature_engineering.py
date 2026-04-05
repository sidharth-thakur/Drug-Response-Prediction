import numpy as np
from rdkit import Chem
from rdkit.Chem import AllChem, Descriptors, Lipinski


def morgan_fingerprint(smiles: str, radius: int = 2, n_bits: int = 2048) -> np.ndarray:
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        raise ValueError(f"Invalid SMILES string: {smiles}")
    fp = AllChem.GetMorganFingerprintAsBitVect(mol, radius, nBits=n_bits)
    return np.array(fp)


def physicochemical_features(smiles: str) -> np.ndarray:
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        raise ValueError(f"Invalid SMILES string: {smiles}")
    features = np.array([
        Descriptors.MolWt(mol),
        Descriptors.MolLogP(mol),
        Lipinski.NumHDonors(mol),
        Lipinski.NumHAcceptors(mol),
        Descriptors.TPSA(mol),
        Descriptors.NumRotatableBonds(mol),
        float(Lipinski.HeavyAtomCount(mol)),
        float(Descriptors.RingCount(mol)),
        Descriptors.NumAromaticRings(mol),
        Descriptors.FractionCSP3(mol),
    ])
    return features


def extract_drug_features(smiles: str) -> np.ndarray:
    fp = morgan_fingerprint(smiles)
    phys = physicochemical_features(smiles)
    return np.concatenate([fp, phys])


def encode_patient_features(patient: dict) -> np.ndarray:
    cyp_map = {"normal": 0, "poor": 1, "ultra_rapid": 2}
    return np.array([
        float(patient["age"]),
        float(patient["weight"]),
        float(patient["gfr"]),
        float(patient["ast"]),
        float(patient["alt"]),
        float(cyp_map.get(patient["cyp2d6_variant"], 0)),
        float(cyp_map.get(patient["cyp3a4_variant"], 0)),
        float(len(patient.get("comorbidities", []))),
    ])


def get_total_features(n_fp_bits: int = 2048) -> int:
    # Morgan FP + 10 physicochemical + 8 patient features
    return n_fp_bits + 10 + 8
