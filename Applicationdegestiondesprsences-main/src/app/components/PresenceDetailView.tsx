import { useState, useEffect } from 'react';
import { X, User, Calendar, Clock, MapPin, BookOpen, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import apiService from '../services/api';

interface PresenceDetail {
  id: number;
  heureEntree: string;
  heureSortie: string | null;
  modeEntree: string;
  modeSortie: string | null;
  statut: string;
  sortieAnticipee: boolean;
  etudiant: {
    id: number;
    matricule: string;
    nom: string;
    prenom: string;
    niveau: string;
    filiere?: { id: number; nom: string } | null;
    options?: { id: number; nom: string } | null;
  };
  seance: {
    id: number;
    date: string;
    heureDebut: string;
    heureFin: string;
    type: string;
    cours: {
      id: number;
      code: string;
      intitule: string;
      niveau: string;
      enseignant?: { id: number; nom: string; prenom: string; grade: string } | null;
    };
    salle?: { id: number; nom: string; capacite: number } | null;
  };
}

interface PresenceDetailViewProps {
  presenceId: number;
  onClose: () => void;
}

const statutConfig: Record<string, { label: string; color: string; icon: JSX.Element }> = {
  present: { label: 'Présent',  color: 'bg-green-100 text-green-800',  icon: <CheckCircle className="w-4 h-4" /> },
  retard:  { label: 'En retard', color: 'bg-orange-100 text-orange-800', icon: <Clock className="w-4 h-4" /> },
  absent:  { label: 'Absent',   color: 'bg-red-100 text-red-800',     icon: <XCircle className="w-4 h-4" /> },
};

const typeLabels: Record<string, string> = {
  cours: 'Cours Magistral',
  td: 'Travaux Dirigés',
  tp: 'Travaux Pratiques',
};

export default function PresenceDetailView({ presenceId, onClose }: PresenceDetailViewProps) {
  const [presence, setPresence] = useState<PresenceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await apiService.getPresence(presenceId);
        setPresence(data as any);
      } catch (err: any) {
        setError(err.message || 'Erreur lors du chargement');
      } finally {
        setLoading(false);
      }
    })();
  }, [presenceId]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-green-200 border-t-green-600"></div>
            <span className="ml-3 text-gray-600">Chargement…</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !presence) {
    return (
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full text-center">
          <AlertCircle className="mx-auto w-10 h-10 text-red-500 mb-3" />
          <p className="text-red-600">{error || 'Présence non trouvée'}</p>
          <button onClick={onClose} className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Fermer
          </button>
        </div>
      </div>
    );
  }

  const statut = statutConfig[presence.statut] ?? { label: presence.statut, color: 'bg-gray-100 text-gray-800', icon: <CheckCircle className="w-4 h-4" /> };
  const heureEntree = presence.heureEntree ? new Date(presence.heureEntree).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—';
  const heureSortie = presence.heureSortie ? new Date(presence.heureSortie).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : null;

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">

        {/* En-tête */}
        <div className="bg-gradient-to-r from-green-600 to-green-700 text-white p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center">
                <User className="w-7 h-7 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold">{presence.etudiant.prenom} {presence.etudiant.nom}</h2>
                <p className="text-green-100 text-sm">{presence.etudiant.matricule}</p>
                <p className="text-green-100 text-sm">{presence.seance.cours.intitule}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-green-800 rounded-lg transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Corps */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">

          {/* Statut */}
          <div className="flex items-center justify-between bg-gray-50 rounded-lg p-4">
            <span className="text-gray-600 font-medium">Statut</span>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold ${statut.color}`}>
              {statut.icon}
              {statut.label}
            </span>
          </div>

          {/* Horaires */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" /> Horaires
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-gray-500">Entrée</span>
                <p className="font-mono font-medium text-gray-900">{heureEntree}</p>
                <p className="text-xs text-gray-400">{presence.modeEntree}</p>
              </div>
              <div>
                <span className="text-gray-500">Sortie</span>
                <p className="font-mono font-medium text-gray-900">{heureSortie ?? '—'}</p>
                {presence.modeSortie && <p className="text-xs text-gray-400">{presence.modeSortie}</p>}
              </div>
            </div>
            {presence.sortieAnticipee && (
              <p className="mt-2 text-xs text-orange-600 font-medium">⚠ Sortie anticipée</p>
            )}
          </div>

          {/* Étudiant */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <User className="w-4 h-4" /> Étudiant
            </h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div><span className="text-gray-500">Niveau</span><p className="text-gray-900">{presence.etudiant.niveau || '—'}</p></div>
              <div><span className="text-gray-500">Filière</span><p className="text-gray-900">{presence.etudiant.filiere?.nom || '—'}</p></div>
              {presence.etudiant.options && (
                <div><span className="text-gray-500">Option</span><p className="text-gray-900">{presence.etudiant.options.nom}</p></div>
              )}
            </div>
          </div>

          {/* Séance */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4" /> Séance
            </h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-gray-500">Date</span>
                <p className="text-gray-900">{new Date(presence.seance.date).toLocaleDateString('fr-FR')}</p>
              </div>
              <div>
                <span className="text-gray-500">Horaire</span>
                <p className="text-gray-900">{presence.seance.heureDebut} – {presence.seance.heureFin}</p>
              </div>
              <div>
                <span className="text-gray-500">Type</span>
                <p className="text-gray-900">{typeLabels[presence.seance.type] ?? presence.seance.type}</p>
              </div>
              {presence.seance.salle && (
                <div>
                  <span className="text-gray-500 flex items-center gap-1"><MapPin className="w-3 h-3" /> Salle</span>
                  <p className="text-gray-900">{presence.seance.salle.nom} (cap. {presence.seance.salle.capacite})</p>
                </div>
              )}
            </div>
          </div>

          {/* Cours */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4" /> Cours
            </h3>
            <div className="text-sm space-y-1">
              <p className="font-medium text-gray-900">{presence.seance.cours.intitule}</p>
              <p className="text-gray-500">{presence.seance.cours.code} — {presence.seance.cours.niveau}</p>
              {presence.seance.cours.enseignant && (
                <p className="text-gray-600">
                  {presence.seance.cours.enseignant.prenom} {presence.seance.cours.enseignant.nom}
                  {presence.seance.cours.enseignant.grade && ` (${presence.seance.cours.enseignant.grade})`}
                </p>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
