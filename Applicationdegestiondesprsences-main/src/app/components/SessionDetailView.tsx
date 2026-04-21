import { useState, useEffect } from 'react';
import { X, Calendar, Clock, MapPin, Users, BookOpen, User, AlertCircle, CheckCircle, XCircle, TrendingUp, Activity, Target } from 'lucide-react';

interface Seance {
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
      telephone?: string;
    };
  };
  salle: {
    id: number;
    nom: string;
    capacite: number;
    etage?: string;
    batiment?: string;
    equipements?: string[];
  };
  date: string;
  heure_debut: string;
  heure_fin: string;
  type: string;
  description?: string;
  presences?: Array<{
    id: number;
    etudiant: {
      id: number;
      nom: string;
      prenom: string;
      matricule: string;
    };
    present: boolean;
    heureArrivee?: string;
    heureDepart?: string;
    remarque?: string;
  }>;
  statistiques?: {
    totalEtudiants: number;
    presents: number;
    absents: number;
    retardataires: number;
    tauxPresence: number;
    dureeReelle: number;
  };
  details?: {
    planification: {
      dateCreation: string;
      creePar: string;
      modifieeLe?: string;
      modifieePar?: string;
    };
    ressources: {
      equipementsUtilises: string[];
      materielsRequis: string[];
      notesPreparation?: string;
    };
    suivi: {
      rapportEffectue: boolean;
      incidents?: string[];
      observations?: string;
    };
  };
}

interface SessionDetailViewProps {
  sessionId: number;
  onClose: () => void;
}

