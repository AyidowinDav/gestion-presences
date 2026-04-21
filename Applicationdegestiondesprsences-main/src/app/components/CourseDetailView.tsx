import { useState, useEffect } from 'react';
import { X, BookOpen, User, Calendar, Clock, Users, MapPin, TrendingUp, Award, Target, BarChart3, Activity } from 'lucide-react';

interface Cours {
  id: number;
  code: string;
  intitule: string;
  niveau: string;
  semestre: number;
  description?: string;
  credits?: number;
  volumeHoraire?: {
    cm: number;
    td: number;
    tp: number;
    total: number;
  };
  enseignant?: {
    id: number;
    nom: string;
    prenom: string;
    grade: string;
    email?: string;
    telephone?: string;
    specialite?: string;
  };
  filiere?: {
    id: number;
    nom: string;
    code: string;
  };
  option?: {
    id: number;
    nom: string;
    code: string;
  };
  seances?: Array<{
    id: number;
    date: string;
    heureDebut: string;
    heureFin: string;
    type: string;
    salle: string;
    nombreEtudiants?: number;
  }>;
  statistiques?: {
    totalSeances: number;
    heuresEnseignees: number;
    nombreEtudiantsInscrits: number;
    tauxMoyenPresence: number;
    noteMoyenne?: number;
    tauxReussite?: number;
    evolutionPresence: number;
    moisPlusActif: string;
    sallePlusUtilisee: string;
  };
}

interface CourseDetailViewProps {
  courseId: number;
  onClose: () => void;
}

