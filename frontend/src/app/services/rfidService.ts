export interface RFIDUser {
  id: number;
  nom: string;
  prenom: string;
  matricule?: string;
  uidRfid?: string;
  email?: string;
  telephone?: string;
  grade?: string;
  specialite?: string;
  filiere?: string;
  niveau?: string;
  statut: string;
  type: 'Étudiant' | 'Enseignant';
}

export interface RFIDResult {
  success: boolean;
  message: string;
  data?: {
    uid: string;
    user: RFIDUser;
    salle: string;
    action: 'entree' | 'sortie';
    time: string;
    status: string;
  };
  details?: string;
}

class RFIDService {
  private static instance: RFIDService;
  private users: RFIDUser[] = [];

  private constructor() { }

  public static getInstance(): RFIDService {
    if (!RFIDService.instance) {
      RFIDService.instance = new RFIDService();
    }
    return RFIDService.instance;
  }

  // Initialiser avec les données des utilisateurs
  public initializeUsers(etudiants: any[], enseignants: any[]): void {
    this.users = [
      ...etudiants.map((e: any) => ({
        ...e,
        type: 'Étudiant' as const
      })),
      ...enseignants.map((e: any) => ({
        ...e,
        type: 'Enseignant' as const
      }))
    ];
  }

  // Simuler la lecture d'un badge RFID
  public simulateBadge(uid: string, salleName: string, actionType: 'entree' | 'sortie'): RFIDResult {
    if (!uid || !salleName) {
      return {
        success: false,
        message: 'Veuillez remplir tous les champs obligatoires',
        details: 'UID RFID et salle sont requis'
      };
    }

    const user = this.users.find(u =>
      u.uidRfid?.toUpperCase() === uid.toUpperCase() ||
      u.matricule?.toUpperCase() === uid.toUpperCase()
    );

    if (!user) {
      return {
        success: false,
        message: 'Badge non reconnu',
        details: 'Aucun utilisateur trouvé avec cet UID ou matricule'
      };
    }

    if (user.statut?.toLowerCase() !== 'actif') {
      return {
        success: false,
        message: 'Utilisateur non autorisé',
        details: `Le statut de l'utilisateur est : ${user.statut}`
      };
    }

    const timeString = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    return {
      success: true,
      message: `Simulation ${actionType === 'entree' ? 'd\'entrée' : 'de sortie'} réussie`,
      data: {
        uid: uid.toUpperCase(),
        user: user,
        salle: salleName,
        action: actionType,
        time: timeString,
        status: user.statut
      }
    };
  }

  // Obtenir les utilisateurs de test depuis les données chargées
  public getTestUsers(): { uid: string; description: string; type: string }[] {
    return this.users
      .filter(u => u.uidRfid)
      .slice(0, 4)
      .map(u => ({
        uid: u.uidRfid!,
        description: `${u.prenom} ${u.nom} (${u.type})`,
        type: u.type
      }));
  }

  // Valider le format de l'UID
  public validateUID(uid: string): boolean {
    if (!uid) return false;

    // Accepte les formats hexadécimaux et alphanumériques
    const hexPattern = /^[A-F0-9]{8,16}$/i;
    const alphaPattern = /^[A-Z0-9]{4,16}$/i;

    return hexPattern.test(uid) || alphaPattern.test(uid);
  }

  // Formater l'UID pour l'affichage
  public formatUID(uid: string): string {
    if (!uid) return '';

    // Ajouter des espaces pour les UID longs
    if (uid.length > 8) {
      return uid.match(/.{1,4}/g)?.join(' ') || uid;
    }

    return uid.toUpperCase();
  }

  // Obtenir les statistiques de simulation
  public getSimulationStats(): {
    totalUsers: number;
    activeUsers: number;
    studentsCount: number;
    teachersCount: number;
  } {
    const totalUsers = this.users.length;
    const activeUsers = this.users.filter(u => u.statut?.toLowerCase() === 'actif').length;
    const studentsCount = this.users.filter(u => u.type === 'Étudiant').length;
    const teachersCount = this.users.filter(u => u.type === 'Enseignant').length;

    return {
      totalUsers,
      activeUsers,
      studentsCount,
      teachersCount
    };
  }
}

export const rfidService = RFIDService.getInstance();
