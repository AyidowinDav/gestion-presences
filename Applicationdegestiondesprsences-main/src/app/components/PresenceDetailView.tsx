import { useState, useEffect } from 'react';
import { X, User, Calendar, Clock, MapPin, BookOpen, CheckCircle, XCircle, AlertCircle, TrendingUp, Activity, Target, Edit, Trash2 } from 'lucide-react';

interface Presence {
  id: number;
  etudiant: {
    id: number;
    nom: string;
    prenom: string;
    matricule: string;
    email?: string;
    telephone?: string;
    dateNaissance?: string;
    lieuNaissance?: string;
    adresse?: string;
  };
  seance: {
    id: number;
    cours: {
      id: number;
      code: string;
      intitule: string;
      niveau: string;
      enseignant?: {
        id: number;
        nom: string;
        prenom: string;
        grade: string;
        email?: string;
      };
    };
    date: string;
    heure_debut: string;
    heure_fin: string;
    type: string;
    salle: {
      id: number;
      nom: string;
      capacite: number;
      etage?: string;
      batiment?: string;
      equipements?: string[];
    };
    description?: string;
  };
  present: boolean;
  heureArrivee?: string;
  heureDepart?: string;
  remarque?: string;
  dateSaisie: string;
  saisiePar: {
    id: number;
    nom: string;
    prenom: string;
    grade?: string;
  };
  historique?: Array<{
    date: string;
    action: string;
    utilisateur: string;
    details?: string;
  }>;
  statistiquesEtudiant?: {
    totalSeances: number;
    totalPresences: number;
    totalAbsences: number;
    totalRetards: number;
    tauxPresence: number;
    dernierMois: {
      presents: number;
      absents: number;
      retards: number;
    };
  };
  contexteSeance?: {
    nombreEtudiants: number;
    nombrePresents: number;
    nombreAbsents: number;
    nombreRetards: number;
    tauxPresenceSeance: number;
    autresPresences?: Array<{
      etudiant: {
        nom: string;
        prenom: string;
        matricule: string;
      };
      present: boolean;
      heureArrivee?: string;
    }>;
  };
}

interface PresenceDetailViewProps {
  presenceId: number;
  onClose: () => void;
}

