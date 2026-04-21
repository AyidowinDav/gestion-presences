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

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const data = await apiService.getDashboardStats();
        setStats(data.stats);
        setRecentActivities(data.recentActivities);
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
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement des données...</p>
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

  const todaySessions = [
    {
      id: 1,
      course: 'Programmation Web',
      teacher: 'Dr. FALL',
      room: 'Salle A101',
      time: '08:00 - 10:00',
      students: 45,
      presents: 42,
      status: 'in-progress',
    },
    {
      id: 2,
      course: 'Base de Données',
      teacher: 'Pr. DIOP',
      room: 'Salle B205',
      time: '10:15 - 12:15',
      students: 38,
      presents: 35,
      status: 'upcoming',
    },
  ];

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
                  <div className={`w-2 h-2 rounded-full mr-3 ${
                    activity.status === 'present' ? 'bg-green-500' :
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
                    <h3 className="font-medium text-gray-900">{session.course}</h3>
                    <p className="text-sm text-gray-600">{session.teacher}</p>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    session.status === 'in-progress' ? 'bg-green-100 text-green-800' :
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
                    {session.time}
                  </div>
                  <div className="text-gray-600">{session.room}</div>
                </div>
                {session.status === 'in-progress' && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Présents</span>
                      <span className="font-semibold text-gray-900">
                        {session.presents} / {session.students}
                      </span>
                    </div>
                    <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${(session.presents / session.students) * 100}%` }}
                      />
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
