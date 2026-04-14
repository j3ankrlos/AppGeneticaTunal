import math

class GeneticEngine:
    """
    Dedicated genetic calculation engine based on the Numerator Relationship Matrix (A)
    and the Tabular Method (Quaas, 1976 / Meuwissen & Luo, 1992).
    """

    def __init__(self):
        self._kinship_cache = {}
        self._pedigree = {}  # {id: (sire_id, dam_id)}
        self._a_matrix_diagonals = {} # {id: a_ii}
        self._ranks = {} # {id: order_in_pedigree}

    def load_pedigree(self, animals_data):
        """
        Loads pedigree data. 
        animals_data should be a list of dicts: [{'id': 1, 'sire': None, 'dam': None}, ...]
        Assumes animals are sorted chronologically (parents before offspring).
        """
        self._pedigree = {a['id']: (a['sire'], a['dam']) for a in animals_data}
        self._ranks = {a['id']: i for i, a in enumerate(animals_data)}
        self._a_matrix_diagonals = {a['id']: 0.0 for a in animals_data}
        self._kinship_cache = {}

    def get_relationship(self, id1, id2):
        """
        Calculates the additive genetic relationship (aij) using the Recursive Tabular Method.
        aij = 0.5 * (ai,sj + ai,dj) where sj and dj are parents of j.
        """
        if not id1 or not id2:
            return 0.0

        # Optimization: Sorted rank-based expansion (Essential for correctness)
        # Always expand the animal with the higher rank (younger).
        r1 = self._ranks.get(id1, -1)
        r2 = self._ranks.get(id2, -1)

        if r1 > r2:
            id1, id2 = id2, id1
            r1, r2 = r2, r1

        if (id1, id2) in self._kinship_cache:
            return self._kinship_cache[(id1, id2)]

        if id1 == id2:
            sire, dam = self._pedigree.get(id1, (None, None))
            # aii = 1 + 0.5 * a_sd
            val = 1.0 + 0.5 * self.get_relationship(sire, dam)
            self._kinship_cache[(id1, id2)] = val
            return val

        # i != j. Assume j is the younger one (id2)
        # Expansion: aij = 0.5 * (ai,sj + ai,dj)
        sire_j, dam_j = self._pedigree.get(id2, (None, None))
        
        val_s = self.get_relationship(id1, sire_j) if sire_j else 0.0
        val_d = self.get_relationship(id1, dam_j) if dam_j else 0.0
        
        result = 0.5 * (val_s + val_d)
        self._kinship_cache[(id1, id2)] = result
        return result

    def calculate_all_inbreeding(self):
        """
        Calculates inbreeding coefficients (Fi) for all loaded animals.
        Fi = aii - 1
        Returns a dict: {id: Fi}
        """
        results = {}
        for animal_id in self._pedigree:
            aii = self.get_relationship(animal_id, animal_id)
            self._a_matrix_diagonals[animal_id] = aii
            results[animal_id] = aii - 1.0
        return results

    def calculate_breed_composition(self, animals_primary_breeds):
        """
        Calculates breed composition recursively.
        animals_primary_breeds: {id: "BreedName"}
        Returns a dict: {id: {"BreedA": 0.5, "BreedB": 0.5}}
        """
        composition_cache = {}

        def get_comp(aid):
            if aid in composition_cache:
                return composition_cache[aid]
            
            sire, dam = self._pedigree.get(aid, (None, None))
            primary_breed = animals_primary_breeds.get(aid, "Desconocido")
            
            if not sire and not dam:
                comp = {primary_breed: 1.0}
            else:
                comp_s = get_comp(sire) if sire else {primary_breed: 1.0}
                comp_d = get_comp(dam) if dam else {primary_breed: 1.0}
                
                # Combine 50/50
                comp = {}
                for b, p in comp_s.items():
                    comp[b] = comp.get(b, 0) + p * 0.5
                for b, p in comp_d.items():
                    comp[b] = comp.get(b, 0) + p * 0.5
            
            composition_cache[aid] = comp
            return comp

        results = {}
        for aid in self._pedigree:
            results[aid] = get_comp(aid)
        return results

    def calculate_provider_composition(self, animals_initial_providers):
        """
        Calculates provider (brand) composition recursively by pedigree.
        animals_initial_providers: {id: "ProviderName" or None}
        - Founders WITH a provider: 100% of that provider.
        - Founders WITHOUT a provider: 100% "Desconocido".
        - Animals with parents: inherit 50/50 from each parent's composition.
          If one parent is missing, inherit 100% from the known parent (no Desconocido injection).
        Returns: {id: {"ProviderA": 0.5, "ProviderB": 0.5}}
        """
        composition_cache = {}

        def get_comp(aid):
            if aid in composition_cache:
                return composition_cache[aid]
            
            sire, dam = self._pedigree.get(aid, (None, None))
            initial_provider = animals_initial_providers.get(aid)
            
            sire_in_ped = sire and sire in self._pedigree
            dam_in_ped = dam and dam in self._pedigree

            if not sire_in_ped and not dam_in_ped:
                # TRUE FOUNDER: no known parents in pedigree
                provider = initial_provider if initial_provider else "Desconocido"
                comp = {provider: 1.0}
            else:
                comp_s = get_comp(sire) if sire_in_ped else None
                comp_d = get_comp(dam) if dam_in_ped else None

                if comp_s is not None and comp_d is not None:
                    # Both parents known: true 50/50 blend
                    comp = {}
                    for b, p in comp_s.items():
                        comp[b] = comp.get(b, 0.0) + p * 0.5
                    for b, p in comp_d.items():
                        comp[b] = comp.get(b, 0.0) + p * 0.5
                elif comp_s is not None:
                    # Only sire known: inherit 100% from sire (no Desconocido)
                    comp = dict(comp_s)
                else:
                    # Only dam known: inherit 100% from dam (no Desconocido)
                    comp = dict(comp_d)

                # If this animal has an explicit provider set AND is not a founder (has parents),
                # it must be an imported animal registered mid-pedigree.
                # In that case, override with its declared provider.
                if initial_provider:
                    comp = {initial_provider: 1.0}

            composition_cache[aid] = comp
            return comp

        results = {}
        for aid in self._pedigree:
            results[aid] = get_comp(aid)
        return results

    def quaas_algorithm(self, animals_list):
        """
        Implementation of Quaas (1976) algorithm to compute diagonals of A.
        animals_list: list of ids sorted chronologically.
        """
        n = len(animals_list)
        u = {aid: 0.0 for aid in animals_list}
        ped = self._pedigree # assumes load_pedigree was called
        
        for i_idx, i_id in enumerate(animals_list):
            s, d = ped.get(i_id, (None, None))
            
            # XX = 1 - 0.25*us - 0.25*ud
            # This logic assumes base animals have u=0? No, pseudo-code says:
            # If s=0 and d=0, XX=1.
            # If s!=0 and d=0, XX = 1 - 0.25*u(s)
            
            xx = 1.0
            if s and d:
                xx = 1.0 - 0.25 * u[s] - 0.25 * u[d]
            elif s:
                xx = 1.0 - 0.25 * u[s]
            elif d:
                xx = 1.0 - 0.25 * u[d]
                
            v_i = math.sqrt(xx)
            u[i_id] += xx
            
            # This stores the column of L in v for J > I
            v = {aid: 0.0 for aid in animals_list[i_idx:]}
            v[i_id] = v_i
            
            for j_idx in range(i_idx + 1, n):
                j_id = animals_list[j_idx]
                sj, dj = ped.get(j_id, (None, None))
                
                # Logic for V(J) based on parents' V values in the current column i
                # sj and dj might be < I (not in current V range) or >= I
                
                val_s = v.get(sj, 0.0) if sj else 0.0
                val_d = v.get(dj, 0.0) if dj else 0.0
                
                v_j = 0.5 * (val_s + val_d)
                v[j_id] = v_j
                u[j_id] += v_j * v_j
                
        return {aid: u[aid] - 1.0 for aid in animals_list}

    def get_a_matrix(self, animals_list):
        """
        Constructs the full Numerator Relationship Matrix (A).
        Only recommended for small populations (like the example).
        """
        n = len(animals_list)
        matrix = [[0.0 for _ in range(n)] for _ in range(n)]
        
        for i in range(n):
            for j in range(n):
                matrix[i][j] = self.get_relationship(animals_list[i], animals_list[j])
        
        return matrix

    def get_a_inverse(self, animals_list):
        """
        Constructs the Inverse of the Relationship Matrix (A^-1) directly
        using Henderson's rules (considering inbreeding).
        aiii = (I-P')D^-1(I-P)
        """
        n = len(animals_list)
        # Map IDs to indices for the matrix
        id_to_idx = {aid: i for i, aid in enumerate(animals_list)}
        a_inv = [[0.0 for _ in range(n)] for _ in range(n)]
        
        # We need inbreeding coefficients for D matrix
        f_coeffs = self.calculate_all_inbreeding()
        
        for i_id in animals_list:
            i = id_to_idx[i_id]
            s_id, d_id = self._pedigree.get(i_id, (None, None))
            
            # di = 1 - 0.25*as - 0.25*ad (where as = 1+Fs, ad = 1+Fd)
            # Simplified: di = 0.5 * (1 - 0.5*(Fs + Fd)) if both known
            
            fs = f_coeffs.get(s_id, 0.0) if s_id else 0.0
            fd = f_coeffs.get(d_id, 0.0) if d_id else 0.0
            
            if s_id and d_id:
                alpha = 0.5 * (1.0 - 0.5 * (fs + fd))
            elif s_id or d_id:
                f_parent = fs if s_id else fd
                alpha = 0.75 - 0.25 * f_parent
            else:
                alpha = 1.0
                
            val = 1.0 / alpha
            
            # Henderson's rules for adding to A^-1
            # 1. Animal i,i
            a_inv[i][i] += val
            
            if s_id:
                s = id_to_idx[s_id]
                # 2. Parent s, animal i
                a_inv[s][i] -= 0.5 * val
                a_inv[i][s] -= 0.5 * val
                # 3. Parent s, parent s
                a_inv[s][s] += 0.25 * val
                
            if d_id:
                d = id_to_idx[d_id]
                # 4. Parent d, animal i
                a_inv[d][i] -= 0.5 * val
                a_inv[i][d] -= 0.5 * val
                # 5. Parent d, parent d
                a_inv[d][d] += 0.25 * val
                
            if s_id and d_id:
                s = id_to_idx[s_id]
                d = id_to_idx[d_id]
                # 6. Parents s, d
                a_inv[s][d] += 0.25 * val
                a_inv[d][s] += 0.25 * val
                
        return a_inv

