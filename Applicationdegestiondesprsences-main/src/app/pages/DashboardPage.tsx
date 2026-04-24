import { useState, useEffect } from 'react';
import { Users, GraduationCap, BookOpen, Calendar, TrendingUp, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import apiService from '../services/api';

interface DashboardStats {
  totalEtudiants: number;
  totalEnseignants: number;
  totalCours: number;
  seancesAujourdhui: number;
}

interface Activity {
  id: number;
  type: string;
  student: string;
  matricule: string;
  course: string;
  time: string;
  status: string;
}

interface Seance {
  id: number;
  course: {
    id: number;
    intitule: string;
    code: string;
    niveau: string;
    option?: {
      id: number;
      nom: string;
      code: string;
    };
  };
  room: {
    id: number;
    nom: string;
    code: string;
  };
  date: string;
  time: string;
  teacher: {
    id: number;
    nom: string;
    prenom: string;
  };
  status?: string;
  students?: number;
  presents?: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
  const [todaySessions, setTodaySessions] = useState<Seance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Charger toutes les données en parallèle pour un chargement instantané
        const today = new Date().toISOString().split('T')[0];

        // Charger les données principales
        const [data, sessionsData] = await Promise.all([
          apiService.getDashboardStats(),
          apiService.getSeancesByDate(today)
        ]);

        setStats(data.stats);
        setTodaySessions(sessionsData);

        // Essayer de charger les activités récentes séparément
        try {
          const activitiesData = await apiService.getRecentActivities();
          setRecentActivities(activitiesData);
        } catch (activitiesErr) {
          console.warn('Impossible de charger les activités récentes:', activitiesErr);
          // Utiliser les activités depuis les stats du dashboard si disponible
          if (data.stats.recentActivities) {
            setRecentActivities(data.stats.recentActivities);
          } else {
            // Tableau vide si aucune activité n'est disponible
            setRecentActivities([]);
          }
        }
      } catch (err: any) {
        setError(err.message || 'Erreur lors du chargement des données');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const statsData = stats ? [
    {
      name: 'Total Étudiants',
      value: stats.totalEtudiants.toString(),
      change: '+0%',
      trend: 'up' as const,
      icon: GraduationCap,
      color: 'blue' as const,
    },
    {
      name: 'Total Enseignants',
      value: stats.totalEnseignants.toString(),
      change: '+0%',
      trend: 'up' as const,
      icon: Users,
      color: 'green' as const,
    },
    {
      name: 'Cours Actifs',
      value: stats.totalCours.toString(),
      change: '+0%',
      trend: 'up' as const,
      icon: BookOpen,
      color: 'purple' as const,
    },
    {
      name: 'Séances Aujourd\'hui',
      value: stats.seancesAujourdhui.toString(),
      change: '+0%',
      trend: 'up' as const,
      icon: Calendar,
      color: 'orange' as const,
    },
  ] : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center bg-white rounded-xl shadow-lg p-8 max-w-sm mx-4">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto mb-6"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Chargement en cours</h3>
          <p className="text-gray-600 text-sm mb-4">Récupération des données du dashboard...</p>
          <div className="flex items-center justify-center space-x-2">
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce"></div>
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center bg-red-50 p-6 rounded-lg border border-red-200">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-700">{error}</p>
        </div>
      </div>
    );
  }


  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Administrateur</h1>
        <p className="text-gray-600 mt-1">Vue d'ensemble du système de présences</p>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {statsData.map((stat) => {
          const Icon = stat.icon;
          const bgColor = {
            blue: 'bg-blue-50',
            green: 'bg-green-50',
            purple: 'bg-purple-50',
            orange: 'bg-orange-50',
          }[stat.color];
          const iconColor = {
            blue: 'text-blue-600',
            green: 'text-green-600',
            purple: 'text-purple-600',
            orange: 'text-orange-600',
          }[stat.color];
          const borderColor = {
            blue: 'border-blue-100',
            green: 'border-green-100',
            purple: 'border-purple-100',
            orange: 'border-orange-100',
          }[stat.color];

          return (
            <div
              key={stat.name}
              className={`bg-white rounded-xl shadow-sm border ${borderColor} p-6 hover:shadow-md transition-shadow`}
            >
              <div className="flex items-center justify-between">
                <div className={`p-3 rounded-lg ${bgColor}`}>
                  <Icon className={`w-6 h-6 ${iconColor}`} />
                </div>
                <div className="flex items-center text-sm">
                  <TrendingUp
                    className={`w-4 h-4 mr-1 ${stat.trend === 'up' ? 'text-green-600' : 'text-red-600'
                      }`}
                  />
                  <span
                    className={stat.trend === 'up' ? 'text-green-600' : 'text-red-600'}
                  >
                    {stat.change}
                  </span>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Activités récentes et Séances du jour */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activités récentes */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Clock className="w-5 h-5 mr-2 text-gray-600" />
            Activités Récentes
          </h2>
          <div className="space-y-3">
            {recentActivities.slice(0, 5).map((activity) => (
              <div
                key={activity.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center">
                  <div className={`w-2 h-2 rounded-full mr-3 ${activity.status === 'present' ? 'bg-green-500' :
                    activity.status === 'late' ? 'bg-yellow-500' :
                      activity.status === 'early' ? 'bg-blue-500' : 'bg-gray-500'
                    }`} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{activity.student}</p>
                    <p className="text-xs text-gray-600">{activity.course}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">{activity.time}</p>
                  <p className="text-xs text-gray-600">{activity.matricule}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Séances du jour */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Calendar className="w-5 h-5 mr-2 text-gray-600" />
            Séances du Jour
          </h2>
          <div className="space-y-3">
            {todaySessions.map((session) => (
              <div
                key={session.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-medium text-gray-900">{session.course?.intitule || 'Cours sans nom'}</h3>
                    <p className="text-sm text-gray-600">
                      {session.teacher?.nom} {session.teacher?.prenom}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {session.course?.niveau || 'Niveau non défini'}
                      </span>
                      {session.course?.option && (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                          {session.course.option.code}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${session.status === 'in-progress' ? 'bg-green-100 text-green-800' :
                    session.status === 'upcoming' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                    {session.status === 'in-progress' ? 'En cours' :
                      session.status === 'upcoming' ? 'À venir' : 'Terminé'}
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center text-gray-600">
                    <Calendar className="w-4 h-4 mr-1" />
                    {session.time || `${session.heure_debut} - ${session.heure_fin}`}
                  </div>
                  <div className="flex items-center text-gray-600">
                    <BookOpen className="w-4 h-4 mr-1" />
                    {session.room?.nom || 'Salle non définie'}
                  </div>
                </div>
                {session.students !== undefined && session.presents !== undefined && (
                  <div className="flex items-center justify-between text-sm mt-2">
                    <div className="text-gray-600">
                      Présences: {session.presents}/{session.students}
                    </div>
                    <div className={`px-2 py-1 rounded text-xs font-medium ${session.status === 'in-progress' ? 'bg-green-100 text-green-800' :
                      session.status === 'upcoming' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                      {session.status === 'in-progress' ? 'En cours' :
                        session.status === 'upcoming' ? 'À venir' : 'Terminé'}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