export default function CourseDetailView({ courseId, onClose }: CourseDetailViewProps) {
  const [course, setCourse] = useState<Cours | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'info' | 'seances' | 'stats'>('info');

  useEffect(() => {
    loadCourseDetails();
  }, [courseId]);

  const loadCourseDetails = async () => {
    try {
      setLoading(true);
      // Simuler le chargement des données détaillées
      // En production, appeler l'API appropriée
      const mockCourse: Cours = {
        id: courseId,
        code: 'INF301',
        intitule: 'Algorithmique et Structures de Données',
        niveau: 'L3',
        semestre: 1,
        description: 'Ce cours couvre les concepts fondamentaux de l\'algorithmique, les structures de données linéaires et non linéaires, ainsi que les techniques d\'analyse de complexité. Les étudiants apprendront à concevoir et analyser des algorithmes efficaces pour résoudre des problèmes complexes.',
        credits: 6,
        volumeHoraire: {
          cm: 24,
          td: 24,
          tp: 36,
          total: 84
        },
        enseignant: {
          id: 1,
          nom: 'Martin',
          prenom: 'Sophie',
          grade: 'Professeur',
          email: 'sophie.martin@university.fr',
          telephone: '06 12 34 56 78',
          specialite: 'Algorithmique et Intelligence Artificielle'
        },
        filiere: {
          id: 1,
          nom: 'Informatique',
          code: 'INFO'
        },
        option: {
          id: 1,
          nom: 'Intelligence Artificielle',
          code: 'IA'
        },
        seances: [
          {
            id: 1,
            date: '2024-01-15',
            heureDebut: '08:00',
            heureFin: '10:00',
            type: 'cours',
            salle: 'A104',
            nombreEtudiants: 45
          },
          {
            id: 2,
            date: '2024-01-15',
            heureDebut: '10:15',
            heureFin: '12:15',
            type: 'td',
            salle: 'B205',
            nombreEtudiants: 22
          },
          {
            id: 3,
            date: '2024-01-17',
            heureDebut: '14:00',
            heureFin: '18:00',
            type: 'tp',
            salle: 'Labo 3',
            nombreEtudiants: 22
          },
          {
            id: 4,
            date: '2024-01-19',
            heureDebut: '08:00',
            heureFin: '10:00',
            type: 'cours',
            salle: 'A104',
            nombreEtudiants: 43
          },
          {
            id: 5,
            date: '2024-01-22',
            heureDebut: '10:15',
            heureFin: '12:15',
            type: 'td',
            salle: 'B205',
            nombreEtudiants: 20
          }
        ],
        statistiques: {
          totalSeances: 48,
          heuresEnseignees: 144,
          nombreEtudiantsInscrits: 45,
          tauxMoyenPresence: 87.5,
          noteMoyenne: 14.2,
          tauxReussite: 92.5,
          evolutionPresence: 5.2,
          moisPlusActif: 'Octobre 2023',
          sallePlusUtilisee: 'A104'
        }
      };

      setCourse(mockCourse);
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
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            <span className="ml-3 text-gray-600">Chargement...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="text-center">
            <p className="text-red-600">{error || 'Cours non trouvé'}</p>
            <button
              onClick={onClose}
              className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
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
    { id: 'seances', label: 'Séances', icon: Calendar },
    { id: 'stats', label: 'Statistiques', icon: BarChart3 }
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-5xl w-full max-h-[90vh] overflow-hidden">
        {/* En-tête */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-purple-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{course.intitule}</h2>
                <p className="text-purple-100">{course.code} | {course.niveau} - Semestre {course.semestre}</p>
                <p className="text-purple-100 text-sm">{course.credits} crédits</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-purple-800 rounded-lg transition-colors"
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
                      ? 'border-purple-600 text-purple-600'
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
                    <BookOpen className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Code:</span>
                    <span className="ml-2 text-gray-900">{course.code}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Award className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Niveau:</span>
                    <span className="ml-2 text-gray-900">{course.niveau}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Target className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Semestre:</span>
                    <span className="ml-2 text-gray-900">{course.semestre}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Award className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Crédits:</span>
                    <span className="ml-2 text-gray-900">{course.credits}</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Description</h3>
                <p className="text-gray-700 leading-relaxed">{course.description}</p>
              </div>

              {/* Volume horaire */}
              {course.volumeHoraire && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Volume horaire</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">{course.volumeHoraire.cm}</div>
                      <div className="text-sm text-gray-600">CM</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">{course.volumeHoraire.td}</div>
                      <div className="text-sm text-gray-600">TD</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">{course.volumeHoraire.tp}</div>
                      <div className="text-sm text-gray-600">TP</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-700">{course.volumeHoraire.total}</div>
                      <div className="text-sm text-gray-600">Total (h)</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Enseignant */}
              {course.enseignant && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Enseignant responsable</h3>
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                      <User className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">
                        {course.enseignant.prenom} {course.enseignant.nom}
                      </div>
                      <div className="text-sm text-gray-600">{course.enseignant.grade}</div>
                      {course.enseignant.specialite && (
                        <div className="text-sm text-gray-600 mt-1">Spécialité: {course.enseignant.specialite}</div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                        {course.enseignant.email && (
                          <div className="text-sm text-gray-600">
                            <span className="font-medium">Email:</span> {course.enseignant.email}
                          </div>
                        )}
                        {course.enseignant.telephone && (
                          <div className="text-sm text-gray-600">
                            <span className="font-medium">Téléphone:</span> {course.enseignant.telephone}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Filière et Option */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Programme</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {course.filiere && (
                    <div>
                      <div className="text-sm text-gray-600">Filière</div>
                      <div className="font-medium text-gray-900">{course.filiere.nom} ({course.filiere.code})</div>
                    </div>
                  )}
                  {course.option && (
                    <div>
                      <div className="text-sm text-gray-600">Option</div>
                      <div className="font-medium text-gray-900">{course.option.nom} ({course.option.code})</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'seances' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Séances programmées</h3>
              {course.seances && course.seances.length > 0 ? (
                <div className="space-y-3">
                  {course.seances.map((seance) => (
                    <div key={seance.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">
                            {seance.type === 'cours' ? 'Cours Magistral' :
                              seance.type === 'td' ? 'Travaux Dirigés' : 'Travaux Pratiques'}
                          </div>
                          <div className="text-sm text-gray-600 mt-1">
                            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${seance.type === 'cours' ? 'bg-purple-100 text-purple-800' :
                                seance.type === 'td' ? 'bg-blue-100 text-blue-800' :
                                  'bg-green-100 text-green-800'
                              }`}>
                              {seance.type.toUpperCase()}
                            </span>
                          </div>
                          {seance.nombreEtudiants && (
                            <div className="text-sm text-gray-600 mt-1">
                              <Users className="w-3 h-3 inline mr-1" />
                              {seance.nombreEtudiants} étudiants présents
                            </div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-gray-900">{seance.date}</div>
                          <div className="text-sm text-gray-600">{seance.heureDebut} - {seance.heureFin}</div>
                          <div className="text-sm text-gray-600 mt-1">
                            <MapPin className="w-3 h-3 inline mr-1" />
                            {seance.salle}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">Aucune séance programmée</p>
              )}
            </div>
          )}

          {activeTab === 'stats' && course.statistiques && (
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900">Statistiques du cours</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Calendar className="w-8 h-8 text-purple-600" />
                    <div className="ml-3">
                      <p className="text-sm text-purple-600">Total séances</p>
                      <p className="text-2xl font-bold text-purple-900">{course.statistiques.totalSeances}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Clock className="w-8 h-8 text-blue-600" />
                    <div className="ml-3">
                      <p className="text-sm text-blue-600">Heures enseignées</p>
                      <p className="text-2xl font-bold text-blue-900">{course.statistiques.heuresEnseignees}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Users className="w-8 h-8 text-green-600" />
                    <div className="ml-3">
                      <p className="text-sm text-green-600">Étudiants inscrits</p>
                      <p className="text-2xl font-bold text-green-900">{course.statistiques.nombreEtudiantsInscrits}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-orange-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Activity className="w-8 h-8 text-orange-600" />
                    <div className="ml-3">
                      <p className="text-sm text-orange-600">Taux de présence</p>
                      <p className="text-2xl font-bold text-orange-900">{course.statistiques.tauxMoyenPresence}%</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Statistiques académiques */}
              {course.statistiques.noteMoyenne && course.statistiques.tauxReussite && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Note moyenne</h4>
                    <p className="text-2xl font-bold text-gray-700">{course.statistiques.noteMoyenne}/20</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Taux de réussite</h4>
                    <p className="text-2xl font-bold text-gray-700">{course.statistiques.tauxReussite}%</p>
                  </div>
                </div>
              )}

              {/* Statistiques détaillées */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Évolution présence</h4>
                  <p className="text-lg font-semibold text-gray-700 flex items-center">
                    <TrendingUp className="w-4 h-4 mr-1 text-green-500" />
                    +{course.statistiques.evolutionPresence}%
                  </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Mois le plus actif</h4>
                  <p className="text-lg font-semibold text-gray-700">{course.statistiques.moisPlusActif}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Salle la plus utilisée</h4>
                  <p className="text-lg font-semibold text-gray-700">{course.statistiques.sallePlusUtilisee}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
