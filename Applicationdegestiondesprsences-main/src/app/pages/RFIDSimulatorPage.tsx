import { useState, useEffect, useMemo } from 'react';
import { Radio, CheckCircle, XCircle, Clock, User, BookOpen, MapPin, LogIn, LogOut, AlertTriangle, Info, RefreshCw, Search } from 'lucide-react';
import apiService from '../services/api';
import { useAppData } from '../context/AppDataContext';

interface ScanResult {
  success: boolean;
  action?: 'entree' | 'sortie' | 'rentree';
  message: string;
  details?: string;
  statut?: string;
  heureEntree?: string;
  heureSortie?: string;
  sortieAnticipee?: boolean;
  etudiant?: {
    id: number;
    nom: string;
    prenom: string;
    matricule: string;
    niveau: string;
    filiere?: string;
    option?: string;
  };
  enseignant?: {
    id: number;
    nom: string;
    prenom: string;
    grade?: string;
    uidRfid?: string;
  };
  seance?: {
    id: number;
    cours: string;
    code: string;
    niveau: string;
    salle?: string;
    heureDebut: string;
    heureFin: string;
    type: string;
  };
  presenceId?: number;
}

// Composant utilitaire pour la liste des utilisateurs sélectionnables
function UserItem({
  user,
  currentUid,
  onSelect,
  onScan,
  loading
}: {
  user: any,
  currentUid: string,
  onSelect: (uid: string) => void,
  onScan: (uid: string) => void,
  loading: boolean
}) {
  return (
    <div
      className={`w-full flex items-center justify-between px-3 py-2 mb-1 rounded-lg border transition-all ${
        currentUid === user.uid ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-gray-100 hover:border-gray-300 bg-white'
      }`}
    >
      <button
        onClick={() => onSelect(user.uid)}
        className="flex-1 text-left overflow-hidden mr-2"
        title="Sélectionner l'UID"
      >
        <span className="text-sm font-semibold text-gray-900 truncate block">{user.label}</span>
        <span className="text-[10px] text-gray-500 truncate block">{user.sub}</span>
      </button>
      <div className="flex items-center gap-2">
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold flex-shrink-0 ${user.type === 'Étudiant' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
          {user.uid}
        </span>
        <button
          onClick={() => onScan(user.uid)}
          disabled={loading}
          className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md transition-colors disabled:opacity-50"
          title="Scanner immédiatement"
        >
          <LogIn className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function RFIDSimulatorPage() {
  const { data, refreshStudents, refreshTeachers } = useAppData();
  const [uid, setUid] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);

  useEffect(() => {
    refreshStudents();
    refreshTeachers();
  }, [refreshStudents, refreshTeachers]);

  const allTeachers = useMemo(() => data.teachers.map(e => ({
    uid: ((e as any).uid_rfid || (e as any).uidRfid || '') as string,
    label: `${e.prenom} ${e.nom}`,
    sub: e.grade || '',
    type: 'Enseignant',
  })).filter(u => u.uid), [data.teachers]);

  const allStudents = useMemo(() => data.students.map(e => ({
    uid: ((e as any).uid_rfid || (e as any).uidRfid || (e as any).matricule || '') as string,
    label: `${e.prenom} ${e.nom}`,
    sub: `${(e as any).niveau || ''} — ${(e as any).filiere?.nom || ''} (M: ${(e as any).matricule || 'N/A'})`,
    type: 'Étudiant',
  })).filter(u => u.uid), [data.students]);

  const filteredTeachers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return allTeachers;
    return allTeachers.filter(u =>
      u.label.toLowerCase().includes(query) ||
      u.uid.toLowerCase().includes(query) ||
      u.sub.toLowerCase().includes(query)
    );
  }, [allTeachers, searchQuery]);

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return allStudents;
    return allStudents.filter(u =>
      u.label.toLowerCase().includes(query) ||
      u.uid.toLowerCase().includes(query) ||
      u.sub.toLowerCase().includes(query)
    );
  }, [allStudents, searchQuery]);

  const totalUsers = allTeachers.length + allStudents.length;

  const handleScan = async (forcedUid?: string) => {
    const scanUid = (forcedUid || uid).trim().toUpperCase();
    if (!scanUid) return;

    setLoading(true);
    if (forcedUid) setUid(forcedUid);

    try {
      const res: ScanResult = await apiService.rfidScan(scanUid);
      setResult(res);
      if (res.success) {
        setHistory(prev => [res, ...prev].slice(0, 10));
      }
    } catch {
      setResult({ success: false, message: 'Erreur de connexion au serveur' });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleScan();
  };

  const handleReset = () => {
    setUid('');
    setResult(null);
    setSearchQuery('');
  };

  const statutColor: Record<string, string> = {
    present:  'text-green-700 bg-green-100',
    retard:   'text-yellow-700 bg-yellow-100',
    sortie:   'text-blue-700 bg-blue-100',
    absent:   'text-red-700 bg-red-100',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Simulateur RFID</h1>
        <p className="text-gray-600 mt-1">Reproduit le fonctionnement d'un vrai système de pointage</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formulaire */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5 flex flex-col min-h-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Radio className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Simulation de badge</h2>
              <p className="text-xs text-gray-500">Entrée ou sortie détectée automatiquement</p>
            </div>
          </div>

          {/* UID Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              UID RFID <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={uid}
                onChange={e => setUid(e.target.value.toUpperCase())}
                onKeyDown={handleKeyDown}
                placeholder="Ex: A1B2C3D4"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono text-sm"
                autoFocus
              />
              <button
                onClick={() => handleScan()}
                disabled={loading || !uid.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2 shadow-sm"
                title="Simuler le passage du badge"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
                <span className="font-semibold">Scanner</span>
              </button>
            </div>
            <p className="mt-1 text-[10px] text-gray-500 italic">
              Entrez manuellement un UID/Matricule ou utilisez la liste ci-dessous.
            </p>
          </div>

          {/* Liste dynamique des utilisateurs */}
          {totalUsers > 0 && (
            <div className="flex flex-col gap-2 min-h-0 flex-1">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-500">Base de données ({totalUsers} profils)</p>
                <button
                  onClick={() => { refreshStudents(); refreshTeachers(); }}
                  className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                  title="Actualiser la liste"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {/* Barre de recherche */}
              <div className="relative mb-2">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Rechercher par nom, UID, matricule..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-md focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex flex-col gap-2 flex-1 min-h-0 overflow-y-auto pr-2 border border-gray-200 rounded-lg p-2 bg-white shadow-inner scrollbar-thin scrollbar-thumb-gray-300">
                {/* Section Enseignants */}
                {filteredTeachers.length > 0 && (
                  <div className="mb-2">
                    <div className="sticky top-0 bg-white/95 backdrop-blur-sm z-10 py-1 px-2 mb-1 border-b border-blue-100">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Enseignants</span>
                    </div>
                    {filteredTeachers.map((u, i) => (
                      <UserItem
                        key={`ens-${i}`}
                        user={u}
                        currentUid={uid}
                        onSelect={(id) => { setUid(id); setResult(null); }}
                        onScan={(id) => handleScan(id)}
                        loading={loading}
                      />
                    ))}
                  </div>
                )}

                {/* Section Étudiants */}
                {filteredStudents.length > 0 && (
                  <div>
                    <div className="sticky top-0 bg-white/95 backdrop-blur-sm z-10 py-1 px-2 mb-1 border-b border-green-100">
                      <span className="text-[10px] font-bold text-green-600 uppercase tracking-wider">Étudiants</span>
                    </div>
                    {filteredStudents.map((u, i) => (
                      <UserItem
                        key={`etu-${i}`}
                        user={u}
                        currentUid={uid}
                        onSelect={(id) => { setUid(id); setResult(null); }}
                        onScan={(id) => handleScan(id)}
                        loading={loading}
                      />
                    ))}
                  </div>
                )}

                {filteredTeachers.length === 0 && filteredStudents.length === 0 && (
                  <p className="text-center text-xs text-gray-400 py-10">Aucun résultat</p>
                )}
              </div>
            </div>
          )}

          {totalUsers === 0 && (
            <div className="flex items-start gap-2 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <Info className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-yellow-700">Aucun utilisateur enregistré. Ajoutez des enseignants ou des étudiants dans l'application.</p>
            </div>
          )}

          <button
            onClick={handleReset}
            className="w-full py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Réinitialiser
          </button>

          {/* Comment ça marche */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Fonctionnement</h3>
            <ol className="text-xs text-gray-600 space-y-1 list-decimal list-inside">
              <li>L'UID identifie l'étudiant dans la base</li>
              <li>La séance active du moment est détectée (date + heure)</li>
              <li>Vérification filière / option / niveau de l'étudiant</li>
              <li>Pas de présence → entrée enregistrée (présent ou retard)</li>
              <li>Présence sans sortie → sortie enregistrée</li>
            </ol>
          </div>
        </div>

        {/* Résultat */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Résultat du scan</h2>

          {!result && (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Radio className="w-8 h-8 text-gray-300" />
              </div>
              <p className="text-gray-400 text-sm">En attente d'un scan…</p>
            </div>
          )}

          {result && !result.success && (
            <div className="space-y-4">
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                  <XCircle className="w-9 h-9 text-red-500" />
                </div>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-red-800">{result.message}</p>
                {result.details && <p className="text-sm text-red-600 mt-1">{result.details}</p>}
              </div>
              {result.etudiant && (
                <div className="bg-red-50 rounded-lg p-3 flex items-center gap-3">
                  <User className="w-4 h-4 text-red-400" />
                  <div>
                    <p className="text-sm font-medium text-red-800">{result.etudiant.prenom} {result.etudiant.nom}</p>
                    <p className="text-xs text-red-600">{result.etudiant.matricule}</p>
                  </div>
                </div>
              )}
              {result.heureEntree && (
                <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-600 space-y-1">
                  <div className="flex justify-between"><span>Entrée</span><span className="font-mono">{result.heureEntree}</span></div>
                  {result.heureSortie && <div className="flex justify-between"><span>Sortie</span><span className="font-mono">{result.heureSortie}</span></div>}
                </div>
              )}
              {(result as any).debug && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs">
                  <p className="font-semibold text-yellow-800 mb-2">Diagnostic</p>
                  <div className="space-y-1 text-yellow-700">
                    <div className="flex justify-between"><span>Heure actuelle</span><span className="font-mono">{(result as any).debug.now}</span></div>
                    <div className="flex justify-between"><span>Date</span><span className="font-mono">{(result as any).debug.today}</span></div>
                    <div className="flex justify-between"><span>Séances aujourd'hui</span><span className="font-mono">{(result as any).debug.seances_today}</span></div>
                    <div className="flex justify-between"><span>Filière étudiant</span><span>{(result as any).debug.etud_filiere || 'N/A'}</span></div>
                    <div className="flex justify-between"><span>Option</span><span>{(result as any).debug.etud_option || 'N/A'}</span></div>
                    <div className="flex justify-between"><span>Niveau</span><span>{(result as any).debug.etud_niveau || 'N/A'}</span></div>
                    {(result as any).debug.checks?.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <p className="font-semibold text-yellow-800">Vérifications séances :</p>
                        {(result as any).debug.checks.map((c: any, i: number) => (
                          <div key={i} className="p-1 bg-yellow-100 rounded font-mono">
                            Séance #{c.seance_id}: {c.skip}
                            {c.now && ` (now=${c.now}, debut_tol=${c.debut_tolerance}, fin=${c.fin})`}
                            {c.cours_filiere && ` (cours=${c.cours_filiere}, étud=${c.etud_filiere})`}
                            {c.cours_niveau && ` (cours=${c.cours_niveau}, étud=${c.etud_niveau})`}
                            {c.cours_option && ` (cours=${c.cours_option}, étud=${c.etud_option})`}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {result && result.success && (
            <div className="space-y-4">
              {/* Icône action */}
              <div className="flex items-center justify-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                  result.action === 'entree'  ? 'bg-green-100' :
                  result.action === 'rentree' ? 'bg-teal-100'  : 'bg-blue-100'
                }`}>
                  {result.action === 'entree'  && <LogIn     className="w-9 h-9 text-green-600" />}
                  {result.action === 'rentree' && <RefreshCw  className="w-9 h-9 text-teal-600" />}
                  {result.action === 'sortie'  && <LogOut     className="w-9 h-9 text-blue-600" />}
                </div>
              </div>

              {/* Message principal */}
              <div className="text-center">
                <p className={`text-lg font-bold ${
                  result.action === 'entree'  ? 'text-green-800' :
                  result.action === 'rentree' ? 'text-teal-800'  : 'text-blue-800'
                }`}>
                  {!result.seance ? result.message.replace(/\s*\(à l'heure\)/gi, '') : result.message}
                </p>
                {!result.seance && result.success && (
                  <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-lg text-[11px] text-yellow-700 flex items-center justify-center gap-1.5 animate-pulse">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Attention : Aucune séance active n'est associée à ce scan.</span>
                  </div>
                )}
                <div className="flex items-center justify-center gap-2 mt-2 flex-wrap">
                  {result.statut && (
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statutColor[result.statut] || 'text-gray-700 bg-gray-100'}`}>
                      {result.statut === 'present' ? 'Présent' : result.statut === 'retard' ? 'En retard' : result.statut}
                    </span>
                  )}
                  {result.sortieAnticipee && (
                    <span className="px-2 py-1 rounded-full text-xs font-semibold text-orange-700 bg-orange-100 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Sortie anticipée
                    </span>
                  )}
                </div>
              </div>

              {/* Infos utilisateur */}
              {(result.etudiant || result.enseignant) && (
                <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    <User className="w-4 h-4 text-gray-500" />
                    {result.enseignant ? `${result.enseignant.prenom} ${result.enseignant.nom}` : `${result.etudiant?.prenom} ${result.etudiant?.nom}`}
                    {result.etudiant && (
                      <span className="text-xs font-normal text-gray-500 font-mono">· {result.etudiant.matricule}</span>
                    )}
                    {result.enseignant && (
                      <span className="text-xs font-normal text-gray-500 font-mono">· {result.enseignant.grade}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {result.etudiant?.niveau && <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded">{result.etudiant.niveau}</span>}
                    {result.etudiant?.filiere && <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded">{result.etudiant.filiere}</span>}
                    {result.etudiant?.option && <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded">{result.etudiant.option}</span>}
                    {result.enseignant?.uidRfid && <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded">UID {result.enseignant.uidRfid}</span>}
                  </div>
                </div>
              )}

              {/* Infos séance */}
              {result.seance && (
                <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    <BookOpen className="w-4 h-4 text-gray-500" />
                    {result.seance.cours}
                    <span className="text-xs font-normal text-gray-500">· {result.seance.code}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-600">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {result.seance.heureDebut} – {result.seance.heureFin}
                    </div>
                    {result.seance.salle && (
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {result.seance.salle}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Horodatage */}
              <div className="border border-gray-200 rounded-lg p-3 text-xs text-gray-600 space-y-1">
                {result.heureEntree && (
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1"><LogIn className="w-3 h-3 text-green-500" /> Entrée</span>
                    <span className="font-mono font-semibold">{result.heureEntree}</span>
                  </div>
                )}
                {result.heureSortie && (
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1"><LogOut className="w-3 h-3 text-blue-500" /> Sortie</span>
                    <span className="font-mono font-semibold">{result.heureSortie}</span>
                  </div>
                )}
                {result.presenceId && (
                  <div className="flex justify-between text-gray-400 pt-1 border-t border-gray-100">
                    <span>ID présence</span>
                    <span className="font-mono">#{result.presenceId}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Historique */}
      {history.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-gray-500" />
            Historique de la session
          </h2>
          <div className="space-y-2">
            {history.map((h, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
                <div className="flex items-center gap-3">
                  {h.action === 'entree'
                    ? <LogIn className="w-4 h-4 text-green-500" />
                    : <LogOut className="w-4 h-4 text-blue-500" />}
                  <span className="font-medium text-gray-900">
                    {h.enseignant ? `${h.enseignant.prenom} ${h.enseignant.nom}` : `${h.etudiant?.prenom} ${h.etudiant?.nom}`}
                  </span>
                  <span className="text-gray-500 text-xs">{h.seance?.cours}</span>
                </div>
                <div className="flex items-center gap-2">
                  {h.statut && (
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statutColor[h.statut] || 'text-gray-600 bg-gray-100'}`}>
                      {h.statut === 'present' ? 'Présent' : h.statut === 'retard' ? 'Retard' : h.statut}
                    </span>
                  )}
                  <span className="font-mono text-xs text-gray-500">
                    {h.action === 'entree' ? h.heureEntree : h.heureSortie}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