export default function PresenceDetailView({ presenceId, onClose }: PresenceDetailViewProps) {
  const [presence, setPresence] = useState<Presence | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'info' | 'etudiant' | 'seance' | 'historique' | 'statistiques'>('info');

  useEffect(() => {
    loadPresenceDetails();
  }, [presenceId]);

  const loadPresenceDetails = async () => {
    try {
      setLoading(true);
      // Simuler le chargement des données détaillées
      // En production, appeler l'API appropriée
      const mockPresence: Presence = {
        id: presenceId,
        etudiant: {
          id: 1,
          nom: 'Dupont',
          prenom: 'Jean',
          matricule: '2023001',
          email: 'jean.dupont@university.fr',
          telephone: '06 12 34 56 78',
          dateNaissance: '2002-05-15',
          lieuNaissance: 'Paris',
          adresse: '123 Rue de la République, 75001 Paris'
        },
        seance: {
          id: 1,
          cours: {
            id: 1,
            code: 'INF301',
            intitule: 'Algorithmique et Structures de Données',
            niveau: 'L3',
            enseignant: {
              id: 1,
              nom: 'Martin',
              prenom: 'Sophie',
              grade: 'Professeur',
              email: 'sophie.martin@university.fr'
            }
          },
          date: '2024-01-15',
          heure_debut: '08:00',
          heure_fin: '10:00',
          type: 'cours',
          salle: {
            id: 1,
            nom: 'A104',
            capacite: 30,
            etage: '1er étage',
            batiment: 'Bâtiment A',
            equipements: ['Projecteur', 'Tableau blanc interactif', 'WiFi', 'Climatisation']
          },
          description: 'Introduction aux structures de données linéaires : listes chaînées, piles et files'
        },
        present: true,
        heureArrivee: '07:55',
        heureDepart: '09:58',
        remarque: 'Étudiant très attentif et participe activement',
        dateSaisie: '2024-01-15',
        saisiePar: {
          id: 1,
          nom: 'Admin',
          prenom: 'Système',
          grade: 'Administrateur'
        },
        historique: [
          {
            date: '2024-01-15 10:05',
            action: 'Saisie initiale',
            utilisateur: 'Admin Système',
            details: 'Présence enregistrée avec horaires d\'arrivée et de départ'
          },
          {
            date: '2024-01-15 14:30',
            action: 'Modification',
            utilisateur: 'Sophie Martin',
            details: 'Ajout de remarque sur la participation'
          }
        ],
        statistiquesEtudiant: {
          totalSeances: 45,
          totalPresences: 38,
          totalAbsences: 5,
          totalRetards: 2,
          tauxPresence: 84.4,
          dernierMois: {
            presents: 8,
            absents: 1,
            retards: 1
          }
        },
        contexteSeance: {
          nombreEtudiants: 25,
          nombrePresents: 20,
          nombreAbsents: 3,
          nombreRetards: 2,
          tauxPresenceSeance: 80,
          autresPresences: [
            {
              etudiant: {
                nom: 'Martin',
                prenom: 'Marie',
                matricule: '2023002'
              },
              present: true,
              heureArrivee: '08:02'
            },
            {
              etudiant: {
                nom: 'Bernard',
                prenom: 'Pierre',
                matricule: '2023003'
              },
              present: false
            },
            {
              etudiant: {
                nom: 'Petit',
                prenom: 'Sophie',
                matricule: '2023004'
              },
              present: true,
              heureArrivee: '08:15'
            }
          ]
        }
      };

      setPresence(mockPresence);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des détails');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full mx-4">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-green-200 border-t-green-600"></div>
            <span className="ml-3 text-gray-600">Chargement...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !presence) {
    return (
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <p className="text-red-600">{error || 'Présence non trouvée'}</p>
            <button
              onClick={onClose}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'info', label: 'Informations', icon: Activity },
    { id: 'etudiant', label: 'Étudiant', icon: User },
    { id: 'seance', label: 'Séance', icon: Calendar },
    { id: 'historique', label: 'Historique', icon: Target },
    { id: 'statistiques', label: 'Statistiques', icon: TrendingUp }
  ];

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'cours': return 'bg-blue-100 text-blue-800';
      case 'td': return 'bg-green-100 text-green-800';
      case 'tp': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'cours': return 'Cours Magistral';
      case 'td': return 'Travaux Dirigés';
      case 'tp': return 'Travaux Pratiques';
      default: return type;
    }
  };

  const getStatutColor = (present: boolean, retard?: boolean) => {
    if (!present) return 'bg-red-100 text-red-800';
    if (retard === true) return 'bg-orange-100 text-orange-800';
    return 'bg-green-100 text-green-800';
  };

  const getStatutLabel = (present: boolean, retard?: boolean) => {
    if (!present) return 'Absent';
    if (retard === true) return 'Retard';
    return 'Présent';
  };

  const getStatutIcon = (present: boolean, retard?: boolean) => {
    if (!present) return <XCircle className="w-4 h-4" />;
    if (retard === true) return <Clock className="w-4 h-4" />;
    return <CheckCircle className="w-4 h-4" />;
  };

  const isRetard = presence.heureArrivee && presence.heureArrivee > presence.seance.heure_debut ? true : false;

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
        {/* En-tête */}
        <div className="bg-gradient-to-r from-green-600 to-green-700 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                {getStatutIcon(presence.present, isRetard)}
              </div>
              <div>
                <h2 className="text-2xl font-bold">
                  {presence.etudiant.prenom} {presence.etudiant.nom}
                </h2>
                <p className="text-green-100">{presence.etudiant.matricule}</p>
                <p className="text-green-100 text-sm">{presence.seance.cours.intitule}</p>
                <p className="text-green-100 text-sm">{presence.seance.date} | {presence.seance.heure_debut} - {presence.seance.heure_fin}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-green-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation par onglets */}
        <div className="bg-gray-50 border-b border-gray-200">
          <div className="flex space-x-8 px-6">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab.id
                    ? 'border-green-600 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Contenu */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {activeTab === 'info' && (
            <div className="space-y-6">
              {/* Informations principales */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Informations principales</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center text-sm">
                    <User className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Étudiant:</span>
                    <span className="ml-2 text-gray-900">{presence.etudiant.prenom} {presence.etudiant.nom}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Calendar className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Date:</span>
                    <span className="ml-2 text-gray-900">{presence.seance.date}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <BookOpen className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Cours:</span>
                    <span className="ml-2 text-gray-900">{presence.seance.cours.code}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Clock className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Horaire:</span>
                    <span className="ml-2 text-gray-900">{presence.seance.heure_debut} - {presence.seance.heure_fin}</span>
                  </div>
                </div>
              </div>

              {/* Statut et horaires */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Statut et horaires</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Statut de présence:</span>
                    <span className={`inline-flex items-center px-3 py-1 rounded text-sm font-medium ${getStatutColor(presence.present, isRetard || false)}`}>
                      {getStatutIcon(presence.present, isRetard || false)}
                      <span className="ml-1">{getStatutLabel(presence.present, isRetard || false)}</span>
                    </span>
                  </div>
                  {presence.heureArrivee && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Heure d'arrivée:</span>
                      <span className="text-gray-900">{presence.heureArrivee}</span>
                    </div>
                  )}
                  {presence.heureDepart && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Heure de départ:</span>
                      <span className="text-gray-900">{presence.heureDepart}</span>
                    </div>
                  )}
                  {presence.remarque && (
                    <div>
                      <span className="text-gray-600">Remarque:</span>
                      <p className="text-gray-900 mt-1">{presence.remarque}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Informations de saisie */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Informations de saisie</h3>
                <div className="space-y-2">
                  <div className="flex items-center text-sm">
                    <span className="text-gray-600 w-32">Saisi par:</span>
                    <span className="text-gray-900">
                      {presence.saisiePar.prenom} {presence.saisiePar.nom}
                      {presence.saisiePar.grade && ` (${presence.saisiePar.grade})`}
                    </span>
                  </div>
                  <div className="flex items-center text-sm">
                    <span className="text-gray-600 w-32">Date de saisie:</span>
                    <span className="text-gray-900">{presence.dateSaisie}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'etudiant' && (
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900">Informations de l'étudiant</h3>

              {/* Informations personnelles */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Informations personnelles</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center text-sm">
                      <span className="text-gray-600 w-24">Nom:</span>
                      <span className="text-gray-900">{presence.etudiant.nom}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <span className="text-gray-600 w-24">Prénom:</span>
                      <span className="text-gray-900">{presence.etudiant.prenom}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <span className="text-gray-600 w-24">Matricule:</span>
                      <span className="text-gray-900">{presence.etudiant.matricule}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {presence.etudiant.email && (
                      <div className="flex items-center text-sm">
                        <span className="text-gray-600 w-24">Email:</span>
                        <span className="text-gray-900">{presence.etudiant.email}</span>
                      </div>
                    )}
                    {presence.etudiant.telephone && (
                      <div className="flex items-center text-sm">
                        <span className="text-gray-600 w-24">Téléphone:</span>
                        <span className="text-gray-900">{presence.etudiant.telephone}</span>
                      </div>
                    )}
                    {presence.etudiant.dateNaissance && (
                      <div className="flex items-center text-sm">
                        <span className="text-gray-600 w-24">Né le:</span>
                        <span className="text-gray-900">{presence.etudiant.dateNaissance}</span>
                      </div>
                    )}
                  </div>
                </div>
                {presence.etudiant.lieuNaissance && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="flex items-center text-sm">
                      <span className="text-gray-600 w-24">Lieu:</span>
                      <span className="text-gray-900">{presence.etudiant.lieuNaissance}</span>
                    </div>
                  </div>
                )}
                {presence.etudiant.adresse && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="flex items-start text-sm">
                      <span className="text-gray-600 w-24">Adresse:</span>
                      <span className="text-gray-900">{presence.etudiant.adresse}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Statistiques de l'étudiant */}
              {presence.statistiquesEtudiant && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">Statistiques de présence</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">{presence.statistiquesEtudiant.totalSeances}</div>
                      <div className="text-sm text-gray-600">Total séances</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-900">{presence.statistiquesEtudiant.totalPresences}</div>
                      <div className="text-sm text-gray-600">Présences</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-900">{presence.statistiquesEtudiant.totalAbsences}</div>
                      <div className="text-sm text-gray-600">Absences</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-900">{presence.statistiquesEtudiant.totalRetards}</div>
                      <div className="text-sm text-gray-600">Retards</div>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-blue-200">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Taux de présence global:</span>
                      <span className="text-lg font-semibold text-green-900">{presence.statistiquesEtudiant.tauxPresence}%</span>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-blue-200">
                    <div className="text-sm text-gray-600 mb-2">Dernier mois:</div>
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      <div className="text-center">
                        <div className="font-medium text-green-900">{presence.statistiquesEtudiant.dernierMois.presents}</div>
                        <div className="text-gray-600">Présents</div>
                      </div>
                      <div className="text-center">
                        <div className="font-medium text-red-900">{presence.statistiquesEtudiant.dernierMois.absents}</div>
                        <div className="text-gray-600">Absents</div>
                      </div>
                      <div className="text-center">
                        <div className="font-medium text-orange-900">{presence.statistiquesEtudiant.dernierMois.retards}</div>
                        <div className="text-gray-600">Retards</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'seance' && (
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900">Informations de la séance</h3>

              {/* Cours */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Cours</h4>
                <div className="space-y-3">
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <BookOpen className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{presence.seance.cours.intitule}</div>
                      <div className="text-sm text-gray-600">{presence.seance.cours.code} - {presence.seance.cours.niveau}</div>
                      {presence.seance.cours.enseignant && (
                        <div className="text-sm text-gray-600 mt-1">
                          Enseignant: {presence.seance.cours.enseignant.prenom} {presence.seance.cours.enseignant.nom} ({presence.seance.cours.enseignant.grade})
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Salle */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Salle</h4>
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{presence.seance.salle.nom}</div>
                    <div className="text-sm text-gray-600">Capacité: {presence.seance.salle.capacite} places</div>
                    {presence.seance.salle.etage && (
                      <div className="text-sm text-gray-600 mt-1">
                        {presence.seance.salle.etage} {presence.seance.salle.batiment && `- ${presence.seance.salle.batiment}`}
                      </div>
                    )}
                    {presence.seance.salle.equipements && presence.seance.salle.equipements.length > 0 && (
                      <div className="mt-2">
                        <div className="text-sm text-gray-600">Équipements:</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {presence.seance.salle.equipements.map((equipement, index) => (
                            <span key={index} className="inline-flex items-center px-2 py-1 rounded text-xs bg-green-100 text-green-800">
                              {equipement}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Description */}
              {presence.seance.description && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">Description</h4>
                  <p className="text-gray-700 leading-relaxed">{presence.seance.description}</p>
                </div>
              )}

              {/* Contexte de la séance */}
              {presence.contexteSeance && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">Contexte de la séance</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">{presence.contexteSeance.nombreEtudiants}</div>
                      <div className="text-sm text-gray-600">Total étudiants</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-900">{presence.contexteSeance.nombrePresents}</div>
                      <div className="text-sm text-gray-600">Présents</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-900">{presence.contexteSeance.nombreAbsents}</div>
                      <div className="text-sm text-gray-600">Absents</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-900">{presence.contexteSeance.nombreRetards}</div>
                      <div className="text-sm text-gray-600">Retards</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-blue-200">
                    <span className="text-gray-600">Taux de présence de la séance:</span>
                    <span className="text-lg font-semibold text-green-900">{presence.contexteSeance.tauxPresenceSeance}%</span>
                  </div>
                </div>
              )}

              {/* Autres présences de la séance */}
              {presence.contexteSeance?.autresPresences && presence.contexteSeance.autresPresences.length > 0 && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">Autres présences ({presence.contexteSeance.autresPresences.length})</h4>
                  <div className="space-y-2">
                    {presence.contexteSeance.autresPresences.map((autre, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-white rounded border border-gray-200">
                        <div>
                          <div className="font-medium text-gray-900">
                            {autre.etudiant.prenom} {autre.etudiant.nom}
                          </div>
                          <div className="text-sm text-gray-600">{autre.etudiant.matricule}</div>
                        </div>
                        <div className="flex items-center space-x-3">
                          {autre.heureArrivee && (
                            <span className="text-sm text-gray-600">Arrivée: {autre.heureArrivee}</span>
                          )}
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${autre.present ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                            {autre.present ? 'Présent' : 'Absent'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'historique' && presence.historique && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Historique des modifications</h3>
              {presence.historique.length > 0 ? (
                <div className="space-y-3">
                  {presence.historique.map((item, index) => (
                    <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            <span className="font-medium text-gray-900">{item.action}</span>
                            <span className="text-sm text-gray-500">par {item.utilisateur}</span>
                          </div>
                          <div className="text-sm text-gray-600 mt-1">{item.date}</div>
                          {item.details && (
                            <div className="text-sm text-gray-700 mt-2 p-2 bg-white rounded border border-gray-200">
                              {item.details}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">Aucun historique disponible</p>
              )}
            </div>
          )}

          {activeTab === 'statistiques' && (
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900">Statistiques détaillées</h3>

              {presence.statistiquesEtudiant && (
                <>
                  {/* Statistiques globales */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-3">Statistiques globales de l'étudiant</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white p-4 rounded-lg border border-gray-200">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-gray-900">{presence.statistiquesEtudiant.totalSeances}</div>
                          <div className="text-sm text-gray-600">Total séances</div>
                        </div>
                      </div>
                      <div className="bg-white p-4 rounded-lg border border-gray-200">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-900">{presence.statistiquesEtudiant.totalPresences}</div>
                          <div className="text-sm text-gray-600">Présences</div>
                        </div>
                      </div>
                      <div className="bg-white p-4 rounded-lg border border-gray-200">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-red-900">{presence.statistiquesEtudiant.totalAbsences}</div>
                          <div className="text-sm text-gray-600">Absences</div>
                        </div>
                      </div>
                      <div className="bg-white p-4 rounded-lg border border-gray-200">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-orange-900">{presence.statistiquesEtudiant.totalRetards}</div>
                          <div className="text-sm text-gray-600">Retards</div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Taux de présence global:</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-full bg-gray-200 rounded-full h-2 max-w-xs">
                            <div
                              className="bg-green-600 h-2 rounded-full"
                              style={{ width: `${presence.statistiquesEtudiant.tauxPresence}%` }}
                            ></div>
                          </div>
                          <span className="text-lg font-semibold text-green-900">{presence.statistiquesEtudiant.tauxPresence}%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Statistiques du dernier mois */}
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-3">Activité du dernier mois</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-white p-4 rounded-lg border border-blue-200">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-900">{presence.statistiquesEtudiant.dernierMois.presents}</div>
                          <div className="text-sm text-gray-600">Présents</div>
                        </div>
                      </div>
                      <div className="bg-white p-4 rounded-lg border border-blue-200">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-red-900">{presence.statistiquesEtudiant.dernierMois.absents}</div>
                          <div className="text-sm text-gray-600">Absents</div>
                        </div>
                      </div>
                      <div className="bg-white p-4 rounded-lg border border-blue-200">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-orange-900">{presence.statistiquesEtudiant.dernierMois.retards}</div>
                          <div className="text-sm text-gray-600">Retards</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Contexte de la séance */}
              {presence.contexteSeance && (
                <div className="bg-green-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">Statistiques de la séance</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-lg border border-green-200">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-gray-900">{presence.contexteSeance.nombreEtudiants}</div>
                        <div className="text-sm text-gray-600">Total étudiants</div>
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-green-200">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-900">{presence.contexteSeance.nombrePresents}</div>
                        <div className="text-sm text-gray-600">Présents</div>
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-green-200">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-red-900">{presence.contexteSeance.nombreAbsents}</div>
                        <div className="text-sm text-gray-600">Absents</div>
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-green-200">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-orange-900">{presence.contexteSeance.nombreRetards}</div>
                        <div className="text-sm text-gray-600">Retards</div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-green-200">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Taux de présence de la séance:</span>
                      <div className="flex items-center space-x-2">
                        <div className="w-full bg-gray-200 rounded-full h-2 max-w-xs">
                          <div
                            className="bg-green-600 h-2 rounded-full"
                            style={{ width: `${presence.contexteSeance.tauxPresenceSeance}%` }}
                          ></div>
                        </div>
                        <span className="text-lg font-semibold text-green-900">{presence.contexteSeance.tauxPresenceSeance}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
