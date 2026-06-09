const API_BASE_URL = 'http://127.0.0.1:8000/api';
import { cacheService } from './cache';

// ─── Interfaces alignées sur le backend ──────────────────────────────────────

export interface Filiere {
  id: number;
  nom: string;
  code: string;
  options?: Option[];
}

export interface Option {
  id: number;
  nom: string;
  code: string;
  filiere_id?: number;
  filiere?: Filiere;
}

export interface Etudiant {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  niveau: string;
  statut: string;
  uidRfid?: string;
  qrCodeData?: string;
  filiere?: Filiere;
  options?: Option;
  centre?: { id: number; nom: string } | null;
  anneeAcademique?: { id: number; anneeAcademique: string } | null;
}

export interface Enseignant {
  id: number;
  nom: string;
  prenom: string;
  grade: string;
  email?: string;
  telephone?: string;
  specialite?: string;
  statut?: string;
  uidRfid?: string;
  qrCodeData?: string;
  cours?: { id: number; code: string; intitule: string }[];
}

export interface Centre {
  id: number;
  nom: string;
  nbSalles?: number;
}

export interface AnneeAcademique {
  id: number;
  anneeAcademique: string;
}

export interface Salle {
  id: number;
  nom: string;
  capacite: number;
  centre?: Centre | null;
}

export interface Inscription {
  id: number;
  etudiant: { id: number; matricule: string; nom: string; prenom: string } | null;
  option: { id: number; nom: string; code: string } | null;
  filiere: { id: number; nom: string; code: string } | null; // déduite de l'option
  centre: { id: number; nom: string } | null;
  annee: { id: number; anneeAcademique: string } | null;
}

export interface Cours {
  id: number;
  code: string;
  intitule: string;
  niveau: string;
  semestre: number;
  credits?: number;
  nbHeures?: number;
  enseignant?: Enseignant;
  // Nouveau modèle : un cours peut concerner plusieurs filières / options
  filieres?: Filiere[];
  options?: Option[];
  // Rétro-compatibilité : premier élément (ancien format)
  filiere?: Filiere;
  option?: Option;
}

export interface Seance {
  id: number;
  date: string;
  heureDebut: string;
  heureFin: string;
  type: string;
  statut: string;
  cours: Cours;
  salle?: Salle | null;
  option?: Option | null;
  coursParticipants?: Cours[];
}

export interface Presence {
  id: number;
  heureEntree: string;
  heureSortie?: string;
  modeEntree: string;
  modeSortie?: string;
  statut: string;
  sortieAnticipee: boolean;
  etudiant: Etudiant;
  seance: Seance;
}

// ─── Interfaces pour les données d'entrée ────────────────────────────────────

interface CreateEtudiantData {
  matricule: string;
  nom: string;
  prenom: string;
  niveau: string;
  statut?: string;
  filiere_id?: number;
  option_id?: number;
  centre_id?: number;
  annee_id?: number;
  uid_rfid?: string;
  qr_code_data?: string;
}

interface UpdateEtudiantData {
  matricule?: string;
  nom?: string;
  prenom?: string;
  niveau?: string;
  statut?: string;
  filiere_id?: number;
  option_id?: number;
  uid_rfid?: string;
  qr_code_data?: string;
}

interface CreateEnseignantData {
  nom: string;
  prenom: string;
  grade: string;
  uid_rfid?: string;
  qr_code_data?: string;
}

interface FiliereData {
  nom: string;
  code: string;
  options?: { nom: string; code: string }[];
}

interface OptionData {
  nom: string;
  code: string;
  filiere_id?: number;
}

interface SalleData {
  nom: string;
  capacite: number;
  centre_id?: number | null;
}

interface InscriptionData {
  etudiantId: number;
  anneeId: number;
  centreId: number;
  optionId: number;
}

interface CoursData {
  code: string;
  intitule: string;
  niveau: string;
  semestre: number;
  credits?: number;
  nbHeures?: number;
  enseignant_id?: number;
  // Nouveau modèle : plusieurs filières / options
  filiere_ids?: number[];
  option_ids?: number[];
  // Rétro-compatibilité
  filiere_id?: number;
  option_id?: number;
}

interface SeanceData {
  cours_id?: number;
  cours_ids?: number[];
  salle_id: number;
  date: string;
  heure_debut: string;
  heure_fin: string;
  type: string;
  statut?: string;
  option_id?: number | null;
}

