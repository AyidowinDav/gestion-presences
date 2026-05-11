import { useState, useEffect } from 'react';
import { Radio, CheckCircle, XCircle, Clock } from 'lucide-react';
import { rfidService } from '../services/rfidService';
import { useAppData } from '../context/AppDataContext';


export default function RFIDSimulatorPage() {
  const { data, loading, error } = useAppData();
  const salles = data.rooms;

  const [uid, setUid] = useState('');
  const [selectedSalle, setSelectedSalle] = useState('');
  const [actionType, setActionType] = useState<'entree' | 'sortie'>('entree');
  const [result, setResult] = useState<any>(null);

  // Initialiser rfidService quand les données du contexte arrivent
  useEffect(() => {
    if (data.students.length > 0 || data.teachers.length > 0) {
      rfidService.initializeUsers(
        data.students.map(e => ({
          ...e,
          type: 'Étudiant',
          filiere: (e as any).filiere?.nom || (e as any).filiere || '',
        })),
        data.teachers.map(e => ({ ...e, type: 'Enseignant' }))
      );
    }
  }, [data.students, data.teachers]);

  const etudiants = [
    ...data.students.map(e => ({ ...e, type: 'Étudiant' })),
    ...data.teachers.map(e => ({ ...e, type: 'Enseignant' })),
  ];

  const handleSimulate = () => {
    if (!uid || !selectedSalle) {
      setResult({
        success: false,
        message: 'Veuillez remplir tous les champs',
        details: 'UID RFID et salle sont requis'
      });
      return;
    }

    // Valider le format de l'UID
    if (!rfidService.validateUID(uid)) {
      setResult({
        success: false,
        message: 'Format d\'UID invalide',
        details: 'L\'UID doit être au format hexadécimal ou alphanumérique'
      });
      return;
    }

    const salle = salles.find(s => String(s.id) === selectedSalle);
    const salleName = salle ? salle.nom : `Salle ${selectedSalle}`;
    const simulationResult = rfidService.simulateBadge(uid, salleName, actionType);
    setResult(simulationResult);
  };

  const handleReset = () => {
    setUid('');
    setSelectedSalle('');
    setActionType('entree');
    setResult(null);
  };

  const quickFill = (uidValue: string) => {
    setUid(uidValue);
  };

  const testUsers = etudiants.filter(e => e.uidRfid).slice(0, 4).map(e => ({
    uid: e.uidRfid!,
    description: `${e.prenom} ${e.nom} (${e.type || 'Utilisateur'})`,
    type: e.type || ''
  }));

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Simulateur RFID</h1>
        <p className="text-gray-600 mt-1">Testez le système de badge RFID</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formulaire de simulation */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Radio className="w-6 h-6 text-blue-600" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">Simulation de badge</h2>
          </div>

          <div className="space-y-4">
            {/* UID RFID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                UID RFID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={uid}
                onChange={(e) => setUid(e.target.value.toUpperCase())}
                placeholder="Ex: A1B2C3D4"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <p className="text-xs text-gray-500 w-full">Exemples rapides:</p>
                {testUsers.map((testUser, index) => (
                  <button
                    key={index}
                    onClick={() => quickFill(testUser.uid)}
                    className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                    title={testUser.description}
                  >
                    {testUser.description}
                  </button>
                ))}
              </div>
            </div>

            {/* Salle */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Salle <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedSalle}
                onChange={(e) => setSelectedSalle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              >
                <option value="">Sélectionner une salle</option>
                {salles.map((salle) => (
                  <option key={salle.id} value={salle.id}>
                    {salle.nom}
                  </option>
                ))}
              </select>
            </div>

            {/* Type d'action */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type d'action <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-4">
                <label className="flex items-center flex-1">
                  <input
                    type="radio"
                    name="actionType"
                    value="entree"
                    checked={actionType === 'entree'}
                    onChange={() => setActionType('entree')}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">Entrée</span>
                </label>
                <label className="flex items-center flex-1">
                  <input
                    type="radio"
                    name="actionType"
                    value="sortie"
                    checked={actionType === 'sortie'}
                    onChange={() => setActionType('sortie')}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">Sortie</span>
                </label>
              </div>
            </div>

            {/* Boutons */}
            <div className="flex gap-3 pt-4">
              <button
                onClick={handleSimulate}
                className="flex-1 flex items-center justify-center px-4 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
              >
                <Radio className="w-5 h-5 mr-2" />
                Simuler le badge
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-3 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
              >
                Réinitialiser
              </button>
            </div>
          </div>
        </div>

        {/* Résultat de la simulation */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Résultat</h2>

          {!result && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Radio className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500">En attente de simulation...</p>
            </div>
          )}

          {result && !result.success && (
            <div className="space-y-4">
              <div className="flex items-center justify-center">
                <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
                  <XCircle className="w-12 h-12 text-red-600" />
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-xl font-bold text-red-900 mb-2">{result.message}</h3>
                {result.details && <p className="text-red-600">{result.details}</p>}
              </div>
            </div>
          )}

          {result && result.success && (
            <div className="space-y-6">
              <div className="flex items-center justify-center">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
              </div>

              <div className="text-center">
                <h3 className="text-xl font-bold text-green-900 mb-1">{result.message}</h3>
                <div className="flex items-center justify-center text-gray-600 mt-2">
                  <Clock className="w-4 h-4 mr-2" />
                  <span className="text-sm">{result.time}</span>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Type</span>
                  <span className="text-sm font-semibold text-gray-900">{result.data.user.type || 'Utilisateur'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Nom</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {result.data.user.prenom} {result.data.user.nom}
                  </span>
                </div>
                {result.data.user.matricule && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Matricule</span>
                    <span className="text-sm font-mono text-gray-900">{result.data.user.matricule}</span>
                  </div>
                )}
                {result.data.user.grade && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Grade</span>
                    <span className="text-sm text-gray-900">{result.data.user.grade}</span>
                  </div>
                )}
                {result.data.user.filiere && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Filière</span>
                    <span className="text-sm text-gray-900">{result.data.user.filiere}</span>
                  </div>
                )}
                {result.data.user.niveau && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Niveau</span>
                    <span className="text-sm text-gray-900">{result.data.user.niveau}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                  <span className="text-sm text-gray-600">Salle</span>
                  <span className="text-sm font-semibold text-blue-600">{result.data.salle}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Action</span>
                  <span
                    className={`text-sm font-semibold ${result.data.action === 'entree' ? 'text-green-600' : 'text-orange-600'
                      }`}
                  >
                    {result.data.action === 'entree' ? 'Entrée' : 'Sortie'}
                  </span>
                </div>
              </div>

              {result.data.user.type === 'Étudiant' && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800">
                    <strong>Statut de présence:</strong> Présent (
                    {result.data.action === 'entree' ? 'Arrivée' : 'Départ'} enregistré)
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Informations complémentaires */}
      <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl shadow-sm border border-blue-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Informations sur le simulateur
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">
              Fonctionnement du système
            </h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Badge l'UID RFID à l'entrée de la salle</li>
              <li>• Le système vérifie l'identité et les autorisations</li>
              <li>• Enregistrement automatique de l'heure d'entrée/sortie</li>
              <li>• Mise à jour en temps réel du statut de présence</li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Codes de test</h4>
            {testUsers.length > 0 ? (
              <ul className="text-sm text-gray-600 space-y-1">
                {testUsers.map((u, i) => (
                  <li key={i}>• <code className="bg-white px-1 py-0.5 rounded">{u.uid}</code> - {u.description}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">Utilisez les boutons de remplissage rapide ci-dessus (chargez des utilisateurs avec badges RFID)</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