def print_matrix(name, matrix):
    print(f"\nMatrix {name}:")
    for row in matrix:
        print("  ".join([f"{val:6.3f}" for val in row]))

def run_hereford_example():
    """
    Test with the example provided in the request.
    """
    example_data = [
        {'id': 1, 'sire': None, 'dam': None},
        {'id': 2, 'sire': None, 'dam': None},
        {'id': 3, 'sire': None, 'dam': None},
        {'id': 4, 'sire': None, 'dam': None},
        {'id': 5, 'sire': None, 'dam': None},
        {'id': 6, 'sire': 1, 'dam': 2},
        {'id': 7, 'sire': 3, 'dam': 4},
        {'id': 8, 'sire': 5, 'dam': 4},
        {'id': 9, 'sire': 6, 'dam': 7},
        {'id': 10, 'sire': 8, 'dam': 7},
    ]
    
    ids = [a['id'] for a in example_data]
    engine = GeneticEngine()
    engine.load_pedigree(example_data)
    
    print("=== Análisis de Consanguinidad (Hereford Example) ===")
    results_recursive = engine.calculate_all_inbreeding()
    for aid, f in results_recursive.items():
        print(f"Animal {aid}: F = {f:.4f}")
        
    a_matrix = engine.get_a_matrix(ids)
    print_matrix("A (Relación Genética Aditiva)", a_matrix)
    
    a_inv = engine.get_a_inverse(ids)
    print_matrix("A^-1 (Inversa de A)", a_inv)

if __name__ == "__main__":
    run_hereford_example()
