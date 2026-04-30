const API_BASE_URL = 'http://127.0.0.1:8000/api';
import { cacheService } from './cache';
import { logger } from './logger';

// Interfaces pour les types
interface EtudiantFilters {
  filiere?: string;
  option?: string;
  niveau?: string;
  statut?: string;
  search?: string;
}

interface CreateEtudiantData {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  matricule: string;
  filiere_id?: number;
  option_id?: number;
  niveau: string;
  statut: string;
}

interface UpdateEtudiantData {
  nom?: string;
  prenom?: string;
  email?: string;
  telephone?: string;
  matricule?: string;
  filiere_id?: number;
  option_id?: number;
  niveau?: string;
  statut?: string;
}

interface EnseignantData {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  grade: string;
  specialite?: string;
  statut: string;
}

interface FiliereData {
  nom: string;
  code: string;
  description?: string;
}

interface OptionData {
  nom: string;
  code: string;
  filiere_id: number;
  description?: string;
}

interface SalleData {
  nom: string;
  code: string;
  capacite: number;
  type: string;
  equipements?: string[];
}

interface CoursData {
  intitule: string;
  code: string;
  description?: string;
  credits: number;
  volume_horaire: number;
  enseignant_id?: number;
  filiere_id?: number;
  option_id?: number;
  niveau?: string;
}

interface SeanceData {
  cours_id: number;
  salle_id: number;
  date: string;
  heure_debut: string;
  heure_fin: string;
  type: string;
  description?: string;
}

class ApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('auth_token');
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  // Authentification
  async login(email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Erreur de connexion');
    }

    const data = await response.json();
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));

    return data;
  }

  async getCurrentUser() {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Non authentifié');
    }

    return response.json();
  }

  logout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
  }

  // Étudiants
  async getEtudiants(filters?: EtudiantFilters) {
    try {
      const cacheKey = `etudiants_${JSON.stringify(filters || {})}`;

      // Vérifier le cache d'abord
      const cachedData = cacheService.get(cacheKey);
      if (cachedData) {
        return cachedData;
      }

      let queryString = '';
      if (filters) {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== '') {
            params.append(key, String(value));
          }
        });
        queryString = params.toString();
      }

      const response = await fetch(`${API_BASE_URL}/etudiants?${queryString}`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status} - ${response.statusText}`);
      }

      const data = await response.json();
      // Cache désactivé pour chargement instantané
      // cacheService.set(cacheKey, data, 2 * 60 * 1000);
      return data;
    } catch (error: any) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Impossible de se connecter au serveur backend. Vérifiez que le serveur est démarré sur http://127.0.0.1:8000');
      }
      throw error;
    }
  }

  async checkEtudiantUniqueness(nom: string, prenom: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/etudiants/check-unique?nom=${encodeURIComponent(nom)}&prenom=${encodeURIComponent(prenom)}`, {
        headers: this.getAuthHeaders(),
      });
      if (!response.ok) {
        throw new Error('Erreur lors de la vérification d\'unicité');
      }
      const result = await response.json();
      return result.isUnique;
    } catch (error: any) {
      console.error('Erreur lors de la vérification d\'unicité:', error);
      return false;
    }
  }

  async createEtudiant(data: CreateEtudiantData) {
    // Vérifier l'unicité avant la création
    const isUnique = await this.checkEtudiantUniqueness(data.nom, data.prenom);
    if (!isUnique) {
      throw new Error('Un étudiant avec le même nom et prénom existe déjà');
    }

    const response = await fetch(`${API_BASE_URL}/etudiants`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (errorData.message && errorData.message.includes('existe déjà')) {
        throw new Error('Un étudiant avec le même nom et prénom existe déjà');
      }
      throw new Error('Erreur lors de la création de l\'étudiant');
    }

    // Invalider le cache des étudiants
    const keys = cacheService.keys().filter(key => key.startsWith('etudiants_'));
    keys.forEach(key => cacheService.invalidate(key));
    return response.json();
  }

  async updateEtudiant(id: number, data: UpdateEtudiantData) {
    const response = await fetch(`${API_BASE_URL}/etudiants/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la mise à jour de l\'étudiant');
    }

    // Invalider le cache des étudiants
    const keys = cacheService.keys().filter(key => key.startsWith('etudiants_'));
    keys.forEach(key => cacheService.invalidate(key));
    return response.json();
  }

  async deleteEtudiant(id: number) {
    const response = await fetch(`${API_BASE_URL}/etudiants/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression de l\'étudiant');
    }

    return response.json();
  }

  // Enseignants
  async getEnseignants(search?: string) {
    try {
      const queryString = search ? `?search=${encodeURIComponent(search)}` : '';
      const response = await fetch(`${API_BASE_URL}/enseignants${queryString}`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status} - ${response.statusText}`);
      }

      return response.json();
    } catch (error: any) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Impossible de se connecter au serveur backend. Vérifiez que le serveur est démarré sur http://127.0.0.1:8000');
      }
      throw error;
    }
  }

  async checkEnseignantUniqueness(nom: string, prenom: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/enseignants/check-unique?nom=${encodeURIComponent(nom)}&prenom=${encodeURIComponent(prenom)}`, {
        headers: this.getAuthHeaders(),
      });
      if (!response.ok) {
        throw new Error('Erreur lors de la vérification d\'unicité');
      }
      const result = await response.json();
      return result.isUnique;
    } catch (error: any) {
      console.error('Erreur lors de la vérification d\'unicité:', error);
      return false;
    }
  }

  async createEnseignant(data: EnseignantData) {
    // Vérifier l'unicité avant la création
    const isUnique = await this.checkEnseignantUniqueness(data.nom, data.prenom);
    if (!isUnique) {
      throw new Error('Un enseignant avec le même nom et prénom existe déjà');
    }

    const response = await fetch(`${API_BASE_URL}/enseignants`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (errorData.message && errorData.message.includes('existe déjà')) {
        throw new Error('Un enseignant avec le même nom et prénom existe déjà');
      }
      throw new Error('Erreur lors de la création de l\'enseignant');
    }

    return response.json();
  }

  async updateEnseignant(id: number, data: Partial<EnseignantData>) {
    const response = await fetch(`${API_BASE_URL}/enseignants/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la mise à jour de l\'enseignant');
    }

    return response.json();
  }

  async deleteEnseignant(id: number) {
    const response = await fetch(`${API_BASE_URL}/enseignants/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression de l\'enseignant');
    }

    return response.json();
  }

  // Filières
  async getFilieres() {
    try {
      const response = await fetch(`${API_BASE_URL}/filieres`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status} - ${response.statusText}`);
      }

      return response.json();
    } catch (error: any) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Impossible de se connecter au serveur backend. Vérifiez que le serveur est démarré sur http://127.0.0.1:8000');
      }
      throw error;
    }
  }

  async createFiliere(data: FiliereData) {
    const response = await fetch(`${API_BASE_URL}/filieres`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la création de la filière');
    }

    return response.json();
  }

  async updateFiliere(id: number, data: Partial<FiliereData>) {
    const response = await fetch(`${API_BASE_URL}/filieres/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la mise à jour de la filière');
    }

    return response.json();
  }

  async deleteFiliere(id: number) {
    const response = await fetch(`${API_BASE_URL}/filieres/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression de la filière');
    }

    return response.json();
  }

  // Options
  async getOptions(filiereId?: number) {
    try {
      const queryString = filiereId ? `?filiere_id=${filiereId}` : '';
      const response = await fetch(`${API_BASE_URL}/options${queryString}`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status} - ${response.statusText}`);
      }

      return response.json();
    } catch (error: any) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Impossible de se connecter au serveur backend. Vérifiez que le serveur est démarré sur http://127.0.0.1:8000');
      }
      throw error;
    }
  }

  async createOption(data: OptionData) {
    const response = await fetch(`${API_BASE_URL}/options`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la création de l\'option');
    }

    return response.json();
  }

  async deleteOption(id: number) {
    const response = await fetch(`${API_BASE_URL}/options/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression de l\'option');
    }

    return response.json();
  }

  // Salles
  async checkSalleUniqueness(nom: string, code: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/salles/check-unique?nom=${encodeURIComponent(nom)}&code=${encodeURIComponent(code)}`, {
        headers: this.getAuthHeaders(),
      });
      if (!response.ok) {
        throw new Error('Erreur lors de la vérification d\'unicité');
      }
      const result = await response.json();
      return result.isUnique;
    } catch (error: any) {
      console.error('Erreur lors de la vérification d\'unicité:', error);
      return false;
    }
  }

  async getSalles() {
    const response = await fetch(`${API_BASE_URL}/salles`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des salles');
    }

    return response.json();
  }

  async createSalle(data: SalleData) {
    // Vérifier l'unicité avant la création
    const isUnique = await this.checkSalleUniqueness(data.nom, data.code);
    if (!isUnique) {
      throw new Error('Une salle avec le même nom ou code existe déjà');
    }

    const response = await fetch(`${API_BASE_URL}/salles`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (errorData.message && errorData.message.includes('existe déjà')) {
        throw new Error('Une salle avec le même nom ou code existe déjà');
      }
      throw new Error('Erreur lors de la création de la salle');
    }

    return response.json();
  }

  async updateSalle(id: number, data: Partial<SalleData>) {
    const response = await fetch(`${API_BASE_URL}/salles/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la mise à jour de la salle');
    }

    return response.json();
  }

  async deleteSalle(id: number) {
    const response = await fetch(`${API_BASE_URL}/salles/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression de la salle');
    }

    return response.json();
  }

  // Filieres
  async checkFiliereUniqueness(nom: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/filieres/check-unique?nom=${encodeURIComponent(nom)}`, {
        headers: this.getAuthHeaders(),
      });
      if (!response.ok) {
        throw new Error('Erreur lors de la vérification d\'unicité');
      }
      const result = await response.json();
      return result.isUnique;
    } catch (error: any) {
      console.error('Erreur lors de la vérification d\'unicité:', error);
      return false;
    }
  }

  // Cours
  async checkCoursUniqueness(intitule: string, code: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/cours/check-unique?intitule=${encodeURIComponent(intitule)}&code=${encodeURIComponent(code)}`, {
        headers: this.getAuthHeaders(),
      });
      if (!response.ok) {
        throw new Error('Erreur lors de la vérification d\'unicité');
      }
      const result = await response.json();
      return result.isUnique;
    } catch (error: any) {
      console.error('Erreur lors de la vérification d\'unicité:', error);
      return false;
    }
  }

  async getCours(params?: {
    filiere_id?: number;
    option_id?: number;
    niveau?: string;
    search?: string;
  }) {
    try {
      const queryString = new URLSearchParams(params as any).toString();
      const response = await fetch(`${API_BASE_URL}/cours?${queryString}`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status} - ${response.statusText}`);
      }

      return response.json();
    } catch (error: any) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Impossible de se connecter au serveur backend. Vérifiez que le serveur est démarré sur http://127.0.0.1:8000');
      }
      throw error;
    }
  }

  async createCours(data: CoursData) {
    const response = await fetch(`${API_BASE_URL}/cours`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la création du cours');
    }

    return response.json();
  }

  async updateCours(id: number, data: Partial<CoursData>) {
    const response = await fetch(`${API_BASE_URL}/cours/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la mise à jour du cours');
    }

    return response.json();
  }

  async deleteCours(id: number) {
    const response = await fetch(`${API_BASE_URL}/cours/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression du cours');
    }

    return response.json();
  }

  // Séances
  async getSeances(params?: {
    filiere_id?: number;
    option_id?: number;
    niveau?: string;
    date?: string;
  }) {
    const queryString = new URLSearchParams(params as any).toString();
    const response = await fetch(`${API_BASE_URL}/seances?${queryString}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des séances');
    }

    return response.json();
  }

  async getSeancesByDate(date: string) {
    const response = await fetch(`${API_BASE_URL}/seances?date=${encodeURIComponent(date)}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des séances du jour');
    }

    return response.json();
  }

  async createSeance(data: SeanceData) {
    const response = await fetch(`${API_BASE_URL}/seances`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la création de la séance');
    }

    return response.json();
  }

  async updateSeance(id: number, data: Partial<SeanceData>) {
    const response = await fetch(`${API_BASE_URL}/seances/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la mise à jour de la séance');
    }

    return response.json();
  }

  async deleteSeance(id: number) {
    const response = await fetch(`${API_BASE_URL}/seances/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression de la séance');
    }

    return response.json();
  }

  // Présences
  async getPresences(params?: {
    filiere_id?: number;
    option_id?: number;
    niveau?: string;
    cours_id?: number;
    statut?: string;
    date?: string;
  }) {
    const queryString = new URLSearchParams(params as any).toString();
    const response = await fetch(`${API_BASE_URL}/presences?${queryString}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des présences');
    }

    return response.json();
  }

  async deletePresence(id: number) {
    const response = await fetch(`${API_BASE_URL}/presences/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression de la présence');
    }

    return response.json();
  }

  async getEtudiant(id: number) {
    try {
      // Essayer d'abord avec l'endpoint spécifique
      const response = await fetch(`${API_BASE_URL}/etudiants/${id}`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        console.warn(`Échec endpoint spécifique (${response.status}), utilisation de la liste des étudiants`);

        // Solution temporaire : utiliser la liste des étudiants et trouver par ID
        try {
          const studentsList = await this.getEtudiants();
          const student = studentsList.find((s: any) => s.id === id);

          if (!student) {
            throw new Error(`Étudiant avec ID ${id} non trouvé dans la liste`);
          }

          console.log(`Étudiant trouvé via la liste: ${student.prenom} ${student.nom}`);
          return student;
        } catch (listError) {
          console.error('Erreur lors de la récupération de la liste:', listError);
          throw new Error('Impossible de récupérer les détails de l\'étudiant');
        }
      }

      return response.json();
    } catch (error) {
      console.error('Erreur getEtudiant:', error);
      throw new Error('Impossible de récupérer les détails de l\'étudiant');
    }
  }

  // Dashboard
  async getDashboardStats() {
    const cacheKey = 'dashboard_stats';

    // Vérifier le cache d'abord (cache plus court pour les stats)
    const cachedData = cacheService.get(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    const response = await fetch(`${API_BASE_URL}/dashboard`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des statistiques');
    }

    const data = await response.json();
    // Mettre en cache pour 30 secondes (stats changent fréquemment)
    cacheService.set(cacheKey, data, 30 * 1000);
    return data;
  }

  async getRecentActivities() {
    const response = await fetch(`${API_BASE_URL}/recent-activities`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des activités récentes');
    }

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
    const queryString = new URLSearchParams(params as any).toString();
    const response = await fetch(`${API_BASE_URL}/reports/generate?${queryString}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la génération du rapport');
    }

    return response.json();
  }

  async getRecentReports() {
    const response = await fetch(`${API_BASE_URL}/reports/recent`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des rapports récents');
    }

    return response.json();
  }

  async getReportStats() {
    const response = await fetch(`${API_BASE_URL}/reports/stats`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des statistiques des rapports');
    }

    return response.json();
  }

  // Méthodes d'invalidation du cache
  private invalidateEtudiantsCache(): void {
    const keys = cacheService.keys().filter(key => key.startsWith('etudiants_'));
    keys.forEach(key => cacheService.invalidate(key));
  }

  private invalidateEnseignantsCache(): void {
    const keys = cacheService.keys().filter(key => key.startsWith('enseignants_'));
    keys.forEach(key => cacheService.invalidate(key));
  }

  private invalidateCoursCache(): void {
    const keys = cacheService.keys().filter(key => key.startsWith('cours_'));
    keys.forEach(key => cacheService.invalidate(key));
  }

  private invalidateSallesCache(): void {
    const keys = cacheService.keys().filter(key => key.startsWith('salles_'));
    keys.forEach(key => cacheService.invalidate(key));
  }

  // Méthode pour vider tout le cache
  clearCache(): void {
    cacheService.clear();
  }
}

export const apiService = new ApiService();
export default apiService;