export default function SessionDetailView({ sessionId, onClose }: SessionDetailViewProps) {
  const [session, setSession] = useState<Seance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'info' | 'presences' | 'stats' | 'details'>('info');

  useEffect(() => {
    loadSessionDetails();
  }, [sessionId]);

  const loadSessionDetails = async () => {
    try {
      setLoading(true);
      // Simuler le chargement des données détaillées
      // En production, appeler l'API appropriée
      const mockSession: Seance = {
        id: sessionId,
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
            email: 'sophie.martin@university.fr',
            telephone: '06 12 34 56 78'
          }
        },
        salle: {
          id: 1,
          nom: 'A104',
          capacite: 30,
          etage: '1er étage',
          batiment: 'Bâtiment A',
          equipements: ['Projecteur', 'Tableau blanc interactif', 'WiFi', 'Climatisation']
        },
        date: '2024-01-15',
        heure_debut: '08:00',
        heure_fin: '10:00',
        type: 'cours',
        description: 'Introduction aux structures de données linéaires : listes chaînées, piles et files',
        presences: [
          {
            id: 1,
            etudiant: {
              id: 1,
              nom: 'Dupont',
              prenom: 'Jean',
              matricule: '2023001'
            },
            present: true,
            heureArrivee: '07:55',
            heureDepart: '09:58'
          },
          {
            id: 2,
            etudiant: {
              id: 2,
              nom: 'Martin',
              prenom: 'Marie',
              matricule: '2023002'
            },
            present: true,
            heureArrivee: '08:02',
            heureDepart: '09:55'
          },
          {
            id: 3,
            etudiant: {
              id: 3,
              nom: 'Bernard',
              prenom: 'Pierre',
              matricule: '2023003'
            },
            present: false
          },
          {
            id: 4,
            etudiant: {
              id: 4,
              nom: 'Petit',
              prenom: 'Sophie',
              matricule: '2023004'
            },
            present: true,
            heureArrivee: '08:15',
            heureDepart: '09:50',
            remarque: 'Retard de 15 minutes'
          },
          {
            id: 5,
            etudiant: {
              id: 5,
              nom: 'Robert',
              prenom: 'Thomas',
              matricule: '2023005'
            },
            present: false
          }
        ],
        statistiques: {
          totalEtudiants: 25,
          presents: 20,
          absents: 3,
          retardataires: 2,
          tauxPresence: 80,
          dureeReelle: 115
        },
        details: {
          planification: {
            dateCreation: '2024-01-10',
            creePar: 'Admin Système',
            modifieeLe: '2024-01-12',
            modifieePar: 'Sophie Martin'
          },
          ressources: {
            equipementsUtilises: ['Projecteur', 'Tableau blanc interactif', 'WiFi'],
            materielsRequis: ['Ordinateur portable', 'Manuel de cours', 'Supports de présentation'],
            notesPreparation: 'Préparer les exercices pratiques sur les listes chaînées'
          },
          suivi: {
            rapportEffectue: true,
            incidents: ['Problème technique avec le projecteur résolu en 5 minutes'],
            observations: 'Séance bien déroulée, bonne participation des étudiants'
          }
        }
      };

      setSession(mockSession);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des détails');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
            <span className="ml-3 text-gray-600">Chargement...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="text-center">
            <p className="text-red-600">{error || 'Séance non trouvée'}</p>
            <button
              onClick={onClose}
              className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'info', label: 'Informations', icon: BookOpen },
    { id: 'presences', label: 'Présences', icon: Users },
    { id: 'stats', label: 'Statistiques', icon: Activity },
    { id: 'details', label: 'Détails', icon: Target }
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

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-5xl w-full max-h-[90vh] overflow-hidden">
        {/* En-tête */}
        <div className="bg-gradient-to-r from-green-600 to-green-700 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                <Calendar className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{session.cours.intitule}</h2>
                <p className="text-green-100">{session.cours.code} | {session.cours.niveau}</p>
                <p className="text-green-100 text-sm">{session.date} | {session.heure_debut} - {session.heure_fin}</p>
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
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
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
              {/* Informations générales */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Informations générales</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center text-sm">
                    <Calendar className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Date:</span>
                    <span className="ml-2 text-gray-900">{session.date}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Clock className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Horaire:</span>
                    <span className="ml-2 text-gray-900">{session.heure_debut} - {session.heure_fin}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <BookOpen className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Type:</span>
                    <span className="ml-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getTypeColor(session.type)}`}>
                        {getTypeLabel(session.type)}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Users className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Capacité:</span>
                    <span className="ml-2 text-gray-900">{session.salle.capacite} places</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              {session.description && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Description</h3>
                  <p className="text-gray-700 leading-relaxed">{session.description}</p>
                </div>
              )}

              {/* Cours */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Cours</h3>
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{session.cours.intitule}</div>
                    <div className="text-sm text-gray-600">{session.cours.code} - {session.cours.niveau}</div>
                    {session.cours.enseignant && (
                      <div className="text-sm text-gray-600 mt-1">
                        Enseignant: {session.cours.enseignant.prenom} {session.cours.enseignant.nom} ({session.cours.enseignant.grade})
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Salle */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Salle</h3>
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{session.salle.nom}</div>
                    <div className="text-sm text-gray-600">Capacité: {session.salle.capacite} places</div>
                    {session.salle.etage && (
                      <div className="text-sm text-gray-600 mt-1">
                        {session.salle.etage} {session.salle.batiment && `- ${session.salle.batiment}`}
                      </div>
                    )}
                    {session.salle.equipements && session.salle.equipements.length > 0 && (
                      <div className="mt-2">
                        <div className="text-sm text-gray-600">Équipements:</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {session.salle.equipements.map((equipement, index) => (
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
            </div>
          )}

          {activeTab === 'presences' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Liste des présences</h3>
              {session.presences && session.presences.length > 0 ? (
                <div className="space-y-3">
                  {session.presences.map((presence) => (
                    <div key={presence.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            presence.present ? 'bg-green-100' : 'bg-red-100'
                          }`}>
                            {presence.present ? (
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-600" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">
                              {presence.etudiant.prenom} {presence.etudiant.nom}
                            </div>
                            <div className="text-sm text-gray-600">Matricule: {presence.etudiant.matricule}</div>
                            {presence.present && (
                              <div className="text-sm text-gray-600 mt-1">
                                Arrivée: {presence.heureArrivee} | Départ: {presence.heureDepart}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                            presence.present ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {presence.present ? 'Présent' : 'Absent'}
                          </span>
                          {presence.remarque && (
                            <div className="text-sm text-gray-600 mt-1">{presence.remarque}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">Aucune présence enregistrée</p>
              )}
            </div>
          )}

          {activeTab === 'stats' && session.statistiques && (
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900">Statistiques de la séance</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Users className="w-8 h-8 text-green-600" />
                    <div className="ml-3">
                      <p className="text-sm text-green-600">Total étudiants</p>
                      <p className="text-2xl font-bold text-green-900">{session.statistiques.totalEtudiants}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <CheckCircle className="w-8 h-8 text-blue-600" />
                    <div className="ml-3">
                      <p className="text-sm text-blue-600">Présents</p>
                      <p className="text-2xl font-bold text-blue-900">{session.statistiques.presents}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <XCircle className="w-8 h-8 text-red-600" />
                    <div className="ml-3">
                      <p className="text-sm text-red-600">Absents</p>
                      <p className="text-2xl font-bold text-red-900">{session.statistiques.absents}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-orange-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Clock className="w-8 h-8 text-orange-600" />
                    <div className="ml-3">
                      <p className="text-sm text-orange-600">Taux de présence</p>
                      <p className="text-2xl font-bold text-orange-900">{session.statistiques.tauxPresence}%</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Statistiques détaillées */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Retardataires</h4>
                  <p className="text-lg font-semibold text-gray-700">{session.statistiques.retardataires}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Durée réelle</h4>
                  <p className="text-lg font-semibold text-gray-700">{session.statistiques.dureeReelle} minutes</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'details' && session.details && (
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900">Détails de la séance</h3>
              
              {/* Planification */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Planification</h4>
                <div className="space-y-2">
                  <div className="flex items-center text-sm">
                    <span className="text-gray-600 w-32">Créée le:</span>
                    <span className="text-gray-900">{session.details.planification.dateCreation}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <span className="text-gray-600 w-32">Créée par:</span>
                    <span className="text-gray-900">{session.details.planification.creePar}</span>
                  </div>
                  {session.details.planification.modifieeLe && (
                    <>
                      <div className="flex items-center text-sm">
                        <span className="text-gray-600 w-32">Modifiée le:</span>
                        <span className="text-gray-900">{session.details.planification.modifieeLe}</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <span className="text-gray-600 w-32">Modifiée par:</span>
                        <span className="text-gray-900">{session.details.planification.modifieePar}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Ressources */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Ressources utilisées</h4>
                <div className="space-y-3">
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Équipements utilisés:</div>
                    <div className="flex flex-wrap gap-1">
                      {session.details.ressources.equipementsUtilises.map((equipement, index) => (
                        <span key={index} className="inline-flex items-center px-2 py-1 rounded text-xs bg-green-100 text-green-800">
                          {equipement}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Matériels requis:</div>
                    <div className="flex flex-wrap gap-1">
                      {session.details.ressources.materielsRequis.map((materiel, index) => (
                        <span key={index} className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-800">
                          {materiel}
                        </span>
                      ))}
                    </div>
                  </div>
                  {session.details.ressources.notesPreparation && (
                    <div>
                      <div className="text-sm text-gray-600 mb-1">Notes de préparation:</div>
                      <p className="text-sm text-gray-700">{session.details.ressources.notesPreparation}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Suivi */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Suivi de la séance</h4>
                <div className="space-y-3">
                  <div className="flex items-center text-sm">
                    <span className="text-gray-600 w-32">Rapport effectué:</span>
                    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                      session.details.suivi.rapportEffectue ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {session.details.suivi.rapportEffectue ? 'Oui' : 'Non'}
                    </span>
                  </div>
                  {session.details.suivi.incidents && session.details.suivi.incidents.length > 0 && (
                    <div>
                      <div className="text-sm text-gray-600 mb-1">Incidents:</div>
                      <ul className="text-sm text-gray-700 list-disc list-inside">
                        {session.details.suivi.incidents.map((incident, index) => (
                          <li key={index}>{incident}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {session.details.suivi.observations && (
                    <div>
                      <div className="text-sm text-gray-600 mb-1">Observations:</div>
                      <p className="text-sm text-gray-700">{session.details.suivi.observations}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