interface PresenceData {
  etudiant_id: number;
  seance_id: number;
  heure_entree?: string;
  heure_sortie?: string;
  mode_entree: string;
  mode_sortie?: string;
  statut?: string;
  sortie_anticipee?: boolean;
}

// ─── Service API ──────────────────────────────────────────────────────────────

class ApiService {
  private getAuthHeaders(): Record<string, string> {
    const token = localStorage.getItem('auth_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
      const title   = error.error || '';
      const detail  = error.message || '';
      const msg = title && detail ? `${title} — ${detail}` : title || detail || `Erreur HTTP ${response.status}`;
      throw new Error(msg);
    }
    return response.json();
  }

  private handleFetchError(error: any): never {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('Impossible de se connecter au serveur. Vérifiez que Symfony est démarré sur http://127.0.0.1:8000');
    }
    throw error;
  }

  // ── Authentification ───────────────────────────────────────────────────────

  async login(email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await this.handleResponse<any>(response);
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data;
  }

  async getCurrentUser() {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  logout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
  }

  // ── Étudiants ──────────────────────────────────────────────────────────────

  async getEtudiants(filters?: {
    filiere_id?: number;
    option_id?: number;
    niveau?: string;
    search?: string;
  }): Promise<Etudiant[]> {
    try {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([k, v]) => {
          if (v !== undefined && v !== '') params.append(k, String(v));
        });
      }
      const response = await fetch(`${API_BASE_URL}/etudiants?${params}`, {
        headers: this.getAuthHeaders(),
      });
      return this.handleResponse<Etudiant[]>(response);
    } catch (error) {
      this.handleFetchError(error);
    }
  }

  async getEtudiant(id: number): Promise<Etudiant> {
    try {
      const response = await fetch(`${API_BASE_URL}/etudiants/${id}`, {
        headers: this.getAuthHeaders(),
      });
      return this.handleResponse<Etudiant>(response);
    } catch (error) {
      this.handleFetchError(error);
    }
  }

  async createEtudiant(data: CreateEtudiantData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/etudiants`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'Erreur lors de la création de l\'étudiant');
    }
    this.invalidateCache('etudiants_');
    return response.json();
  }

  async importEtudiants(
    filiereId: number,
    file: File,
    opts?: { niveau?: string; option_id?: number }
  ): Promise<{ imported: number; skipped: number; errors: string[]; message: string }> {
    const token = localStorage.getItem('auth_token');
    const form = new FormData();
    form.append('file', file);
    form.append('filiere_id', String(filiereId));
    if (opts?.niveau) form.append('niveau', opts.niveau);
    if (opts?.option_id) form.append('option_id', String(opts.option_id));
    // Pas de Content-Type manuel : le navigateur fixe la frontière multipart.
    const response = await fetch(`${API_BASE_URL}/etudiants/import`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || err.message || "Erreur lors de l'import des étudiants");
    }
    this.invalidateCache('etudiants_');
    return response.json();
  }

  async updateEtudiant(id: number, data: UpdateEtudiantData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/etudiants/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'Erreur lors de la mise à jour de l\'étudiant');
    }
    this.invalidateCache('etudiants_');
    return response.json();
  }

  async deleteEtudiant(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/etudiants/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  // ── Enseignants ────────────────────────────────────────────────────────────

  async getEnseignants(search?: string): Promise<Enseignant[]> {
    try {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      const response = await fetch(`${API_BASE_URL}/enseignants${qs}`, {
        headers: this.getAuthHeaders(),
      });
      return this.handleResponse<Enseignant[]>(response);
    } catch (error) {
      this.handleFetchError(error);
    }
  }

  async getEnseignant(id: number): Promise<Enseignant> {
    const response = await fetch(`${API_BASE_URL}/enseignants/${id}`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<Enseignant>(response);
  }

  async createEnseignant(data: CreateEnseignantData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/enseignants`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'Erreur lors de la création de l\'enseignant');
    }
    return response.json();
  }

  async updateEnseignant(id: number, data: Partial<CreateEnseignantData>): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/enseignants/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async deleteEnseignant(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/enseignants/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  // ── Filières ───────────────────────────────────────────────────────────────

  async getFilieres(): Promise<Filiere[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/filieres`, {
        headers: this.getAuthHeaders(),
      });
      return this.handleResponse<Filiere[]>(response);
    } catch (error) {
      this.handleFetchError(error);
    }
  }

  async getFiliere(id: number): Promise<Filiere> {
    const response = await fetch(`${API_BASE_URL}/filieres/${id}`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<Filiere>(response);
  }

  async createFiliere(data: FiliereData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/filieres`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'Erreur lors de la création de la filière');
    }
    return response.json();
  }

  async updateFiliere(id: number, data: Partial<FiliereData>): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/filieres/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async deleteFiliere(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/filieres/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Erreur lors de la suppression de la filière');
    }
    return response.json();
  }

  // ── Options ────────────────────────────────────────────────────────────────

  async getOptions(): Promise<Option[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/options`, {
        headers: this.getAuthHeaders(),
      });
      return this.handleResponse<Option[]>(response);
    } catch (error) {
      this.handleFetchError(error);
    }
  }

  async createOption(data: OptionData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/options`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'Erreur lors de la création de l\'option');
    }
    return response.json();
  }

  async updateOption(id: number, data: Partial<OptionData>): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/options/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async deleteOption(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/options/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  // ── Salles ─────────────────────────────────────────────────────────────────

  async getSalles(): Promise<Salle[]> {
    const response = await fetch(`${API_BASE_URL}/salles`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<Salle[]>(response);
  }

  async getSalle(id: number): Promise<Salle> {
    const response = await fetch(`${API_BASE_URL}/salles/${id}`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<Salle>(response);
  }

  async createSalle(data: SalleData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/salles`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'Erreur lors de la création de la salle');
    }
    return response.json();
  }

  async updateSalle(id: number, data: Partial<SalleData>): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/salles/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async deleteSalle(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/salles/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  // ── Centres ────────────────────────────────────────────────────────────────

  async getCentres(): Promise<Centre[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/centres`, {
        headers: this.getAuthHeaders(),
      });
      return this.handleResponse<Centre[]>(response);
    } catch (error) {
      this.handleFetchError(error);
    }
  }

  async createCentre(data: { nom: string }): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/centres`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async updateCentre(id: number, data: { nom: string }): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/centres/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async deleteCentre(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/centres/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  // ── Années académiques ───────────────────────────────────────────────────────

  async getAnneesAcademiques(): Promise<AnneeAcademique[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/annees-academiques`, {
        headers: this.getAuthHeaders(),
      });
      return this.handleResponse<AnneeAcademique[]>(response);
    } catch (error) {
      this.handleFetchError(error);
    }
  }

  async createAnneeAcademique(data: { anneeAcademique: string }): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/annees-academiques`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async updateAnneeAcademique(id: number, data: { anneeAcademique: string }): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/annees-academiques/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async deleteAnneeAcademique(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/annees-academiques/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  // ── Inscriptions ─────────────────────────────────────────────────────────────

  async getInscriptions(): Promise<Inscription[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/inscriptions`, {
        headers: this.getAuthHeaders(),
      });
      return this.handleResponse<Inscription[]>(response);
    } catch (error) {
      this.handleFetchError(error);
    }
  }

  async createInscription(data: InscriptionData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/inscriptions`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async deleteInscription(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/inscriptions/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  // ── Cours ──────────────────────────────────────────────────────────────────

  async getCours(params?: {
    filiere_id?: number;
    option_id?: number;
    niveau?: string;
    semestre?: number;
    search?: string;
  }): Promise<Cours[]> {
    try {
      const qs = params ? new URLSearchParams(
        Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]))
      ).toString() : '';
      const response = await fetch(`${API_BASE_URL}/cours?${qs}`, {
        headers: this.getAuthHeaders(),
      });
      return this.handleResponse<Cours[]>(response);
    } catch (error) {
      this.handleFetchError(error);
    }
  }

  async getCour(id: number): Promise<Cours> {
    const response = await fetch(`${API_BASE_URL}/cours/${id}`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<Cours>(response);
  }

  async createCours(data: CoursData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/cours`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'Erreur lors de la création du cours');
    }
    return response.json();
  }

  async updateCours(id: number, data: Partial<CoursData>): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/cours/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async deleteCours(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/cours/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  // ── Séances ────────────────────────────────────────────────────────────────

  async getSeances(params?: {
    filiere_id?: number;
    option_id?: number;
    niveau?: string;
    date?: string;
    cours_id?: number;
  }): Promise<Seance[]> {
    const qs = params ? new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]))
    ).toString() : '';
    const response = await fetch(`${API_BASE_URL}/seances?${qs}`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<Seance[]>(response);
  }

  async getSeance(id: number): Promise<Seance> {
    const response = await fetch(`${API_BASE_URL}/seances/${id}`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<Seance>(response);
  }

  async getSeancesByDate(date: string): Promise<Seance[]> {
    return this.getSeances({ date });
  }

  async createSeance(data: SeanceData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/seances`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'Erreur lors de la création de la séance');
    }
    return response.json();
  }

  async updateSeance(id: number, data: Partial<SeanceData>): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/seances/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async deleteSeance(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/seances/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  // ── Présences ──────────────────────────────────────────────────────────────

  async getPresences(params?: {
    filiere_id?: number;
    option_id?: number;
    niveau?: string;
    cours_id?: number;
    seance_id?: number;
    statut?: string;
    date?: string;
  }): Promise<Presence[]> {
    const qs = params ? new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]))
    ).toString() : '';
    const response = await fetch(`${API_BASE_URL}/presences?${qs}`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<Presence[]>(response);
  }

  async getPresence(id: number): Promise<Presence> {
    const response = await fetch(`${API_BASE_URL}/presences/${id}`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<Presence>(response);
  }

  async createPresence(data: PresenceData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/presences`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || err.message || 'Erreur lors de l\'enregistrement de la présence');
    }
    return response.json();
  }

  async updatePresence(id: number, data: Partial<PresenceData>): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/presences/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return this.handleResponse<any>(response);
  }

  async deletePresence(id: number): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/presences/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  // ── Dashboard ──────────────────────────────────────────────────────────────

  async getDashboardStats(force = false) {
    const cacheKey = 'dashboard_stats';
    // En rechargement manuel (force), on invalide le cache pour ne pas bloquer l'actualisation.
    if (force) {
      cacheService.invalidate(cacheKey);
    } else {
      const cached = cacheService.get(cacheKey);
      if (cached) return cached;
    }

    const response = await fetch(`${API_BASE_URL}/dashboard`, {
      headers: this.getAuthHeaders(),
    });
    const data = await this.handleResponse<any>(response);
    cacheService.set(cacheKey, data, 30 * 1000);
    return data;
  }

  async getRecentActivities() {
    const response = await fetch(`${API_BASE_URL}/recent-activities`, {
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) return [];
    return response.json();
  }

  async generateReport(params: {
    type: string;
    startDate: string;
    endDate: string;
    filiere?: string;
    niveau?: string;
    format?: string;
  }) {
    const cleanParams: Record<string, string> = { type: params.type, startDate: params.startDate, endDate: params.endDate };
    if (params.filiere) cleanParams.filiere = params.filiere;
    if (params.niveau)  cleanParams.niveau  = params.niveau;
    if (params.format)  cleanParams.format  = params.format;
    const qs = new URLSearchParams(cleanParams).toString();
    const response = await fetch(`${API_BASE_URL}/reports/generate?${qs}`, {
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Erreur lors de la génération du rapport');
    }
    const blob = await response.blob();
    const downloadUrl = URL.createObjectURL(blob);
    const ext = params.format === 'excel' ? 'xlsx' : params.format === 'pdf' ? 'pdf' : 'csv';
    const filename = `rapport-${params.type}-${new Date().toISOString().split('T')[0]}.${ext}`;
    return { downloadUrl, filename };
  }

  async getRecentReports() {
    const response = await fetch(`${API_BASE_URL}/reports/recent`, {
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) return [];
    return response.json();
  }

  async getReportStats() {
    const response = await fetch(`${API_BASE_URL}/reports/stats`, {
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) return { totalPresences: 0, tauxPresence: 0, totalRapports: 0 };
    return response.json();
  }

  async getReportData(params: Record<string, string | number | undefined>): Promise<any> {
    const qs = new URLSearchParams(
      Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])
      )
    ).toString();
    const response = await fetch(`${API_BASE_URL}/reports/data?${qs}`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse<any>(response);
  }

  async searchReportActors(q: string, type = 'all'): Promise<{ id: number; type: string; label: string; sub: string }[]> {
    const qs = new URLSearchParams({ q, type }).toString();
    const response = await fetch(`${API_BASE_URL}/reports/search-actors?${qs}`, {
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) return [];
    return response.json();
  }

  async rfidScan(uid: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/rfid/scan`, {
      method: 'POST',
      headers: { ...this.getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid }),
    });
    return response.json();
  }

  // ── Utilitaires ────────────────────────────────────────────────────────────

  private invalidateCache(prefix: string): void {
    const keys = cacheService.keys().filter((k: string) => k.startsWith(prefix));
    keys.forEach((k: string) => cacheService.invalidate(k));
  }

  clearCache(): void {
    cacheService.clear();
  }
}

export const apiService = new ApiService();
export default apiService;
