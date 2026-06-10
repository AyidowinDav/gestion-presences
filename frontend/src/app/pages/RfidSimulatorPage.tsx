import { useState } from 'react';
import { Radio, XCircle, Clock, User, BookOpen, MapPin, LogIn, LogOut, AlertTriangle, Info, RefreshCw, Search, Filter, X } from 'lucide-react';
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

export default function RFIDSimulatorPage() {
  const { data } = useAppData();
  const [uid, setUid] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);

  // ── Onglet utilisateur (étudiant / enseignant) ────────────────────────────
  const [userType, setUserType] = useState<'etudiant' | 'enseignant'>('etudiant');

  // ── Filtres Filière / Option / Niveau ─────────────────────────────────────
  const [filterFiliere, setFilterFiliere] = useState('');
  const [filterOption,  setFilterOption]  = useState('');
  const [filterNiveau,  setFilterNiveau]  = useState('');

  const filteredOptionsForDropdown = data.options.filter(o =>
    !filterFiliere || o.filiere_id === parseInt(filterFiliere) || o.filiere?.id === parseInt(filterFiliere)
  );

  const niveaux = [...new Set(
    data.students.map(s => s.niveau).filter(Boolean)
  )].sort();

  const handleFiliereChange = (val: string) => {
    setFilterFiliere(val);
    setFilterOption('');
  };

  // ── Liste d'utilisateurs (étudiants + enseignants avec badge) ──────────────
  const studentsWithRfid = data.students.filter(e => e.uidRfid).map(e => ({
    uid:      e.uidRfid as string,
    label:    `${e.prenom} ${e.nom}`,
    sub:      [e.niveau, e.filiere?.nom, e.options?.nom].filter(Boolean).join(' — '),
    type:     'Étudiant' as const,
    filiere:  e.filiere?.id,
    option:   e.options?.id,
    niveau:   e.niveau,
  }));

  const teachersWithRfid = data.teachers.filter(e => e.uidRfid).map(e => ({
    uid:   e.uidRfid as string,
    label: `${e.prenom} ${e.nom}`,
    sub:   e.grade || '',
    type:  'Enseignant' as const,
    filiere: undefined as number | undefined,
    option:  undefined as number | undefined,
    niveau:  undefined as string | undefined,
  }));

  // Filtrage par dropdowns (filière/option/niveau — étudiants uniquement)
  const hasDropdownFilter = !!(filterFiliere || filterOption || filterNiveau);

  const filteredStudents = studentsWithRfid.filter(u => {
    if (filterFiliere && u.filiere !== parseInt(filterFiliere)) return false;
    if (filterOption  && u.option  !== parseInt(filterOption))  return false;
    if (filterNiveau  && u.niveau  !== filterNiveau)            return false;
    return true;
  });

  // Liste selon l'onglet actif : étudiants (filtrés) ou enseignants
  const baseUsers = userType === 'etudiant' ? filteredStudents : teachersWithRfid;

  const filteredUsers = userSearch.trim()
    ? baseUsers.filter(u =>
        u.label.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.uid.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.sub.toLowerCase().includes(userSearch.toLowerCase())
      )
    : baseUsers;

  const totalCurrentType = userType === 'etudiant' ? studentsWithRfid.length : teachersWithRfid.length;
  const totalWithRfid = studentsWithRfid.length + teachersWithRfid.length;

  const handleScan = async () => {
    if (!uid.trim()) return;
    setLoading(true);
    try {
      const res: ScanResult = await apiService.rfidScan(uid.trim().toUpperCase());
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
  };

  const statutColor: Record<string, string> = {
    present:  'text-slate-700 bg-gray-100',
    retard:   'text-slate-700 bg-slate-100',
    sortie:   'text-gray-700 bg-gray-100',
    absent:   'text-slate-700 bg-gray-100',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Simulateur RFID</h1>
        <p className="text-gray-600 mt-1">Reproduit le fonctionnement d'un vrai système de pointage</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formulaire */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
              <Radio className="w-6 h-6 text-slate-700" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Simulation de badge</h2>
              <p className="text-xs text-gray-500">Entrée ou sortie détectée automatiquement</p>
            </div>
          </div>

          {/* UID Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              UID RFID <span className="text-slate-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={uid}
                onChange={e => setUid(e.target.value.toUpperCase())}
                onKeyDown={handleKeyDown}
                placeholder="Ex: A1B2C3D4"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none font-mono text-sm"
                autoFocus
              />
              <button
                onClick={handleScan}
                disabled={loading || !uid.trim()}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <Radio className="w-4 h-4" />
                {loading ? 'Scan...' : 'Scanner'}
              </button>
            </div>
          </div>

          {/* Remplissage rapide */}
          {totalWithRfid > 0 && (
            <div>
              {/* Onglets Étudiants / Enseignants */}
              <div className="flex gap-1 mb-3 bg-gray-100 p-1 rounded-lg">
                <button
                  onClick={() => { setUserType('etudiant'); setUid(''); setUserSearch(''); }}
                  className={`flex-1 text-xs font-medium py-1.5 rounded-md transition-colors ${userType === 'etudiant' ? 'bg-white text-slate-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Étudiants ({studentsWithRfid.length})
                </button>
                <button
                  onClick={() => { setUserType('enseignant'); setFilterFiliere(''); setFilterOption(''); setFilterNiveau(''); setUid(''); setUserSearch(''); }}
                  className={`flex-1 text-xs font-medium py-1.5 rounded-md transition-colors ${userType === 'enseignant' ? 'bg-white text-slate-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Enseignants ({teachersWithRfid.length})
                </button>
              </div>

              {userType === 'etudiant' && (
              <>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-500 flex items-center gap-1">
                  <Filter className="w-3 h-3" />
                  Filtrer les étudiants
                </p>
                {hasDropdownFilter && (
                  <button
                    onClick={() => { setFilterFiliere(''); setFilterOption(''); setFilterNiveau(''); }}
                    className="text-xs text-slate-600 hover:underline flex items-center gap-0.5"
                  >
                    <X className="w-3 h-3" /> Réinitialiser
                  </button>
                )}
              </div>

              {/* Sélecteurs Filière / Option / Niveau */}
              <div className="grid grid-cols-3 gap-1.5 mb-2">
                <select
                  value={filterFiliere}
                  onChange={e => handleFiliereChange(e.target.value)}
                  className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:ring-2 focus:ring-slate-300 outline-none"
                >
                  <option value="">Filière</option>
                  {data.filieres.map(f => (
                    <option key={f.id} value={f.id}>{f.nom}</option>
                  ))}
                </select>
                <select
                  value={filterOption}
                  onChange={e => setFilterOption(e.target.value)}
                  disabled={!filterFiliere}
                  className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:ring-2 focus:ring-slate-300 outline-none disabled:bg-gray-50 disabled:text-gray-400"
                >
                  <option value="">Option</option>
                  {filteredOptionsForDropdown.map(o => (
                    <option key={o.id} value={o.id}>{o.nom}</option>
                  ))}
                </select>
                <select
                  value={filterNiveau}
                  onChange={e => setFilterNiveau(e.target.value)}
                  className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:ring-2 focus:ring-slate-300 outline-none"
                >
                  <option value="">Niveau</option>
                  {niveaux.map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              </>
              )}

              {/* Compteur + barre de recherche */}
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-xs text-gray-400">
                  {filteredUsers.length} affiché{filteredUsers.length > 1 ? 's' : ''} / {totalCurrentType} {userType === 'etudiant' ? 'étudiant(s)' : 'enseignant(s)'}
                </p>
              </div>
              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  placeholder="Rechercher par nom ou UID…"
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:ring-2 focus:ring-slate-300 outline-none"
                />
              </div>
              {/* Liste avec défilement */}
              <div className="flex flex-col gap-1.5 h-64 overflow-y-scroll pr-1 border border-gray-100 rounded-lg p-1.5 bg-gray-50">
                {filteredUsers.length === 0 ? (
                  <p className="text-center text-xs text-gray-400 mt-8">Aucun résultat</p>
                ) : (
                  filteredUsers.map((u, i) => (
                    <button
                      key={i}
                      onClick={() => { setUid(u.uid); setResult(null); setUserSearch(''); }}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-colors hover:bg-white flex-shrink-0 ${uid === u.uid ? 'border-slate-400 bg-white shadow-sm' : 'border-gray-200 bg-white'}`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-medium text-gray-900 block truncate">{u.label}</span>
                        <span className="text-xs text-gray-500 block truncate">{u.sub}</span>
                      </div>
                      <div className="ml-2 flex flex-col items-end gap-1 flex-shrink-0">
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${u.type === 'Étudiant' ? 'bg-gray-100 text-slate-700' : 'bg-slate-100 text-slate-700'}`}>
                          {u.type}
                        </span>
                        <span className="text-xs font-mono text-gray-400">{u.uid}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {totalWithRfid === 0 && (
            <div className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <Info className="w-4 h-4 text-slate-700 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-slate-700">Aucun utilisateur avec badge RFID. Assignez des UIDs depuis les pages Étudiants ou Enseignants.</p>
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
              <li>L'UID identifie l'étudiant <span className="text-slate-700">ou l'enseignant</span> dans la base</li>
              <li>La séance active du moment est détectée (date + heure)</li>
              <li><span className="text-slate-700">Étudiant :</span> vérification filière / option / niveau</li>
              <li><span className="text-slate-700">Enseignant :</span> vérification du cours assigné</li>
              <li>Pas de présence → entrée enregistrée (présent ou retard)</li>
              <li>Présence sans sortie → sortie enregistrée</li>
              <li>Présence avec sortie → ré-entrée enregistrée</li>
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
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                  <XCircle className="w-9 h-9 text-slate-500" />
                </div>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-slate-800">{result.message}</p>
                {result.details && <p className="text-sm text-slate-700 mt-1">{result.details}</p>}
              </div>
              {result.etudiant && (
                <div className="bg-gray-50 rounded-lg p-3 flex items-center gap-3">
                  <User className="w-4 h-4 text-slate-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-800">{result.etudiant.prenom} {result.etudiant.nom}</p>
                    <p className="text-xs text-slate-700">{result.etudiant.matricule}</p>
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
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs">
                  <p className="font-semibold text-slate-800 mb-2">Diagnostic</p>
                  <div className="space-y-1 text-slate-700">
                    <div className="flex justify-between"><span>Heure actuelle</span><span className="font-mono">{(result as any).debug.now}</span></div>
                    <div className="flex justify-between"><span>Date</span><span className="font-mono">{(result as any).debug.today}</span></div>
                    <div className="flex justify-between"><span>Séances aujourd'hui</span><span className="font-mono">{(result as any).debug.seances_today}</span></div>
                    <div className="flex justify-between"><span>Filière étudiant</span><span>{(result as any).debug.etud_filiere || 'N/A'}</span></div>
                    <div className="flex justify-between"><span>Option</span><span>{(result as any).debug.etud_option || 'N/A'}</span></div>
                    <div className="flex justify-between"><span>Niveau</span><span>{(result as any).debug.etud_niveau || 'N/A'}</span></div>
                    {(result as any).debug.checks?.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <p className="font-semibold text-slate-800">Vérifications séances :</p>
                        {(result as any).debug.checks.map((c: any, i: number) => (
                          <div key={i} className="p-1 bg-gray-100 rounded font-mono">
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
                  result.action === 'entree'  ? 'bg-gray-100' :
                  result.action === 'rentree' ? 'bg-slate-100'  : 'bg-gray-100'
                }`}>
                  {result.action === 'entree'  && <LogIn     className="w-9 h-9 text-slate-700" />}
                  {result.action === 'rentree' && <RefreshCw  className="w-9 h-9 text-slate-600" />}
                  {result.action === 'sortie'  && <LogOut     className="w-9 h-9 text-gray-600" />}
                </div>
              </div>

              {/* Message principal */}
              <div className="text-center">
                <p className={`text-lg font-bold ${
                  result.action === 'entree'  ? 'text-slate-800' :
                  result.action === 'rentree' ? 'text-slate-800'  : 'text-gray-800'
                }`}>
                  {result.message}
                </p>
                <div className="flex items-center justify-center gap-2 mt-2 flex-wrap">
                  {result.statut && (
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statutColor[result.statut] || 'text-gray-700 bg-gray-100'}`}>
                      {result.statut === 'present' ? 'Présent' : result.statut === 'retard' ? 'En retard' : result.statut}
                    </span>
                  )}
                  {result.sortieAnticipee && (
                    <span className="px-2 py-1 rounded-full text-xs font-semibold text-slate-700 bg-gray-100 flex items-center gap-1">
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
                    {result.etudiant?.niveau && <span className="bg-gray-100 text-slate-700 px-2 py-0.5 rounded">{result.etudiant.niveau}</span>}
                    {result.etudiant?.filiere && <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{result.etudiant.filiere}</span>}
                    {result.etudiant?.option && <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded">{result.etudiant.option}</span>}
                    {result.enseignant?.uidRfid && <span className="bg-gray-100 text-slate-700 px-2 py-0.5 rounded">UID {result.enseignant.uidRfid}</span>}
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
                    <span className="flex items-center gap-1"><LogIn className="w-3 h-3 text-slate-500" /> Entrée</span>
                    <span className="font-mono font-semibold">{result.heureEntree}</span>
                  </div>
                )}
                {result.heureSortie && (
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1"><LogOut className="w-3 h-3 text-slate-600" /> Sortie</span>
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
                    ? <LogIn className="w-4 h-4 text-slate-500" />
                    : <LogOut className="w-4 h-4 text-slate-600" />}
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





