const API_BASE_URL = 'http://127.0.0.1:8001/api';
import { cacheService } from './cache';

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
  async getEtudiants(filters?: any) {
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
      throw new Error('Erreur lors de la récupération des étudiants');
    }

    const data = await response.json();
    // Mettre en cache pour 2 minutes
    cacheService.set(cacheKey, data, 2 * 60 * 1000);
    return data;
  }

  async createEtudiant(data: any) {
    const response = await fetch(`${API_BASE_URL}/etudiants`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la création de l\'étudiant');
    }

    // Invalider le cache des étudiants
    const keys = cacheService.keys().filter(key => key.startsWith('etudiants_'));
    keys.forEach(key => cacheService.invalidate(key));
    return response.json();
  }

  async updateEtudiant(id: number, data: any) {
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
    const queryString = search ? `?search=${encodeURIComponent(search)}` : '';
    const response = await fetch(`${API_BASE_URL}/enseignants${queryString}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des enseignants');
    }

    return response.json();
  }

  async createEnseignant(data: any) {
    const response = await fetch(`${API_BASE_URL}/enseignants`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la création de l\'enseignant');
    }

    return response.json();
  }

  async updateEnseignant(id: number, data: any) {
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
    const response = await fetch(`${API_BASE_URL}/filieres`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des filières');
    }

    return response.json();
  }

  async createFiliere(data: any) {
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

  async updateFiliere(id: number, data: any) {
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
    const queryString = filiereId ? `?filiere_id=${filiereId}` : '';
    const response = await fetch(`${API_BASE_URL}/options${queryString}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des options');
    }

    return response.json();
  }

  async createOption(data: any) {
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
  async getSalles() {
    const response = await fetch(`${API_BASE_URL}/salles`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des salles');
    }

    return response.json();
  }

  async createSalle(data: any) {
    const response = await fetch(`${API_BASE_URL}/salles`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la création de la salle');
    }

    return response.json();
  }

  async updateSalle(id: number, data: any) {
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

  // Cours
  async getCours(params?: {
    filiere_id?: number;
    option_id?: number;
    niveau?: string;
    search?: string;
  }) {
    const queryString = new URLSearchParams(params as any).toString();
    const response = await fetch(`${API_BASE_URL}/cours?${queryString}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des cours');
    }

    return response.json();
  }

  async createCours(data: any) {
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

  async updateCours(id: number, data: any) {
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

  async createSeance(data: any) {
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

  async updateSeance(id: number, data: any) {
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
